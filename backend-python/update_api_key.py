"""
更新.env文件中的DASHSCOPE_API_KEY
"""
import os
from pathlib import Path

# 新的API Key
NEW_API_KEY = "YOUR_DASHSCOPE_API_KEY"

# .env文件路径
env_file = Path(__file__).parent / ".env"

def update_env_file():
    """更新.env文件中的API Key"""
    print("=" * 50)
    print("🔧 开始更新API Key配置...")
    print("=" * 50)
    
    # 读取现有配置
    existing_config = {}
    if env_file.exists():
        print(f"📖 读取现有配置文件: {env_file}")
        with open(env_file, 'r', encoding='utf-8') as f:
            for line in f:
                line = line.strip()
                if line and not line.startswith('#') and '=' in line:
                    key, value = line.split('=', 1)
                    existing_config[key.strip()] = value.strip()
        print(f"✅ 已读取 {len(existing_config)} 个配置项")
    else:
        print(f"⚠️  配置文件不存在，将创建新文件: {env_file}")
    
    # 更新API Key
    existing_config['DASHSCOPE_API_KEY'] = NEW_API_KEY
    print(f"✅ 已更新 DASHSCOPE_API_KEY={NEW_API_KEY[:10]}...")
    
    # 写入配置文件
    print(f"💾 写入配置文件: {env_file}")
    with open(env_file, 'w', encoding='utf-8') as f:
        # 写入API Key（最重要）
        f.write(f"DASHSCOPE_API_KEY={NEW_API_KEY}\n")
        
        # 写入其他配置（如果存在）
        for key, value in existing_config.items():
            if key != 'DASHSCOPE_API_KEY':
                f.write(f"{key}={value}\n")
    
    print("=" * 50)
    print("✅ API Key配置更新完成！")
    print("=" * 50)
    print(f"📝 新API Key: {NEW_API_KEY[:10]}...")
    print("")
    print("⚠️  重要提示：")
    print("1. 请重启后端服务以加载新的API Key")
    print("2. 在后端服务窗口按 Ctrl+C 停止服务")
    print("3. 然后运行: python app.py")
    print("=" * 50)

if __name__ == "__main__":
    try:
        update_env_file()
    except Exception as e:
        print(f"❌ 更新失败: {str(e)}")
        import traceback
        traceback.print_exc()
