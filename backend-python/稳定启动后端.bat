@echo off
chcp 65001 >nul
title 健康管理平台后端服务（稳定版）
color 0A

echo ========================================
echo 启动健康管理平台后端服务（稳定版）
echo ========================================
echo.

cd /d "%~dp0"

echo [1/4] 检查Python环境...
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

echo [2/4] 检查5000端口占用情况...
netstat -ano | findstr :5000 >nul 2>&1
if errorlevel 0 (
    echo [警告] 5000端口已被占用
    echo 正在查找占用端口的进程...
    for /f "tokens=5" %%a in ('netstat -ano ^| findstr :5000') do (
        echo 进程ID: %%a
        echo 是否要关闭占用端口的进程？(Y/N)
        set /p choice=
        if /i "!choice!"=="Y" (
            taskkill /F /PID %%a >nul 2>&1
            echo [成功] 已关闭占用端口的进程
            timeout /t 2 >nul
        )
    )
) else (
    echo [成功] 5000端口未被占用
)
echo.

echo [3/4] 检查依赖包...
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

echo [4/4] 检查代码错误...
python -c "import app" >nul 2>&1
if errorlevel 1 (
    echo [错误] 代码有错误，无法导入app模块
    echo 正在显示详细错误信息...
    python -c "import app" 2>&1
    pause
    exit /b 1
)
echo [成功] 代码检查通过
echo.

echo [启动] 启动后端服务...
echo.
echo [重要提示]
echo 1. 请保持此窗口打开
echo 2. 关闭窗口会停止服务
echo 3. 看到本机地址 http://127.0.0.1:5000 即说明启动成功
echo.
echo ========================================
echo.

python app.py

if errorlevel 1 (
    echo.
    echo [错误] 服务启动失败
    echo 请查看上面的错误信息
    pause
)
