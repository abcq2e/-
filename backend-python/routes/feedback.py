"""
反馈路由 - 餐食喜欢/不喜欢
"""
from flask import Blueprint, request, jsonify

feedback_bp = Blueprint('feedback', __name__)


@feedback_bp.route('/meal', methods=['POST'])
def submit_meal_feedback():
    """
    提交餐食反馈（喜欢/不喜欢）
    请求体 JSON: { userId, mealId, feedback }，feedback 为 'like' 或 'dislike'
    """
    try:
        data = request.get_json() or {}
        userId = data.get('userId')
        mealId = data.get('mealId')
        feedback = data.get('feedback')
        if not mealId or feedback not in ('like', 'dislike'):
            return jsonify({'success': False, 'message': '缺少 mealId 或 feedback 无效（须为 like/dislike）'}), 400
        # 目前仅做接收并返回成功，与前端本地画像一致；后续可在此持久化到数据库
        return jsonify({'success': True, 'message': '反馈已记录'})
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500
