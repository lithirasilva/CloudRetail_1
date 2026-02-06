#!/usr/bin/env node

/**
 * Migrate database schema and seed data to RDS
 * Usage: node scripts/migrate-to-rds.js [DATABASE_URL]
 * 
 * Reads db/init.sql and db/seed-products.sql and runs them against RDS.
 */

const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');
const readline = require('readline');

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

function question(query) {
  return new Promise((resolve) => rl.question(query, resolve));
}

async function runSQL(pool, sql, description) {
  console.log(`\n📝 ${description}...`);
  try {
    await pool.query(sql);
    console.log(`   ✅ ${description} completed\n`);
  } catch (err) {
    if (err.code === '42P07' || err.message.includes('already exists')) {
      console.log(`   ⚠️  ${description} skipped (already exists)\n`);
    } else {
      console.error(`   ❌ Error: ${err.message}\n`);
      throw err;
    }
  }
}

async function migrate(databaseUrl) {
  console.log('🚀 Migrating to RDS...\n');
  console.log(`Database URL: ${databaseUrl.replace(/:[^:@]+@/, ':****@')}\n`);

  const opts = { connectionString: databaseUrl };
  if (databaseUrl.includes('rds.amazonaws.com')) {
    opts.ssl = { rejectUnauthorized: false };
  }
  const pool = new Pool(opts);

  try {
    // Read SQL files
    const initSQL = fs.readFileSync(path.join(__dirname, '../db/init.sql'), 'utf8');
    const seedSQL = fs.readFileSync(path.join(__dirname, '../db/seed-products.sql'), 'utf8');

    // Split init.sql by semicolons (rough split; PostgreSQL handles multi-statement)
    // For better handling, we'll execute the whole file
    console.log('📦 Running init.sql (schema + initial data)...');
    await pool.query(initSQL);
    console.log('   ✅ Schema created\n');

    // Run seed-products.sql
    console.log('📦 Running seed-products.sql (66 products)...');
    await pool.query(seedSQL);
    console.log('   ✅ Products seeded\n');

    // Verify
    console.log('🔍 Verifying migration...\n');
    const productsResult = await pool.query('SELECT COUNT(*) as count FROM products');
    const usersResult = await pool.query('SELECT COUNT(*) as count FROM users');
    const categoriesResult = await pool.query('SELECT COUNT(*) as count FROM categories');

    console.log(`   Products: ${productsResult.rows[0].count}`);
    console.log(`   Users: ${usersResult.rows[0].count}`);
    console.log(`   Categories: ${categoriesResult.rows[0].count}\n`);

    if (parseInt(productsResult.rows[0].count) >= 66) {
      console.log('✅ Migration successful! RDS is ready to use.\n');
    } else {
      console.log('⚠️  Migration completed, but product count is less than expected (66).\n');
    }

    process.exit(0);
  } catch (err) {
    console.error('\n❌ Migration failed:\n');
    console.error(`   Error: ${err.message}\n`);
    
    if (err.code === 'ENOTFOUND') {
      console.error('   💡 Check: Is the RDS endpoint correct?');
    } else if (err.code === 'ETIMEDOUT') {
      console.error('   💡 Check: Is the security group allowing your IP?');
    } else if (err.code === '28P01') {
      console.error('   💡 Check: Are username and password correct?');
    }
    
    process.exit(1);
  } finally {
    await pool.end();
    rl.close();
  }
}

async function main() {
  let databaseUrl = process.argv[2] || process.env.DATABASE_URL;

  if (!databaseUrl) {
    console.log('No DATABASE_URL provided. Please enter your RDS connection string:\n');
    console.log('Format: postgresql://username:password@host:port/database\n');
    databaseUrl = await question('DATABASE_URL: ');
  }

  if (!databaseUrl) {
    console.error('❌ DATABASE_URL is required');
    process.exit(1);
  }

  // Confirm
  console.log('\n⚠️  This will run init.sql and seed-products.sql against RDS.');
  console.log('   Existing data may be updated (ON CONFLICT).\n');
  const confirm = await question('Continue? (yes/no): ');
  
  if (confirm.toLowerCase() !== 'yes' && confirm.toLowerCase() !== 'y') {
    console.log('Migration cancelled.');
    process.exit(0);
  }

  await migrate(databaseUrl);
}

main().catch((err) => {
  console.error('Unexpected error:', err);
  process.exit(1);
});
