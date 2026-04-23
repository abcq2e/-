
"""
健康管理平台 - Python后端主应用
使用Flask框架，集成通义千问大模型API
"""
from flask import Flask, request, jsonify
from flask_cors import CORS
import os
from dotenv import load_dotenv

# 加载环境变量
load_dotenv()

# 导入路由
from routes.recognition import recognition_bp
from routes.recommendation import recommendation_bp
from routes.user import user_bp
from routes.record import record_bp
from routes.report import report_bp
from routes.nutrition import nutrition_bp
from routes.feedback import feedback_bp

app = Flask(__name__)
CORS(app)  # 允许跨域请求

# 注册蓝图
app.register_blueprint(recognition_bp, url_prefix='/api/recognition')
app.register_blueprint(recommendation_bp, url_prefix='/api/recommendations')
app.register_blueprint(user_bp, url_prefix='/api/user')
app.register_blueprint(record_bp, url_prefix='/api/records')
app.register_blueprint(report_bp, url_prefix='/api/reports')
app.register_blueprint(nutrition_bp, url_prefix='/api/nutrition')
app.register_blueprint(feedback_bp, url_prefix='/api/feedback')

# 兼容旧路径：直接添加 /api/weekly-report 路由
from routes.report import get_weekly_report_alt
app.add_url_rule('/api/weekly-report', 'get_weekly_report_alt', get_weekly_report_alt, methods=['GET'])

@app.route('/')
def index():
    return jsonify({
        'status': 'success',
        'message': '健康管理平台API服务运行中',
        'version': '1.0.0'
    })

@app.route('/api/health', methods=['GET'])
def health_check():
    """健康检查接口"""
    return jsonify({
        'status': 'healthy',
        'timestamp': __import__('datetime').datetime.now().isoformat()
    })

if __name__ == '__main__':
    # 检查API Key
    dashscope_api_key = os.getenv('DASHSCOPE_API_KEY', '')
    if not dashscope_api_key:
        print("⚠️  警告: 未设置DASHSCOPE_API_KEY环境变量")
        print("请在.env文件中设置DASHSCOPE_API_KEY")
        print("AI功能将无法使用，但服务仍可启动用于测试")
        print("")
    else:
        print(f"✅ API Key已配置: {dashscope_api_key[:10]}...")
    
    port = int(os.getenv('PORT', 5000))
    debug = os.getenv('DEBUG', 'False').lower() == 'true'
    
    print(f"🚀 启动服务器...")
    print(f"📡 地址: http://localhost:{port}")
    print(f"🔍 健康检查: http://localhost:{port}/api/health")
    print("")
    print("⏳ 服务就绪约需 2～3 秒，若小程序先报「连接失败」请稍候再试或刷新页面")
    print("⚠️  请勿关闭本窗口！关闭 = 后端停止 = 小程序会报「连接失败」")
    print("    按 Ctrl+C 可停止服务")
    print("")
    use_reloader = os.getenv('USE_RELOADER', 'false').lower() == 'true'
    if debug and not use_reloader:
        print("提示: 已关闭自动重载(USE_RELOADER=false)，避免识别请求时因代码变更导致连接中断")
    app.run(host='0.0.0.0', port=port, debug=debug, use_reloader=use_reloader)
