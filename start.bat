@echo off
echo Starting SoleStyle E-commerce Platform...
echo.
echo Starting XAMPP...
start "" "C:\xampp\xampp-control.exe"
timeout /t 5 /nobreak >nul

echo Starting Backend Server...
cd backend
start cmd /k "npm run dev"

echo Starting Frontend Development Server...
cd ../frontend
start cmd /k "npm run dev"

echo.
echo ========================================
echo SoleStyle is starting...
echo Backend: http://localhost:5000
echo Frontend: http://localhost:3000
echo Database: http://localhost/phpmyadmin
echo ========================================
echo.
echo Press any key to stop all servers...
pause >nul
taskkill /F /IM node.exe
taskkill /F /IM httpd.exe
taskkill /F /IM mysqld.exe