@echo off
chcp 65001 >nul
title 健康管理平台后端服务
color 0A

echo ========================================
echo 启动健康管理平台后端服务
echo ========================================
echo.

cd /d "%~dp0"

echo [1/3] 检查Python环境...
python --version >nul 2>&1
if errorlevel 1 (
    echo [错误] Python未安装或未添加到PATH
    echo 请先安装Python 3.7+
    pause
    exit /b 1
)
python --version
echo [成功] Python环境正常
echo.

echo [2/3] 检查依赖包...
python -c "import flask" >nul 2>&1
if errorlevel 1 (
    echo [警告] 依赖包未安装，正在安装...
    pip install -r requirements.txt
    if errorlevel 1 (
        echo [错误] 依赖包安装失败
        pause
        exit /b 1
    )
)
echo [成功] 依赖包已安装
echo.

echo [3/3] 启动后端服务...
echo.
echo [重要提示]
echo 1. 请保持此窗口打开
echo 2. 关闭窗口会停止服务
echo 3. 看到本机地址 http://127.0.0.1:5000 即说明启动成功
echo.
echo ========================================
echo.

python app.py

pause
