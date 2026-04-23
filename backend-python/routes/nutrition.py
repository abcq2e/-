"""
营养统计路由 - 处理营养追踪和统计请求
"""
from flask import Blueprint, request, jsonify
from datetime import datetime, timedelta
from routes.record import _records_storage

nutrition_bp = Blueprint('nutrition', __name__)


@nutrition_bp.route('/daily', methods=['GET'])
def get_daily_nutrition():
    """
    获取每日营养统计
    """
    try:
        user_id = request.args.get('userId')
        date = request.args.get('date')
        
        if not user_id:
            return jsonify({
                'success': False,
                'message': '缺少userId参数'
            }), 400
        
        if not date:
            date = datetime.now().strftime('%Y-%m-%d')
        
        # 从记录中计算当日营养
        records = _records_storage.get(user_id, [])
        date_records = [r for r in records if r.get('createdAt', '').startswith(date)]
        
        daily_nutrition = {
            'calories': 0,
            'protein': 0,
            'fat': 0,
            'carbs': 0,
            'fiber': 0
        }
        
        for record in date_records:
            daily_nutrition['calories'] += record.get('calories', 0)
            daily_nutrition['protein'] += record.get('protein', 0)
            daily_nutrition['fat'] += record.get('fat', 0)
            daily_nutrition['carbs'] += record.get('carbs', 0)
            daily_nutrition['fiber'] += record.get('fiber', 0)
        
        return jsonify({
            'success': True,
            'data': daily_nutrition,
            'date': date
        })
        
    except Exception as e:
        return jsonify({
            'success': False,
            'message': str(e)
        }), 500


@nutrition_bp.route('/trend', methods=['GET'])
def get_nutrition_trend():
    """
    获取营养趋势数据（用于图表）
    """
    try:
        user_id = request.args.get('userId')
        start_date = request.args.get('startDate')
        end_date = request.args.get('endDate')
        
        if not user_id:
            return jsonify({
                'success': False,
                'message': '缺少userId参数'
            }), 400
        
        # 默认获取最近7天
        if not start_date or not end_date:
            end_date = datetime.now()
            start_date = end_date - timedelta(days=6)
            end_date = end_date.strftime('%Y-%m-%d')
            start_date = start_date.strftime('%Y-%m-%d')
        
        # 从记录中计算趋势数据
        records = _records_storage.get(user_id, [])
        
        trend_data = {
            'dates': [],
            'calories': [],
            'protein': [],
            'fat': [],
            'carbs': []
        }
        
        # 生成日期范围
        start = datetime.strptime(start_date, '%Y-%m-%d')
        end = datetime.strptime(end_date, '%Y-%m-%d')
        current = start
        
        while current <= end:
            date_str = current.strftime('%Y-%m-%d')
            date_display = current.strftime('%m/%d')
            trend_data['dates'].append(date_display)
            
            # 计算当日营养
            day_records = [r for r in records if r.get('createdAt', '').startswith(date_str)]
            
            calories = sum(r.get('calories', 0) for r in day_records)
            protein = sum(r.get('protein', 0) for r in day_records)
            fat = sum(r.get('fat', 0) for r in day_records)
            carbs = sum(r.get('carbs', 0) for r in day_records)
            
            trend_data['calories'].append(calories)
            trend_data['protein'].append(protein)
            trend_data['fat'].append(fat)
            trend_data['carbs'].append(carbs)
            
            current += timedelta(days=1)
        
        return jsonify({
            'success': True,
            'data': trend_data
        })
        
    except Exception as e:
        return jsonify({
            'success': False,
            'message': str(e)
        }), 500


@nutrition_bp.route('/goal/<user_id>', methods=['GET', 'PUT'])
def nutrition_goal(user_id):
    """
    获取或设置营养目标
    """
    try:
        if request.method == 'GET':
            # 获取营养目标
            # TODO: 从数据库获取
            return jsonify({
                'success': True,
                'data': {
                    'calories': 2000,
                    'protein': 100,
                    'fat': 60,
                    'carbs': 250,
                    'fiber': 25
                }
            })
        
        elif request.method == 'PUT':
            # 设置营养目标
            goal = request.json
            
            # TODO: 保存到数据库
            # 临时存储（实际应该存数据库）
            if not hasattr(nutrition_goal, '_goals_cache'):
                nutrition_goal._goals_cache = {}
            nutrition_goal._goals_cache[user_id] = goal
            
            return jsonify({
                'success': True,
                'data': goal,
                'message': '营养目标已保存'
            })
        
    except Exception as e:
        return jsonify({
            'success': False,
            'message': str(e)
        }), 500
