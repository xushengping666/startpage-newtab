@echo off
setlocal
echo 正在以管理员身份重启 PclBridge...
powershell -NoProfile -ExecutionPolicy Bypass -Command "Get-Process PclBridge -ErrorAction SilentlyContinue | Stop-Process -Force"
timeout /t 1 /nobreak >nul
powershell -NoProfile -ExecutionPolicy Bypass -Command "Start-Process -FilePath '%~dp0PclBridge.exe' -ArgumentList 'chrome-extension://jbbpipijnhljkkhdbfimmohcdjmlfcnf/','--parent-window=0' -Verb RunAs"
echo.
echo 已请求管理员权限，请在 UAC 弹窗点“是”。
pause
