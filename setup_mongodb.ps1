# MongoDB Setup Script for Windows
# This script will help you set up MongoDB for the AI Graphical Asset Generator

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "MongoDB Setup for AI Asset Generator" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Check if MongoDB is already installed
Write-Host "Checking for MongoDB installation..." -ForegroundColor Yellow
$mongoInstalled = Get-Command mongod -ErrorAction SilentlyContinue

if ($mongoInstalled) {
    Write-Host "[OK] MongoDB is already installed!" -ForegroundColor Green
    $mongoVersion = mongod --version | Select-String "db version"
    Write-Host "    $mongoVersion" -ForegroundColor Gray
} else {
    Write-Host "[!] MongoDB is not installed" -ForegroundColor Red
    Write-Host ""
    Write-Host "Please install MongoDB:" -ForegroundColor Yellow
    Write-Host "1. Visit: https://www.mongodb.com/try/download/community" -ForegroundColor White
    Write-Host "2. Download MongoDB Community Server for Windows" -ForegroundColor White
    Write-Host "3. Run the installer and choose 'Complete' installation" -ForegroundColor White
    Write-Host "4. Install as a Windows Service (recommended)" -ForegroundColor White
    Write-Host ""
    Write-Host "After installation, run this script again." -ForegroundColor Yellow
    Write-Host ""
    Read-Host "Press Enter to exit"
    exit
}

# Check if MongoDB service is running
Write-Host ""
Write-Host "Checking MongoDB service status..." -ForegroundColor Yellow
$mongoService = Get-Service -Name MongoDB -ErrorAction SilentlyContinue

if ($mongoService) {
    if ($mongoService.Status -eq "Running") {
        Write-Host "[OK] MongoDB service is running!" -ForegroundColor Green
    } else {
        Write-Host "[!] MongoDB service is not running. Starting..." -ForegroundColor Yellow
        try {
            Start-Service -Name MongoDB
            Write-Host "[OK] MongoDB service started successfully!" -ForegroundColor Green
        } catch {
            Write-Host "[ERROR] Failed to start MongoDB service" -ForegroundColor Red
            Write-Host "Try running: net start MongoDB" -ForegroundColor Yellow
        }
    }
} else {
    Write-Host "[!] MongoDB service not found" -ForegroundColor Red
    Write-Host "MongoDB might not be installed as a service." -ForegroundColor Yellow
}

# Test MongoDB connection
Write-Host ""
Write-Host "Testing MongoDB connection..." -ForegroundColor Yellow
try {
    $testConnection = mongosh --eval "db.version()" --quiet 2>&1
    if ($LASTEXITCODE -eq 0) {
        Write-Host "[OK] Successfully connected to MongoDB!" -ForegroundColor Green
    } else {
        Write-Host "[!] Could not connect to MongoDB" -ForegroundColor Red
    }
} catch {
    Write-Host "[!] mongosh not found, trying mongo shell..." -ForegroundColor Yellow
    try {
        $testConnection = mongo --eval "db.version()" --quiet 2>&1
        if ($LASTEXITCODE -eq 0) {
            Write-Host "[OK] Successfully connected to MongoDB!" -ForegroundColor Green
        }
    } catch {
        Write-Host "[!] Could not test connection" -ForegroundColor Yellow
    }
}

# Install Python dependencies
Write-Host ""
Write-Host "Installing Python dependencies..." -ForegroundColor Yellow
Set-Location -Path "$PSScriptRoot\backend"

if (Test-Path "requirements.txt") {
    Write-Host "Installing motor, pymongo, python-dotenv..." -ForegroundColor Gray
    pip install motor pymongo python-dotenv --quiet
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host "[OK] Python dependencies installed!" -ForegroundColor Green
    } else {
        Write-Host "[ERROR] Failed to install dependencies" -ForegroundColor Red
        Write-Host "Try running manually: pip install motor pymongo python-dotenv" -ForegroundColor Yellow
    }
} else {
    Write-Host "[!] requirements.txt not found" -ForegroundColor Red
}

# Verify .env configuration
Write-Host ""
Write-Host "Checking .env configuration..." -ForegroundColor Yellow
if (Test-Path ".env") {
    $envContent = Get-Content ".env" -Raw
    if ($envContent -match "MONGODB_URL") {
        Write-Host "[OK] MongoDB configuration found in .env" -ForegroundColor Green
        $mongoUrl = ($envContent | Select-String "MONGODB_URL=(.+)" | ForEach-Object { $_.Matches.Groups[1].Value })
        Write-Host "    URL: $mongoUrl" -ForegroundColor Gray
    } else {
        Write-Host "[!] MONGODB_URL not found in .env" -ForegroundColor Yellow
        Write-Host "Adding MongoDB configuration..." -ForegroundColor Yellow
        Add-Content -Path ".env" -Value "`n# MongoDB Configuration"
        Add-Content -Path ".env" -Value "MONGODB_URL=mongodb://localhost:27017"
        Add-Content -Path ".env" -Value "MONGODB_DB_NAME=genart_assets"
        Write-Host "[OK] MongoDB configuration added to .env" -ForegroundColor Green
    }
} else {
    Write-Host "[!] .env file not found" -ForegroundColor Red
}

# Run migration
Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Ready to migrate assets to MongoDB!" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "This will scan your static/available and static/generated directories" -ForegroundColor White
Write-Host "and import all assets into MongoDB." -ForegroundColor White
Write-Host ""
$runMigration = Read-Host "Run migration now? (Y/N)"

if ($runMigration -eq "Y" -or $runMigration -eq "y") {
    Write-Host ""
    Write-Host "Running migration..." -ForegroundColor Yellow
    python migrate_to_mongodb.py
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host ""
        Write-Host "[SUCCESS] Migration completed!" -ForegroundColor Green
    } else {
        Write-Host ""
        Write-Host "[ERROR] Migration failed" -ForegroundColor Red
        Write-Host "Check the error messages above for details." -ForegroundColor Yellow
    }
} else {
    Write-Host ""
    Write-Host "Skipping migration. You can run it later with:" -ForegroundColor Yellow
    Write-Host "    cd backend" -ForegroundColor White
    Write-Host "    python migrate_to_mongodb.py" -ForegroundColor White
}

# Summary
Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Setup Summary" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Next steps:" -ForegroundColor Yellow
Write-Host "1. Start the backend:" -ForegroundColor White
Write-Host "   cd backend" -ForegroundColor Gray
Write-Host "   uvicorn main:app --reload" -ForegroundColor Gray
Write-Host ""
Write-Host "2. Test the MongoDB API:" -ForegroundColor White
Write-Host "   curl http://localhost:8000/api/v2/assets?limit=10" -ForegroundColor Gray
Write-Host ""
Write-Host "3. View documentation:" -ForegroundColor White
Write-Host "   - Quick Start: MONGODB_QUICKSTART.md" -ForegroundColor Gray
Write-Host "   - Full Guide: README_MONGODB.md" -ForegroundColor Gray
Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""
Read-Host "Press Enter to exit"
