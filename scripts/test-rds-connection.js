#!/usr/bin/env node

/**
 * Test RDS PostgreSQL connection
 * Usage: node scripts/test-rds-connection.js [DATABASE_URL]
 * 
 * If DATABASE_URL is not provided, it will prompt or use default from env.
 */

const { Pool } = require('pg');
const readline = require('readline');

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

function question(query) {
  return new Promise((resolve) => rl.question(query, resolve));
}

async function testConnection(databaseUrl) {
  console.log('Testing RDS connection...\n');
  console.log(`Database URL: ${databaseUrl.replace(/:[^:@]+@/, ':****@')}\n`);

  const opts = { connectionString: databaseUrl };
  if (databaseUrl.includes('rds.amazonaws.com')) {
    opts.ssl = { rejectUnauthorized: false };
  }
  const pool = new Pool(opts);

  try {
    // Test basic connection
    console.log('1. Testing connection...');
    const client = await pool.connect();
    console.log('   ✅ Connected successfully\n');

    // Test query
    console.log('2. Testing query...');
    const result = await client.query('SELECT version()');
    console.log(`   ✅ PostgreSQL version: ${result.rows[0].version.split(' ')[0]} ${result.rows[0].version.split(' ')[1]}\n`);

    // Check tables
    console.log('3. Checking tables...');
    const tablesResult = await client.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public'
      ORDER BY table_name
    `);
    const tables = tablesResult.rows.map(r => r.table_name);
    console.log(`   ✅ Found ${tables.length} tables: ${tables.join(', ')}\n`);

    // Check products count
    if (tables.includes('products')) {
      const productsResult = await client.query('SELECT COUNT(*) as count FROM products');
      console.log(`4. Products in database: ${productsResult.rows[0].count}\n`);
    }

    // Check users count
    if (tables.includes('users')) {
      const usersResult = await client.query('SELECT COUNT(*) as count FROM users');
      console.log(`5. Users in database: ${usersResult.rows[0].count}\n`);
    }

    // Check orders count
    if (tables.includes('orders')) {
      const ordersResult = await client.query('SELECT COUNT(*) as count FROM orders');
      console.log(`6. Orders in database: ${ordersResult.rows[0].count}\n`);
    }

    client.release();
    console.log('✅ All tests passed! RDS connection is working.\n');
    process.exit(0);
  } catch (err) {
    console.error('❌ Connection failed:\n');
    console.error(`   Error: ${err.message}\n`);
    
    if (err.code === 'ENOTFOUND') {
      console.error('   💡 Check: Is the RDS endpoint correct?');
    } else if (err.code === 'ETIMEDOUT') {
      console.error('   💡 Check: Is the security group allowing your IP?');
    } else if (err.code === '28P01') {
      console.error('   💡 Check: Are username and password correct?');
    } else if (err.code === '3D000') {
      console.error('   💡 Check: Does the database exist?');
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

  await testConnection(databaseUrl);
}

main().catch((err) => {
  console.error('Unexpected error:', err);
  process.exit(1);
});
