"""
测试脚本 - 测试API是否正常工作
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

# 移除BASE_URL配置，dashscope库使用默认端点
# 如果.env中有BASE_URL，暂时忽略（因为dashscope库不支持直接设置）
base_url = os.getenv('DASHSCOPE_BASE_URL', '')
if base_url:
    print(f"[信息] 检测到BASE_URL配置，但dashscope库将使用默认端点")
    print(f"[提示] 如需使用兼容模式，请参考dashscope官方文档")

# 测试文本生成（简单测试）
try:
    from dashscope import Generation
    
    print("\n正在测试通义千问API连接...")
    print("[调试] 发送API请求...")
    
    response = Generation.call(
        model='qwen-plus',
        prompt='你好，请回复"测试成功"',
        max_tokens=20
    )
    
    # 详细检查响应结构
    print(f"[调试] 响应状态码: {response.status_code}")
    print(f"[调试] 响应类型: {type(response)}")
    print(f"[调试] 响应对象属性: {dir(response)}")
    
    if hasattr(response, 'output'):
        print(f"[调试] response.output 存在: {response.output}")
        print(f"[调试] response.output 类型: {type(response.output)}")
    else:
        print("[调试] response.output 不存在")
    
    if hasattr(response, 'message'):
        print(f"[调试] response.message: {response.message}")
    
    if hasattr(response, 'request_id'):
        print(f"[调试] 请求ID: {response.request_id}")
    
    # 检查响应状态码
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
        elif response.status_code == 429:
            print("\n[提示] 429错误：请求频率过高，请稍后再试")
        exit(1)
    
    # 状态码是200，安全地检查响应结构
    if not hasattr(response, 'output') or response.output is None:
        print(f"[失败] API响应异常: response.output 为 None 或不存在")
        print(f"[调试] 这可能表示API调用失败，但返回了200状态码")
        if hasattr(response, 'message'):
            print(f"[调试] response.message: {response.message}")
        print(f"[调试] response 属性: {[attr for attr in dir(response) if not attr.startswith('_')]}")
        exit(1)
    
    # dashscope API可能返回两种格式：
    # 格式1: output.text (新格式)
    # 格式2: output.choices[0].message.content (旧格式)
    result = None
    
    # 优先尝试新格式：直接使用 text 字段
    if hasattr(response.output, 'text') and response.output.text:
        result = response.output.text
        print(f"[调试] 使用新格式 (output.text) 获取结果")
    # 尝试旧格式：使用 choices
    elif hasattr(response.output, 'choices') and response.output.choices:
        if len(response.output.choices) > 0:
            choice = response.output.choices[0]
            if hasattr(choice, 'message') and hasattr(choice.message, 'content'):
                result = choice.message.content
                print(f"[调试] 使用旧格式 (output.choices[0].message.content) 获取结果")
    
    # 如果两种格式都失败
    if result is None:
        print(f"[失败] API响应格式异常: 无法从响应中提取结果")
        print(f"[调试] response.output 属性: {[attr for attr in dir(response.output) if not attr.startswith('_')]}")
        print(f"[调试] response.output 内容: {response.output}")
        if hasattr(response.output, 'text'):
            print(f"[调试] output.text: {response.output.text}")
        if hasattr(response.output, 'choices'):
            print(f"[调试] output.choices: {response.output.choices}")
        exit(1)
    
    # 成功获取结果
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
    print("3. dashscope库未正确安装")
    print("4. BASE_URL配置错误")
    print("5. API服务暂时不可用")
    print("\n请检查配置后重试")
