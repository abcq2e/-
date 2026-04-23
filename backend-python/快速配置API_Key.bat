@echo off
chcp 65001 >nul
echo ========================================
echo 🔧 正在更新API Key配置...
echo ========================================
echo.

cd /d "%~dp0"

python update_api_key.py

echo.
echo ========================================
echo ✅ 配置完成！
echo ========================================
echo.
echo ⚠️  重要提示：
echo 1. 请重启后端服务以加载新的API Key
echo 2. 在后端服务窗口按 Ctrl+C 停止服务
echo 3. 然后运行: python app.py
echo.
pause
