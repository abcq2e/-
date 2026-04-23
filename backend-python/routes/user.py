"""
用户相关路由
"""
from flask import Blueprint, request, jsonify

user_bp = Blueprint('user', __name__)


@user_bp.route('/profile', methods=['GET'])
def get_user_profile():
    """获取用户画像"""
    user_id = request.args.get('userId')
    
    # TODO: 从数据库获取用户画像
    return jsonify({
        'success': True,
        'data': {}
    })


@user_bp.route('/profile', methods=['POST'])
def update_user_profile():
    """更新用户画像"""
    # TODO: 实现用户画像更新
    return jsonify({
        'success': True,
        'message': '更新成功'
    })
