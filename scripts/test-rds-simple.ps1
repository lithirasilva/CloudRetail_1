# Simple RDS Connection Test for PowerShell
# Usage: .\scripts\test-rds-simple.ps1

$RDS_HOST = "cloudretail-db.ch8qwac8k0e2.ap-south-1.rds.amazonaws.com"
$RDS_PORT = "5432"
$RDS_DB = "cloudretail"
$RDS_USER = "cloudretail"
$RDS_PASSWORD = "cloudretail123"

Write-Host "Testing RDS connection..." -ForegroundColor Cyan
Write-Host "Host: $RDS_HOST" -ForegroundColor Gray
Write-Host "Database: $RDS_DB" -ForegroundColor Gray
Write-Host ""

# Check if psql is available
$psqlPath = Get-Command psql -ErrorAction SilentlyContinue
if (-not $psqlPath) {
    Write-Host "❌ psql not found. Install PostgreSQL client or use Docker:" -ForegroundColor Red
    Write-Host "   docker run -it --rm postgres:15-alpine psql -h $RDS_HOST -U $RDS_USER -d $RDS_DB" -ForegroundColor Yellow
    exit 1
}

# Set password as environment variable (psql will read it)
$env:PGPASSWORD = $RDS_PASSWORD

Write-Host "Attempting connection..." -ForegroundColor Cyan

# Test connection with a simple query
$query = "SELECT version();"
$connectionString = "host=$RDS_HOST port=$RDS_PORT dbname=$RDS_DB user=$RDS_USER sslmode=prefer"

try {
    $result = psql -c $query $connectionString 2>&1
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host "✅ Connection successful!" -ForegroundColor Green
        Write-Host ""
        Write-Host "Testing database content..." -ForegroundColor Cyan
        
        # Check tables
        $tablesQuery = "SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' ORDER BY table_name;"
        Write-Host "Tables:" -ForegroundColor Yellow
        psql -c $tablesQuery $connectionString
        
        # Check products count
        $productsQuery = "SELECT COUNT(*) as count FROM products;"
        Write-Host "Products count:" -ForegroundColor Yellow
        psql -c $productsQuery $connectionString
        
        Write-Host ""
        Write-Host "✅ All tests passed!" -ForegroundColor Green
    } else {
        Write-Host "❌ Connection failed" -ForegroundColor Red
        Write-Host $result -ForegroundColor Red
        exit 1
    }
} catch {
    Write-Host "❌ Error: $_" -ForegroundColor Red
    exit 1
} finally {
    # Clear password from environment
    Remove-Item Env:PGPASSWORD -ErrorAction SilentlyContinue
}
