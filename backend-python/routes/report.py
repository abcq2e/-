"""
周报相关路由
"""
from flask import Blueprint, request, jsonify

report_bp = Blueprint('report', __name__)


@report_bp.route('/weekly', methods=['GET'])
def get_weekly_report():
    """获取周报"""
    # TODO: 实现周报生成
    return jsonify({
        'success': True,
        'data': {}
    })


@report_bp.route('/weekly-report', methods=['GET'])
def get_weekly_report_alt():
    """获取周报（兼容前端路径）"""
    # TODO: 实现周报生成
    return jsonify({
        'success': True,
        'data': {}
    })
