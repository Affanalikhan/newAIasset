@echo off
echo ========================================
echo   Updating Netlify MVP
echo ========================================
echo.

echo [1/2] Building project with latest changes...
call npm run build

if %errorlevel% neq 0 (
    echo.
    echo ❌ Build failed! Please fix errors and try again.
    pause
    exit /b %errorlevel%
)

echo.
echo ✅ Build successful!
echo.
echo [2/2] Deploying to Netlify...
call netlify deploy --prod

if %errorlevel% neq 0 (
    echo.
    echo ❌ Deployment failed!
    pause
    exit /b %errorlevel%
)

echo.
echo ========================================
echo   ✅ Update Complete!
echo ========================================
echo.
echo Your MVP is now live with the latest changes!
echo.
echo Test your site:
echo - Admin access link in footer
echo - Admin button in header (after login)
echo - Commission system (1%%)
echo.
pause
