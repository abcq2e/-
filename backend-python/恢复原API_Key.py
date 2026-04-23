"""
恢复原来的API Key配置
"""
import os
from pathlib import Path

# 原来的API Key
OLD_API_KEY = "YOUR_DASHSCOPE_API_KEY"

# .env文件路径
ENV_FILE = Path(__file__).parent / '.env'

def restore_old_api_key():
    """恢复原来的API Key"""
    print("=" * 60)
    print("🔄 恢复原来的API Key配置...")
    print("=" * 60)
    
    # 读取现有配置（除了DASHSCOPE_API_KEY）
    other_configs = []
    if ENV_FILE.exists():
        print(f"📖 读取现有配置文件: {ENV_FILE}")
        with open(ENV_FILE, 'r', encoding='utf-8') as f:
            for line in f:
                line = line.strip()
                # 跳过DASHSCOPE_API_KEY行，保留其他配置
                if line and not line.startswith('#') and '=' in line:
                    key = line.split('=', 1)[0].strip()
                    if key != 'DASHSCOPE_API_KEY':
                        other_configs.append(line)
        print(f"✅ 已保留 {len(other_configs)} 个其他配置项")
    else:
        print(f"⚠️  .env文件不存在，将创建新文件")
    
    # 恢复原来的API Key
    print(f"💾 恢复API Key配置...")
    with open(ENV_FILE, 'w', encoding='utf-8') as f:
        # 第一行是原来的API Key
        f.write(f"DASHSCOPE_API_KEY={OLD_API_KEY}\n")
        # 写入其他配置
        for config in other_configs:
            f.write(f"{config}\n")
    
    print(f"✅ 已恢复原来的API Key: {OLD_API_KEY[:10]}...")
    
    # 验证
    print(f"🔍 验证配置...")
    if ENV_FILE.exists():
        with open(ENV_FILE, 'r', encoding='utf-8') as f:
            content = f.read()
            if f"DASHSCOPE_API_KEY={OLD_API_KEY}" in content:
                print("✅ 验证成功：原来的API Key已恢复")
            else:
                print("❌ 验证失败")
    
    print("=" * 60)
    print("✅ API Key已恢复为原来的配置！")
    print("=" * 60)
    print(f"📝 原来的API Key: {OLD_API_KEY[:10]}...")
    print("")
    print("⚠️  提示：")
    print("1. 请重启后端服务以加载原来的API Key")
    print("2. 在后端服务窗口按 Ctrl+C 停止服务")
    print("3. 然后运行: python app.py")
    print("=" * 60)

if __name__ == "__main__":
    try:
        restore_old_api_key()
    except Exception as e:
        print(f"❌ 恢复失败: {str(e)}")
        import traceback
        traceback.print_exc()
