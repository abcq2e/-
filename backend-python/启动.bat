@echo off
chcp 65001 >nul
echo ========================================
echo 健康管理平台 - Python后端启动脚本
echo ========================================
echo.

cd /d %~dp0

echo [1/3] 检查Python安装...
python --version >nul 2>&1
if %errorlevel% neq 0 (
    python3 --version >nul 2>&1
    if %errorlevel% neq 0 (
        echo ❌ 错误: 未找到Python！
        echo 请确保Python已安装并添加到PATH
        echo.
        pause
        exit /b 1
    ) else (
        set PYTHON_CMD=python3
    )
) else (
    set PYTHON_CMD=python
)

echo ✅ Python已找到
%PYTHON_CMD% --version
echo.

echo [2/3] 检查依赖包...
%PYTHON_CMD% -m pip show flask >nul 2>&1
if %errorlevel% neq 0 (
    echo ⚠️  依赖包未安装，正在安装...
    %PYTHON_CMD% -m pip install -r requirements.txt
    if %errorlevel% neq 0 (
        echo ❌ 依赖安装失败！
        pause
        exit /b 1
    )
) else (
    echo ✅ 依赖包已安装
)
echo.

echo [3/3] 启动后端服务...
echo.
echo ========================================
echo 服务器启动中，请稍候...
echo 按 Ctrl+C 停止服务
echo ========================================
echo.

%PYTHON_CMD% app.py

pause
