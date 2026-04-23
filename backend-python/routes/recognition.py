"""
图片识别路由 - 处理餐食图片识别请求
"""
from flask import Blueprint, request, jsonify
from werkzeug.exceptions import BadRequest
import os
import tempfile
import time
import json
import threading
from werkzeug.utils import secure_filename
from services.ai_service import ai_service

recognition_bp = Blueprint('recognition', __name__)

ALLOWED_EXTENSIONS = {'png', 'jpg', 'jpeg', 'gif', 'webp'}
ALLOWED_CONTENT_TYPES = {'image/png', 'image/jpeg', 'image/jpg', 'image/gif', 'image/webp'}
MAX_FILE_SIZE = 10 * 1024 * 1024  # 10MB


def allowed_file(filename):
    if not filename or not isinstance(filename, str):
        return False
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS


def _accept_upload_file(file):
    """兼容小程序 multipart 上传：允许无扩展名或空 filename，按 content_type 放行"""
    if not file:
        return False
    fn = (getattr(file, 'filename', None) or '').strip()
    ct = (getattr(file, 'content_type', None) or '').lower()
    if fn and allowed_file(fn):
        return True
    if ct in ALLOWED_CONTENT_TYPES or ct.startswith('image/'):
        return True
    if not fn:
        return True
    return False


def _fail_400(message):
    """统一返回 400 JSON，避免抛出异常"""
    return jsonify({'success': False, 'message': message}), 400


@recognition_bp.route('/ai-analyze', methods=['POST'])
def ai_analyze():
    """
    AI图片识别接口
    仅接收 multipart/form-data，且必须包含名为 image 的文件字段（小程序请使用 wx.uploadFile，name: 'image'）
    """
    try:
        file = request.files.get('image') if request.files else None
        if not file:
            return _fail_400('请上传图片：使用 multipart/form-data，文件字段名为 image（小程序请用 wx.uploadFile，name: "image"）')
        if getattr(file, 'filename', None) == '' and not getattr(file, 'content_type', None):
            return _fail_400('未选择文件或文件为空，请先拍照或从相册选择图片后重试')

        if not _accept_upload_file(file):
            return jsonify({'success': False, 'message': '不支持的文件格式，请上传图片（png/jpg/jpeg/gif/webp）'}), 400

        fn = (getattr(file, 'filename', None) or '').strip()
        if fn and allowed_file(fn):
            safe_name = secure_filename(fn)
        else:
            ext = 'jpg'
            ct = (getattr(file, 'content_type', None) or '').lower()
            if 'png' in ct:
                ext = 'png'
            elif 'gif' in ct:
                ext = 'gif'
            elif 'webp' in ct:
                ext = 'webp'
            safe_name = f"upload_{int(time.time() * 1000)}.{ext}"
        temp_dir = tempfile.gettempdir()
        temp_path = os.path.join(temp_dir, safe_name)
        file.save(temp_path)

        # 获取用户信息（用于个性化建议）
        user_info = None
        if request.form.get('userId'):
            try:
                health_goal_str = request.form.get('healthGoal', '')
                disease_history_str = request.form.get('diseaseHistory', '')
                user_profile_str = request.form.get('userProfile', '')
                
                user_info = {
                    'bmi': float(request.form.get('bmi', 0)),
                    'healthGoal': json.loads(health_goal_str) if health_goal_str else [],
                    'diseaseHistory': json.loads(disease_history_str) if disease_history_str else [],
                    'userProfile': json.loads(user_profile_str) if user_profile_str else {}
                }
            except Exception as e:
                print(f"解析用户信息失败: {e}")
                user_info = {
                    'bmi': float(request.form.get('bmi', 0)),
                    'healthGoal': [],
                    'diseaseHistory': [],
                    'userProfile': {}
                }
        
        # 调用AI服务分析图片（带超时处理）
        try:
            # 记录开始时间
            import time
            start_time = time.time()
            print(f"[识别] 开始AI识别，图片路径: {temp_path}")
            
            analysis_result = None
            error_occurred = False
            error_message = None
            
            def analyze_with_timeout():
                nonlocal analysis_result, error_occurred, error_message
                try:
                    print(f"[识别] 线程中开始调用AI服务...")
                    analysis_result = ai_service.analyze_meal_image(temp_path, user_info)
                    print(f"[识别] AI服务调用成功")
                except Exception as e:
                    error_occurred = True
                    error_message = str(e)
                    print(f"[识别] AI服务调用失败: {str(e)}")
                    import traceback
                    traceback.print_exc()
            
            # 在单独线程中执行，带超时
            thread = threading.Thread(target=analyze_with_timeout)
            thread.daemon = True
            thread.start()
            
            # 增加到 45 秒超时（AI识别可能需要更长时间，特别是图片较大时）
            timeout_seconds = 45
            print(f"[识别] 等待AI识别结果，超时时间: {timeout_seconds}秒")
            thread.join(timeout=timeout_seconds)
            
            elapsed_time = time.time() - start_time
            print(f"[识别] AI识别耗时: {elapsed_time:.2f}秒")
            
            if thread.is_alive():
                # 超时了
                print(f"[识别] ❌ AI识别超时（超过{timeout_seconds}秒）")
                return jsonify({
                    'success': False,
                    'message': f'识别超时（超过{timeout_seconds}秒），请重试或使用快速识别'
                }), 408  # 408 Request Timeout
            
            if error_occurred:
                raise Exception(error_message)
            
            if not analysis_result:
                raise Exception('AI识别返回结果为空')
            
        except Exception as ai_error:
            print(f"AI识别失败: {str(ai_error)}")
            # 降级方案：返回基础识别结果
            return jsonify({
                'success': True,
                'data': {
                    'recognitionId': int(time.time() * 1000),
                    'foodName': '餐食（AI识别失败，使用快速识别）',
                    'imageUrl': '',
                    'ingredients': ['请手动补充食材'],
                    'calories': 300,
                    'protein': 20,
                    'fat': 10,
                    'carbs': 35,
                    'fiber': 3,
                    'confidence': 0.3,
                    'healthAdvice': 'AI识别失败，已使用快速识别。建议手动补充详细营养成分信息。',
                    'healthScore': 3.0
                },
                'fallback': True,
                'message': 'AI识别失败，已使用降级方案'
            })
        
        # 清理临时文件
        try:
            os.remove(temp_path)
        except:
            pass
        
        # 后处理：优化健康建议（如果AI生成的不够个性化，进一步优化）
        health_advice = analysis_result.get('healthAdvice', '暂无建议')
        
        # 确保healthAdvice是字符串格式（如果是数组，转换为字符串）
        if isinstance(health_advice, list):
            health_advice = '\n'.join(health_advice) if health_advice else '暂无建议'
        elif not isinstance(health_advice, str):
            health_advice = str(health_advice) if health_advice else '暂无建议'
        
        if user_info and user_info.get('userProfile'):
            # 基于用户画像进一步优化建议
            enhanced_advice = ai_service._enhance_health_advice(
                health_advice,
                analysis_result,
                user_info.get('userProfile', {})
            )
            if enhanced_advice:
                health_advice = enhanced_advice
        
        # 构建返回结果
        result_data = {
            'recognitionId': int(time.time() * 1000),
            'foodName': analysis_result.get('foodName', '未知餐食'),
            'imageUrl': '',
            'ingredients': analysis_result.get('ingredients', []),
            'calories': analysis_result.get('nutrition', {}).get('calories', 0),
            'protein': analysis_result.get('nutrition', {}).get('protein', 0),
            'fat': analysis_result.get('nutrition', {}).get('fat', 0),
            'carbs': analysis_result.get('nutrition', {}).get('carbs', 0),
            'fiber': analysis_result.get('nutrition', {}).get('fiber', 0),
            'confidence': analysis_result.get('confidence', 0.5),
            'healthAdvice': health_advice,
            'healthScore': analysis_result.get('healthScore', 3.0)
        }
        
        print(f"[识别] ✅ 识别成功，返回数据:")
        print(f"   foodName: {result_data['foodName']}")
        print(f"   ingredients: {result_data['ingredients']}")
        print(f"   calories: {result_data['calories']}")
        print(f"   healthAdvice类型: {type(health_advice)}, 长度: {len(health_advice) if isinstance(health_advice, str) else 'N/A'}")
        
        result = {
            'success': True,
            'data': result_data
        }
        
        return jsonify(result)
        
    except BadRequest as e:
        print(f"[识别] 请求格式错误(BadRequest): {e}")
        return jsonify({
            'success': False,
            'message': '请求格式错误，请确认使用 multipart/form-data 上传图片（字段名 image），不要传 Base64 或错误格式'
        }), 400
    except Exception as e:
        print(f"识别错误: {str(e)}")
        import traceback
        traceback.print_exc()
        error_msg = str(e)
        err_name = type(e).__name__
        if 'ClientDisconnected' in err_name or '400' in error_msg and 'Bad Request' in error_msg:
            return jsonify({'success': False, 'message': '上传中断或超时，请检查网络后重试'}), 400
        if 'timeout' in error_msg.lower() or '超时' in error_msg:
            error_msg = '识别超时，请重试'
        elif 'api' in error_msg.lower() or 'key' in error_msg.lower():
            error_msg = 'AI服务配置错误，请检查API密钥'
        elif 'network' in error_msg.lower() or '连接' in error_msg:
            error_msg = '网络连接失败，请检查网络'
        return jsonify({'success': False, 'message': f'识别失败: {error_msg}'}), 500


@recognition_bp.route('/generate-advice', methods=['POST'])
def generate_advice():
    """
    生成个性化健康建议
    """
    try:
        data = request.json
        meal_data = data.get('mealData', {})
        user_profile = data.get('userProfile', {})
        
        # 使用AI生成建议
        advice = ai_service.generate_personalized_reason(meal_data, user_profile)
        
        return jsonify({
            'success': True,
            'advice': advice
        })
        
    except Exception as e:
        return jsonify({
            'success': False,
            'message': str(e)
        }), 500
