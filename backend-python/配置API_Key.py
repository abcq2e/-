"""
配置API Key脚本
自动更新.env文件中的DASHSCOPE_API_KEY
"""
import os
from pathlib import Path

# 新的API Key
NEW_API_KEY = 'YOUR_DASHSCOPE_API_KEY'

# .env文件路径
ENV_FILE = Path(__file__).parent / '.env'

def update_api_key():
    """更新.env文件中的API Key"""
    print("=" * 60)
    print("🔧 开始配置API Key...")
    print("=" * 60)
    
    # 读取现有配置
    existing_config = {}
    if ENV_FILE.exists():
        print(f"📄 读取现有配置文件: {ENV_FILE}")
        with open(ENV_FILE, 'r', encoding='utf-8') as f:
            for line in f:
                line = line.strip()
                if line and not line.startswith('#') and '=' in line:
                    key, value = line.split('=', 1)
                    existing_config[key.strip()] = value.strip()
        print(f"✅ 已读取 {len(existing_config)} 个配置项")
    else:
        print("📄 配置文件不存在，将创建新文件")
    
    # 更新API Key
    old_key = existing_config.get('DASHSCOPE_API_KEY', '')
    existing_config['DASHSCOPE_API_KEY'] = NEW_API_KEY
    
    # 写入配置文件
    print(f"\n🔄 更新API Key...")
    print(f"   旧值: {old_key[:15]}..." if old_key else "   旧值: (未设置)")
    print(f"   新值: {NEW_API_KEY[:15]}...")
    
    with open(ENV_FILE, 'w', encoding='utf-8') as f:
        # 写入其他配置
        for key, value in existing_config.items():
            if key != 'DASHSCOPE_API_KEY':
                f.write(f"{key}={value}\n")
        
        # 写入API Key（放在最后，确保优先级）
        f.write(f"\n# DashScope API Key\n")
        f.write(f"DASHSCOPE_API_KEY={NEW_API_KEY}\n")
    
    print(f"✅ API Key已更新到: {ENV_FILE}")
    
    # 验证配置
    print(f"\n🔍 验证配置...")
    from dotenv import load_dotenv
    load_dotenv(ENV_FILE)
    
    loaded_key = os.getenv('DASHSCOPE_API_KEY', '')
    if loaded_key == NEW_API_KEY:
        print(f"✅ 配置验证成功！")
        print(f"   已加载的API Key: {loaded_key[:15]}...")
    else:
        print(f"❌ 配置验证失败！")
        print(f"   期望: {NEW_API_KEY[:15]}...")
        print(f"   实际: {loaded_key[:15]}..." if loaded_key else "   实际: (未加载)")
        return False
    
    print("\n" + "=" * 60)
    print("✅ API Key配置完成！")
    print("=" * 60)
    print("\n📝 下一步操作：")
    print("1. 停止当前运行的后端服务（如果正在运行）")
    print("2. 重新启动后端服务：python app.py")
    print("3. 确认看到：✓ API Key已配置: sk-55a899...")
    print("4. 在小程序中测试拍照识别")
    print("\n" + "=" * 60)
    
    return True

if __name__ == '__main__':
    try:
        success = update_api_key()
        if success:
            print("\n🎉 配置成功！请重启后端服务。")
        else:
            print("\n❌ 配置失败，请检查错误信息。")
    except Exception as e:
        print(f"\n❌ 配置过程中出现错误: {str(e)}")
        import traceback
        traceback.print_exc()
