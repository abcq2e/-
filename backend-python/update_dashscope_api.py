"""
更新DashScope API Key到.env文件
"""
import os
import re

# 新的API Key
NEW_API_KEY = "YOUR_DASHSCOPE_API_KEY"

# .env文件路径
ENV_FILE = os.path.join(os.path.dirname(__file__), '.env')

def update_api_key():
    """更新.env文件中的DASHSCOPE_API_KEY"""
    
    # 读取现有.env文件内容
    env_content = ""
    if os.path.exists(ENV_FILE):
        with open(ENV_FILE, 'r', encoding='utf-8') as f:
            env_content = f.read()
    else:
        print(f"[信息] .env文件不存在，将创建新文件")
    
    # 更新或添加DASHSCOPE_API_KEY
    if 'DASHSCOPE_API_KEY' in env_content:
        # 使用正则表达式替换现有的API Key
        pattern = r'DASHSCOPE_API_KEY\s*=\s*[^\n\r]+'
        replacement = f'DASHSCOPE_API_KEY={NEW_API_KEY}'
        env_content = re.sub(pattern, replacement, env_content)
        print(f"[更新] 已更新DASHSCOPE_API_KEY")
    else:
        # 如果不存在，添加到文件末尾
        if env_content and not env_content.endswith('\n'):
            env_content += '\n'
        env_content += f'DASHSCOPE_API_KEY={NEW_API_KEY}\n'
        print(f"[添加] 已添加DASHSCOPE_API_KEY")
    
    # 写入文件
    with open(ENV_FILE, 'w', encoding='utf-8') as f:
        f.write(env_content)
    
    print(f"[成功] API Key已更新为: {NEW_API_KEY[:10]}...")
    print(f"[提示] 请重启后端服务以使新API Key生效")
    print(f"[命令] 在后端服务窗口按 Ctrl+C 停止，然后运行: python app.py")

if __name__ == '__main__':
    try:
        update_api_key()
    except Exception as e:
        print(f"[错误] 更新失败: {str(e)}")
        import traceback
        traceback.print_exc()
