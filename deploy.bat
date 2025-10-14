@echo off
echo ========================================
echo   GenArt Palette - Netlify Deployment
echo ========================================
echo.

echo [1/3] Building project...
call npm run build
if %errorlevel% neq 0 (
    echo Build failed! Please fix errors and try again.
    pause
    exit /b %errorlevel%
)

echo.
echo [2/3] Build successful!
echo.
echo [3/3] Ready to deploy to Netlify
echo.
echo Choose deployment method:
echo   1. Deploy with Netlify CLI (recommended)
echo   2. Manual deployment instructions
echo.

set /p choice="Enter choice (1 or 2): "

if "%choice%"=="1" (
    echo.
    echo Checking for Netlify CLI...
    where netlify >nul 2>nul
    if %errorlevel% neq 0 (
        echo Netlify CLI not found. Installing...
        call npm install -g netlify-cli
    )
    
    echo.
    echo Deploying to Netlify...
    call netlify deploy --prod
    
    echo.
    echo Deployment complete!
    echo Your site should be live now.
) else (
    echo.
    echo Manual Deployment Steps:
    echo 1. Go to https://app.netlify.com/
    echo 2. Click "Add new site" - "Deploy manually"
    echo 3. Drag and drop the "dist" folder
    echo 4. Wait for deployment
    echo.
    echo Your dist folder is ready at: %cd%\dist
)

echo.
pause
