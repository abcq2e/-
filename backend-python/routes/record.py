"""
饮食记录路由
"""
from flask import Blueprint, request, jsonify

record_bp = Blueprint('record', __name__)

# 临时存储记录（实际应该使用数据库）
_records_storage = {}


@record_bp.route('/', methods=['POST'])
def save_record():
    """保存饮食记录"""
    try:
        data = request.json
        # 未登录或未传 userId 时使用 guest，避免保存记录失败
        user_id = data.get('userId') or 'guest'
        
        import uuid
        from datetime import datetime
        record_id = str(uuid.uuid4())
        record = {
            'recordId': record_id,
            'userId': user_id,
            **data
        }
        record['createdAt'] = data.get('createdAt') or data.get('recordTime') or datetime.utcnow().isoformat() + 'Z'
        
        # 存储记录（临时方案，实际应该存数据库）
        if user_id not in _records_storage:
            _records_storage[user_id] = []
        _records_storage[user_id].append(record)
        
        return jsonify({
            'success': True,
            'data': record,
            'message': '保存成功'
        })
    except Exception as e:
        return jsonify({
            'success': False,
            'message': str(e)
        }), 500


@record_bp.route('/', methods=['GET'])
def get_records():
    """获取饮食记录列表"""
    try:
        user_id = request.args.get('userId')
        
        if not user_id:
            return jsonify({
                'success': True,
                'data': []
            })
        
        # 从临时存储获取记录（实际应该从数据库获取）
        records = _records_storage.get(user_id, [])
        
        # 按时间倒序排列
        records.sort(key=lambda x: x.get('createdAt', ''), reverse=True)
        
        return jsonify({
            'success': True,
            'data': records
        })
    except Exception as e:
        return jsonify({
            'success': False,
            'message': str(e)
        }), 500


@record_bp.route('/<record_id>', methods=['GET'])
def get_record_detail(record_id):
    """根据 recordId 获取单条记录详情"""
    try:
        for user_id, records in _records_storage.items():
            for r in records:
                if str(r.get('recordId')) == str(record_id):
                    return jsonify({
                        'success': True,
                        'data': r
                    })
        return jsonify({
            'success': False,
            'message': '记录不存在'
        }), 404
    except Exception as e:
        return jsonify({
            'success': False,
            'message': str(e)
        }), 500


@record_bp.route('/<record_id>', methods=['DELETE'])
def delete_record(record_id):
    """根据 recordId 删除单条记录"""
    try:
        for user_id, records in _records_storage.items():
            for i, r in enumerate(records):
                if str(r.get('recordId')) == str(record_id):
                    records.pop(i)
                    return jsonify({
                        'success': True,
                        'message': '删除成功'
                    })
        return jsonify({
            'success': False,
            'message': '记录不存在'
        }), 404
    except Exception as e:
        return jsonify({
            'success': False,
            'message': str(e)
        }), 500
