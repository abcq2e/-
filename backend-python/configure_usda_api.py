"""
USDA API配置脚本
自动配置USDA API密钥到.env文件
"""
import os
from pathlib import Path

def configure_usda_api(api_key: str):
    """配置USDA API密钥"""
    env_file = Path(__file__).parent / '.env'
    
    # 读取现有配置（如果存在）
    existing_config = {}
    if env_file.exists():
        with open(env_file, 'r', encoding='utf-8') as f:
            for line in f:
                line = line.strip()
                if line and not line.startswith('#') and '=' in line:
                    key, value = line.split('=', 1)
                    existing_config[key.strip()] = value.strip()
    
    # 更新配置
    existing_config['USE_EXTERNAL_NUTRITION_DB'] = 'true'
    existing_config['USDA_API_KEY'] = api_key
    
    # 写入.env文件
    with open(env_file, 'w', encoding='utf-8') as f:
        f.write("# Environment Variables\n")
        f.write("# 自动生成于配置脚本\n\n")
        
        f.write("# ========== 第三方营养数据库配置 ==========\n")
        f.write("# 是否启用外部营养数据库（设置为true启用）\n")
        f.write(f"USE_EXTERNAL_NUTRITION_DB={existing_config['USE_EXTERNAL_NUTRITION_DB']}\n\n")
        
        f.write("# USDA FoodData Central API ⭐⭐⭐ 强烈推荐（完全免费，无限制）\n")
        f.write("# 注册地址: https://fdc.nal.usda.gov/api-guide.html\n")
        f.write(f"USDA_API_KEY={existing_config['USDA_API_KEY']}\n\n")
        
        # 保留其他配置（如果存在）
        if 'DASHSCOPE_API_KEY' in existing_config:
            f.write("# ========== 其他配置 ==========\n")
            f.write("# 通义千问API Key（用于图片识别）\n")
            f.write(f"DASHSCOPE_API_KEY={existing_config.get('DASHSCOPE_API_KEY', '')}\n\n")
        
        if 'PORT' in existing_config:
            f.write("# 服务器配置\n")
            f.write(f"PORT={existing_config.get('PORT', '5000')}\n")
            f.write(f"DEBUG={existing_config.get('DEBUG', 'False')}\n")
    
    print("✅ USDA API配置成功！")
    print(f"   API Key: {api_key[:10]}...{api_key[-5:]}")
    print(f"   配置文件: {env_file}")
    print("\n📝 下一步：")
    print("   1. 重启后端服务: python app.py")
    print("   2. 系统会自动从USDA加载营养数据")

if __name__ == '__main__':
    # 用户提供的API密钥
    api_key = "YOUR_USDA_API_KEY"
    
    print("🔧 正在配置USDA API...")
    configure_usda_api(api_key)
