@echo off
chcp 65001 >nul
echo ========================================
echo 🔧 强制更新API Key并提示重启
echo ========================================
echo.

cd /d "%~dp0"

echo [1/2] 正在更新API Key...
python 强制更新API_Key.py

echo.
echo ========================================
echo [2/2] 请手动重启后端服务
echo ========================================
echo.
echo ⚠️  重要：后端服务必须重启才能加载新API Key！
echo.
echo 操作步骤：
echo 1. 在后端服务窗口按 Ctrl+C 停止服务
echo 2. 等待服务完全停止
echo 3. 运行: python app.py
echo 4. 确认看到: API Key已配置: sk-55a899...
echo.
pause
