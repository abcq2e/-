"""
测试脚本 - 测试API是否正常工作（增强版）
"""
import os
import sys
from dotenv import load_dotenv
import dashscope

# 设置UTF-8编码，避免Windows终端显示问题
if sys.platform == 'win32':
    try:
        sys.stdout.reconfigure(encoding='utf-8')
    except:
        pass

# 加载环境变量
load_dotenv()

# 测试API Key
api_key = os.getenv('DASHSCOPE_API_KEY', '')
if not api_key:
    print("[错误] 未找到DASHSCOPE_API_KEY环境变量")
    print("请检查.env文件是否存在，并且包含DASHSCOPE_API_KEY")
    exit(1)

print(f"[成功] 找到API Key: {api_key[:10]}...")

# 设置API Key
dashscope.api_key = api_key

# 测试文本生成（简单测试）
try:
    from dashscope import Generation
    
    print("\n正在测试通义千问API连接...")
    
    response = Generation.call(
        model='qwen-plus',
        prompt='你好，请回复"测试成功"',
        max_tokens=20
    )
    
    # 检查响应状态码
    print(f"[调试] 响应状态码: {response.status_code}")
    
    # 如果状态码不是200，直接报错
    if response.status_code != 200:
        print(f"[失败] API调用失败")
        print(f"状态码: {response.status_code}")
        if hasattr(response, 'message'):
            print(f"错误信息: {response.message}")
        if hasattr(response, 'code'):
            print(f"错误代码: {response.code}")
        if hasattr(response, 'request_id'):
            print(f"请求ID: {response.request_id}")
        
        # 根据状态码给出建议
        if response.status_code == 401:
            print("\n[提示] 401错误：API Key无效或已过期")
            print("请检查：1. API Key是否正确 2. 是否在DashScope控制台启用")
        elif response.status_code == 403:
            print("\n[提示] 403错误：API Key权限不足")
            print("请检查API Key是否有访问该模型的权限")
        elif response.status_code == 429:
            print("\n[提示] 429错误：请求频率过高")
            print("请稍后再试")
        
        exit(1)
    
    # 状态码是200，检查响应结构
    if not hasattr(response, 'output'):
        print(f"[失败] API响应异常: response 没有 output 属性")
        print(f"[调试] response 属性: {[attr for attr in dir(response) if not attr.startswith('_')]}")
        exit(1)
    
    if response.output is None:
        print(f"[失败] API响应异常: response.output 为 None")
        print(f"[调试] 这可能表示API调用失败，但返回了200状态码")
        if hasattr(response, 'message'):
            print(f"[调试] response.message: {response.message}")
        exit(1)
    
    # 检查choices
    if not hasattr(response.output, 'choices'):
        print(f"[失败] API响应异常: response.output 没有 choices 属性")
        print(f"[调试] response.output 属性: {[attr for attr in dir(response.output) if not attr.startswith('_')]}")
        exit(1)
    
    if not response.output.choices or len(response.output.choices) == 0:
        print(f"[失败] API响应异常: choices 数组为空")
        exit(1)
    
    # 获取第一个choice
    choice = response.output.choices[0]
    
    # 检查message结构
    if not hasattr(choice, 'message'):
        print(f"[失败] API响应异常: choice 没有 message 属性")
        print(f"[调试] choice 属性: {[attr for attr in dir(choice) if not attr.startswith('_')]}")
        exit(1)
    
    if not hasattr(choice.message, 'content'):
        print(f"[失败] API响应异常: choice.message 没有 content 属性")
        print(f"[调试] choice.message 属性: {[attr for attr in dir(choice.message) if not attr.startswith('_')]}")
        exit(1)
    
    # 成功获取结果
    result = choice.message.content
    print(f"[成功] API连接成功！")
    print(f"回复: {result}")
    print("\n[完成] 配置正确，可以启动后端服务了！")
    print("运行命令: python app.py")
        
except Exception as e:
    print(f"[失败] 测试失败: {str(e)}")
    import traceback
    print("\n详细错误信息:")
    traceback.print_exc()
    print("\n可能的原因：")
    print("1. API Key无效或已过期")
    print("2. 网络连接问题")
    print("3. dashscope库未正确安装或版本不匹配")
    print("4. API服务暂时不可用")
    print("\n建议操作：")
    print("1. 检查API Key：登录 https://dashscope.console.aliyun.com/")
    print("2. 更新dashscope库：python -m pip install --upgrade dashscope")
    print("3. 检查网络连接")
    print("\n请检查配置后重试")
