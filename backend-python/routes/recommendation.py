"""
餐食推荐路由 - 处理个性化推荐请求
"""
import json
from flask import Blueprint, request, jsonify
from services.recommendation_service import RecommendationService
from services.user_profile_service import UserProfileService
from services.ai_service import ai_service

recommendation_bp = Blueprint('recommendation', __name__)

recommendation_service = RecommendationService()
profile_service = UserProfileService()

# 临时存储用户画像（实际应该从数据库获取）
_user_profiles_cache = {}


@recommendation_bp.route('/personalized', methods=['GET'])
def get_personalized_recommendations():
    """
    获取个性化推荐餐食。可选传入 userInfo（JSON 字符串）包含 healthGoal、diseaseHistory、bmi 等，用于生成针对用户健康情况的推荐原因。
    """
    try:
        user_id = (request.args.get('userId') or '').strip() or 'guest'
        count = int(request.args.get('count', 5))
        
        # 1. 获取用户历史记录（从record API）
        records = _get_user_records(user_id)
        
        # 2. 分析用户画像
        user_profile = None
        if records and len(records) > 0:
            user_profile = profile_service.analyze_history(records, user_id)
            _user_profiles_cache[user_id] = user_profile
        elif user_id in _user_profiles_cache:
            user_profile = _user_profiles_cache[user_id]
        else:
            user_profile = profile_service._get_default_profile(user_id)
        
        # 3. 合并前端传入的用户健康信息，用于生成个性化推荐原因
        user_info_str = request.args.get('userInfo', '').strip()
        if user_info_str:
            try:
                user_info = json.loads(user_info_str)
                if isinstance(user_info, dict):
                    user_profile['basicInfo'] = {
                        'healthGoal': user_info.get('healthGoal') or [],
                        'diseaseHistory': user_info.get('diseaseHistory') or [],
                        'bmi': user_info.get('bmi'),
                        'age': user_info.get('age'),
                        'weight': user_info.get('weight'),
                        'height': user_info.get('height'),
                    }
            except (json.JSONDecodeError, TypeError):
                pass
        
        # 4. 按时段筛选（mealPeriod: breakfast=早餐, lunch=午餐, dinner=晚餐）
        meal_period = request.args.get('mealPeriod', '').strip().lower() or None
        if meal_period and meal_period not in ('breakfast', 'lunch', 'dinner'):
            meal_period = None
        
        # 5. 获取个性化推荐
        recommendations = recommendation_service.get_recommendations(
            user_id, 
            count, 
            user_profile=user_profile,
            meal_period=meal_period
        )
        
        return jsonify({
            'success': True,
            'data': recommendations,
            'personalized': user_profile.get('statistics', {}).get('preferenceConfidence', 0) >= 30
        })
        
    except Exception as e:
        import traceback
        traceback.print_exc()
        return jsonify({
            'success': False,
            'message': str(e)
        }), 500


def _get_user_records(user_id: str) -> list:
    """
    获取用户历史记录
    
    Args:
        user_id: 用户ID
        
    Returns:
        历史记录列表
    """
    try:
        # 从record API获取历史记录
        from routes.record import _records_storage
        records = _records_storage.get(user_id, [])
        
        # 按时间倒序排列
        records.sort(key=lambda x: x.get('createdAt', ''), reverse=True)
        
        return records
    except Exception as e:
        print(f"获取用户记录失败: {e}")
        return []


@recommendation_bp.route('/personalized-reason', methods=['POST'])
def get_personalized_reason():
    """
    生成个性化推荐理由
    """
    try:
        data = request.json
        meal = data.get('meal')
        user_profile = data.get('userProfile', {})
        
        # 使用AI生成个性化推荐理由
        reason = ai_service.generate_personalized_reason(meal, user_profile)
        
        return jsonify({
            'success': True,
            'reason': reason
        })
        
    except Exception as e:
        return jsonify({
            'success': False,
            'message': str(e)
        }), 500
