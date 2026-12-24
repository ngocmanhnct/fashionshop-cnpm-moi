@echo off
rem Phương án dự phòng A: chạy cửa hàng và trang quản trị trên máy này, mở 2 link https công khai
rem qua Cloudflare.
rem Bấm đúp file này, hoặc chạy trong cmd. Cần Docker Desktop đang chạy và file .env ở gốc repo.
rem Hướng dẫn đầy đủ: deploy\du-phong\README.md
chcp 65001 >nul
setlocal EnableExtensions
cd /d "%~dp0"
set "ENVFILE=%~dp0..\..\..\.env"
set "DC=docker compose --env-file "%ENVFILE%""

if not exist "%ENVFILE%" (
  echo [Lỗi] Không thấy file .env ở gốc repo. Copy .env.example thành .env rồi điền giá trị.
  goto :loi
)
docker info >nul 2>&1
if errorlevel 1 (
  echo [Lỗi] Docker chưa chạy. Mở Docker Desktop, chờ biểu tượng cá voi đứng yên rồi chạy lại.
  goto :loi
)

echo [1/3] Mở tunnel Cloudflare (bỏ tunnel cũ nếu còn)...
%DC% rm -sf cloudflared cloudflared-admin >nul 2>&1
%DC% up -d cloudflared cloudflared-admin
if errorlevel 1 goto :loi

call :laylink cloudflared PUBLIC_URL
if not defined PUBLIC_URL goto :khonglink
call :laylink cloudflared-admin ADMIN_PUBLIC_URL
if not defined ADMIN_PUBLIC_URL goto :khonglink
echo     Cửa hàng : %PUBLIC_URL%
echo     Quản trị : %ADMIN_PUBLIC_URL%

echo [2/3] Build và chạy MongoDB, ml-service, backend, 2 web, Caddy (lần đầu mất 10-15 phút)...
%DC% up -d --build --wait mongo ml-service backend frontend admin caddy
if errorlevel 1 (
  echo [Lỗi] Có container chưa chạy được. Xem: docker compose -p fashionshop-demo ps
  goto :loi
)

echo [3/3] Kiểm tra qua link công khai...
powershell -NoProfile -Command "try { (Invoke-WebRequest -UseBasicParsing -TimeoutSec 20 '%PUBLIC_URL%/actuator/health').Content } catch { exit 1 }"
if errorlevel 1 echo     Chưa gọi được qua link: link mới có thể cần 1-2 phút, thử lại trên trình duyệt.

> "%~dp0link-demo.txt" echo Cửa hàng: %PUBLIC_URL%
>> "%~dp0link-demo.txt" echo Quản trị: %ADMIN_PUBLIC_URL%
echo.
echo ================================================================
echo  Cửa hàng:
echo    Công khai : %PUBLIC_URL%
echo    Trên máy  : http://localhost:8088
echo  Trang quản trị:
echo    Công khai : %ADMIN_PUBLIC_URL%
echo    Trên máy  : http://localhost:8089
echo  2 link đã lưu vào deploy\du-phong\may-ca-nhan\link-demo.txt
echo  Link đổi mỗi lần chạy lại file này. Tắt: dung-demo.bat
echo  Đừng để máy ngủ (Sleep) trong lúc demo: tunnel sẽ đứt.
echo ================================================================
start "" "%PUBLIC_URL%"
endlocal
pause
exit /b 0

rem Chờ tunnel của service %1 có link rồi đặt vào biến %2 (tối đa 60 giây, không có thì để trống).
:laylink
set "%~2="
for /l %%i in (1,1,30) do (
  if not defined %~2 (
    for /f "usebackq delims=" %%u in (`powershell -NoProfile -Command "$m = (docker compose --env-file '%ENVFILE%' logs %~1 2>&1 | Select-String -Pattern 'https://[a-z0-9-]+\.trycloudflare\.com' | Select-Object -Last 1); if ($m) { $m.Matches[0].Value }"`) do set "%~2=%%u"
    if not defined %~2 timeout /t 2 /nobreak >nul
  )
)
exit /b 0

:khonglink
echo [Lỗi] Sau 60 giây tunnel chưa có link. Xem log: docker compose -p fashionshop-demo logs cloudflared cloudflared-admin
echo Web vẫn chạy được trên máy này ở http://localhost:8088 và :8089 nếu chạy tiếp bước 2 bằng tay.

:loi
endlocal
pause
exit /b 1
