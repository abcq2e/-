"""
强制更新.env文件中的DASHSCOPE_API_KEY
确保API Key正确写入并验证
"""
import os
import re
from pathlib import Path

# 新的API Key
NEW_API_KEY = "YOUR_DASHSCOPE_API_KEY"

# .env文件路径
ENV_FILE = Path(__file__).parent / '.env'

def force_update_api_key():
    """强制更新API Key，确保正确写入"""
    print("=" * 60)
    print("🔧 强制更新API Key配置...")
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
    
    # 强制写入，确保DASHSCOPE_API_KEY在第一行
    print(f"💾 写入配置文件: {ENV_FILE}")
    with open(ENV_FILE, 'w', encoding='utf-8') as f:
        # 第一行必须是DASHSCOPE_API_KEY
        f.write(f"DASHSCOPE_API_KEY={NEW_API_KEY}\n")
        # 写入其他配置
        for config in other_configs:
            f.write(f"{config}\n")
    
    print(f"✅ 已强制更新 DASHSCOPE_API_KEY={NEW_API_KEY[:10]}...")
    
    # 验证写入
    print(f"🔍 验证配置...")
    if ENV_FILE.exists():
        with open(ENV_FILE, 'r', encoding='utf-8') as f:
            content = f.read()
            if f"DASHSCOPE_API_KEY={NEW_API_KEY}" in content:
                print("✅ 验证成功：API Key已正确写入")
            else:
                print("❌ 验证失败：API Key未正确写入")
                print(f"文件内容前100字符: {content[:100]}")
    
    print("=" * 60)
    print("✅ API Key强制更新完成！")
    print("=" * 60)
    print(f"📝 新API Key: {NEW_API_KEY[:10]}...")
    print("")
    print("⚠️  重要提示：")
    print("1. 请完全停止后端服务（Ctrl+C）")
    print("2. 等待服务完全停止")
    print("3. 重新启动: python app.py")
    print("4. 确认看到: API Key已配置: sk-55a899...")
    print("=" * 60)

if __name__ == "__main__":
    try:
        force_update_api_key()
    except Exception as e:
        print(f"❌ 更新失败: {str(e)}")
        import traceback
        traceback.print_exc()
