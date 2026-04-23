"""
验证并修复.env文件中的DASHSCOPE_API_KEY
确保API Key正确配置
"""
import os
from pathlib import Path
from dotenv import load_dotenv

# 新的API Key
NEW_API_KEY = "YOUR_DASHSCOPE_API_KEY"

# .env文件路径
ENV_FILE = Path(__file__).parent / '.env'

def verify_and_fix():
    """验证并修复API Key配置"""
    print("=" * 60)
    print("🔍 验证并修复API Key配置...")
    print("=" * 60)
    
    # 步骤1：检查.env文件
    print("\n[步骤1] 检查.env文件...")
    if not ENV_FILE.exists():
        print(f"❌ .env文件不存在: {ENV_FILE}")
        print("📝 创建新的.env文件...")
        with open(ENV_FILE, 'w', encoding='utf-8') as f:
            f.write(f"DASHSCOPE_API_KEY={NEW_API_KEY}\n")
        print("✅ 已创建新的.env文件")
    else:
        print(f"✅ .env文件存在: {ENV_FILE}")
    
    # 步骤2：读取并检查当前配置
    print("\n[步骤2] 读取当前配置...")
    load_dotenv(ENV_FILE, override=True)  # 强制覆盖
    current_key = os.getenv('DASHSCOPE_API_KEY', '')
    
    if current_key:
        print(f"📝 当前API Key: {current_key[:10]}...")
        if current_key == NEW_API_KEY:
            print("✅ API Key已经是正确的！")
        else:
            print(f"⚠️  API Key不正确，需要更新")
            print(f"   当前: {current_key[:10]}...")
            print(f"   应该: {NEW_API_KEY[:10]}...")
    else:
        print("❌ 未找到DASHSCOPE_API_KEY配置")
    
    # 步骤3：强制更新
    print("\n[步骤3] 强制更新API Key...")
    with open(ENV_FILE, 'r', encoding='utf-8') as f:
        lines = f.readlines()
    
    # 更新或添加DASHSCOPE_API_KEY
    updated = False
    new_lines = []
    for line in lines:
        if line.strip().startswith('DASHSCOPE_API_KEY='):
            new_lines.append(f"DASHSCOPE_API_KEY={NEW_API_KEY}\n")
            updated = True
        else:
            new_lines.append(line)
    
    if not updated:
        # 如果不存在，添加到第一行
        new_lines.insert(0, f"DASHSCOPE_API_KEY={NEW_API_KEY}\n")
    
    # 写入文件
    with open(ENV_FILE, 'w', encoding='utf-8') as f:
        f.writelines(new_lines)
    
    print("✅ API Key已强制更新")
    
    # 步骤4：验证更新
    print("\n[步骤4] 验证更新...")
    load_dotenv(ENV_FILE, override=True)  # 重新加载
    verified_key = os.getenv('DASHSCOPE_API_KEY', '')
    
    if verified_key == NEW_API_KEY:
        print(f"✅ 验证成功！API Key: {verified_key[:10]}...")
    else:
        print(f"❌ 验证失败！")
        print(f"   期望: {NEW_API_KEY[:10]}...")
        print(f"   实际: {verified_key[:10] if verified_key else '未找到'}...")
    
    # 步骤5：显示文件内容
    print("\n[步骤5] .env文件内容（前3行）:")
    with open(ENV_FILE, 'r', encoding='utf-8') as f:
        for i, line in enumerate(f.readlines()[:3], 1):
            if 'DASHSCOPE_API_KEY' in line:
                # 只显示前20个字符，隐藏完整key
                masked = line[:30] + '...' if len(line) > 30 else line
                print(f"   {i}. {masked.strip()}")
            else:
                print(f"   {i}. {line.strip()}")
    
    print("\n" + "=" * 60)
    print("✅ 配置完成！")
    print("=" * 60)
    print("\n⚠️  重要提示：")
    print("1. 请完全停止后端服务（Ctrl+C）")
    print("2. 等待服务完全停止（看到命令提示符）")
    print("3. 重新启动: python app.py")
    print("4. 确认看到: ✅ API Key已配置: sk-55a899...")
    print("\n如果还是显示旧的API Key，可能是：")
    print("- 系统环境变量覆盖了.env文件")
    print("- 后端服务没有完全重启")
    print("- 有多个.env文件")
    print("=" * 60)

if __name__ == "__main__":
    try:
        verify_and_fix()
    except Exception as e:
        print(f"❌ 操作失败: {str(e)}")
        import traceback
        traceback.print_exc()
