"""
大模型API服务 - 使用通义千问（Qwen-VL）
"""
import dashscope
from dashscope import Generation
from dashscope import MultiModalConversation  # 用于图像识别
import os
import json
import base64
from typing import Dict, Any, Optional
from dotenv import load_dotenv

# 加载环境变量
load_dotenv()

# 设置API Key
dashscope.api_key = os.getenv('DASHSCOPE_API_KEY', '')

if not dashscope.api_key:
    print("警告: 未设置DASHSCOPE_API_KEY环境变量，AI功能将无法使用")

# 配置API端点（如果需要）
# 默认使用北京区域，如果需要其他区域，可以配置base_http_api_url
base_url = os.getenv('DASHSCOPE_BASE_URL', '')
if base_url:
    # 如果.env中配置了BASE_URL，使用它
    # 注意：dashscope库使用base_http_api_url来配置端点
    # 如果配置的是完整URL，需要提取base部分
    if 'compatible-mode' in base_url:
        # 兼容模式：https://dashscope.aliyuncs.com/compatible-mode/v1
        # 转换为标准格式：https://dashscope.aliyuncs.com/api/v1
        dashscope.base_http_api_url = 'https://dashscope.aliyuncs.com/api/v1'
        print(f"[配置] 使用兼容模式API端点")
    elif base_url.startswith('https://'):
        # 直接使用配置的URL
        dashscope.base_http_api_url = base_url
        print(f"[配置] 使用自定义API端点: {base_url}")
    else:
        print(f"[警告] BASE_URL配置格式不正确，使用默认端点")
else:
    # 默认使用北京区域端点（不需要配置）
    print(f"[配置] 使用默认API端点（北京区域）")


class AIService:
    """AI服务类，封装通义千问API调用"""
    
    @staticmethod
    def analyze_meal_image(image_path: str, user_info: Optional[Dict] = None) -> Dict[str, Any]:
        """
        使用通义千问分析餐食图片
        
        Args:
            image_path: 图片文件路径或URL
            user_info: 用户基本信息（用于个性化建议）
            
        Returns:
            识别结果和健康建议
        """
        path_to_use = image_path
        temp_resized_path = None
        try:
            # 缩图以加快上传与AI推理（长边≤640、质量72，显著缩短识别时间）
            try:
                from PIL import Image
                with Image.open(image_path) as img:
                    if img.mode == 'RGBA':
                        background = Image.new('RGB', img.size, (255, 255, 255))
                        background.paste(img, mask=img.split()[3])
                        img = background
                    elif img.mode != 'RGB':
                        img = img.convert('RGB')
                    w, h = img.size
                    max_side = 640
                    if max(w, h) > max_side:
                        ratio = max_side / max(w, h)
                        nw, nh = int(w * ratio), int(h * ratio)
                        img = img.resize((nw, nh), Image.Resampling.LANCZOS)
                    import tempfile
                    fd, temp_resized_path = tempfile.mkstemp(suffix='.jpg')
                    os.close(fd)
                    img.save(temp_resized_path, 'JPEG', quality=72, optimize=True)
                    path_to_use = temp_resized_path
                    print(f"[识别] 已缩图至长边≤{max_side}px，用于加快识别")
            except Exception as e:
                print(f"[识别] 缩图跳过，使用原图: {e}")
                if temp_resized_path and os.path.exists(temp_resized_path):
                    try:
                        os.remove(temp_resized_path)
                    except Exception:
                        pass
                    temp_resized_path = None

            # 读取图片文件并转换为base64
            with open(path_to_use, 'rb') as f:
                image_data = f.read()
                image_base64 = base64.b64encode(image_data).decode('utf-8')
            
            # 检查图片大小（base64编码后）
            image_size_mb = len(image_base64) / (1024 * 1024)
            print(f"[调试] 图片base64大小: {image_size_mb:.2f} MB")
            
            # 如果图片太大，可能需要压缩或使用URL方式
            if image_size_mb > 10:
                print(f"[警告] 图片较大，可能影响API调用")
            
            # 构建Prompt（强调仅根据本图，减少图文不一致）
            prompt = AIService._build_analysis_prompt(user_info)
            # 在发给模型时再次强调任务绑定到「这张图片」
            prompt_for_api = "【任务】请仅根据下面这张餐食图片中的实际内容进行分析。\n\n" + prompt
            
            # 使用Generation API配合图片（通义千问支持多模态）
            # qwen-vl-plus 的正确格式：content应该是数组，包含image和text对象
            # 注意：图片格式应该是 "data:image/{format};base64,{base64_string}"
            # 根据实际使用的文件确定图片格式（缩图后为 jpeg）
            file_ext = os.path.splitext(path_to_use)[1].lower()
            image_format = 'jpeg'
            if file_ext in ['.png']:
                image_format = 'png'
            elif file_ext in ['.gif']:
                image_format = 'gif'
            elif file_ext in ['.webp']:
                image_format = 'webp'
            
            # 通义千问qwen-vl-plus的正确格式
            # 根据官方文档，图片格式应该是 "data:image/{format};base64,{base64_string}"
            # 注意：图片大小不能超过10MB（base64编码后）
            
            if image_size_mb > 10:
                raise Exception(f"图片太大({image_size_mb:.2f}MB)，超过10MB限制，请压缩图片后重试")
            
            # 标准messages格式（通义千问qwen-vl-plus要求）
            # 根据DashScope文档，qwen-vl-plus支持base64格式，但需要正确的格式
            # 格式1: data:image/{format};base64,{base64_string} (标准格式)
            # 格式2: 直接使用base64字符串（某些版本支持）
            # 尝试使用标准格式
            image_data_url = f"data:image/{image_format};base64,{image_base64}"
            
            # 验证base64格式是否正确
            if not image_base64 or len(image_base64) == 0:
                raise Exception("图片base64编码失败")
            
            # 根据DashScope文档，qwen-vl-plus应该使用MultiModalConversation
            # messages格式：content中使用type字段区分image和text
            messages = [
                {
                    "role": "user",
                    "content": [
                        {
                            "type": "image",
                            "image": image_data_url  # 图片URL或base64格式
                        },
                        {
                            "type": "text",
                            "text": prompt_for_api  # 强调仅根据本图分析
                        }
                    ]
                }
            ]
            
            # 调试：检查image字段格式
            print(f"[调试] image_data_url前50字符: {image_data_url[:50]}...")
            print(f"[调试] image_data_url总长度: {len(image_data_url)}")
            
            # 调用通义千问多模态API（使用qwen-vl-plus模型）
            # 根据DashScope文档，应该使用MultiModalConversation而不是Generation
            print(f"[调试] 调用多模态API，模型: qwen-vl-plus, 图片格式: {image_format}")
            print(f"[调试] 图片大小: {image_size_mb:.2f} MB")
            print(f"[调试] messages格式: {type(messages)}")
            print(f"[调试] content[0]类型: {messages[0]['content'][0].get('type')}")
            
            try:
                # 使用MultiModalConversation API（DashScope推荐的图像识别API）
                import time
                
                # 重试配置（减少重试与延迟以加快首轮失败时的反馈）
                max_retries = 2
                retry_delay = 0.5
                retry_count = 0
                response = None
                last_error = None
                
                print(f"[AI服务] 开始调用DashScope API...")
                print(f"[AI服务] 使用MultiModalConversation API")
                print(f"[AI服务] 模型: qwen-vl-plus")
                print(f"[AI服务] API Key前10字符: {dashscope.api_key[:10]}...")
                print(f"[AI服务] 重试配置: 最多{max_retries}次，初始延迟{retry_delay}秒")
                
                # 带重试的API调用
                while retry_count <= max_retries:
                    try:
                        api_start_time = time.time()
                        
                        if retry_count > 0:
                            # 指数退避：每次重试延迟时间翻倍
                            delay = retry_delay * (2 ** (retry_count - 1))
                            print(f"[AI服务] 第{retry_count}次重试，等待{delay}秒...")
                            time.sleep(delay)
                        
                        # max_tokens 限制输出长度以加快响应
                        response = MultiModalConversation.call(
                            api_key=dashscope.api_key,
                            model='qwen-vl-plus',
                            messages=messages,
                            max_tokens=512
                        )
                        
                        api_elapsed = time.time() - api_start_time
                        print(f"[AI服务] API调用耗时: {api_elapsed:.2f}秒")
                        print(f"[AI服务] API响应状态码: {response.status_code}")
                        
                        # 如果成功（200），跳出重试循环
                        if response.status_code == 200:
                            if retry_count > 0:
                                print(f"[AI服务] ✅ 第{retry_count}次重试成功！")
                            break
                        else:
                            # 非200状态码，记录错误并重试
                            error_msg = response.message if hasattr(response, 'message') else '未知错误'
                            error_code = response.code if hasattr(response, 'code') else '未知'
                            print(f"[AI服务] ⚠️  API调用返回非200状态码: {response.status_code}")
                            print(f"[AI服务] 错误代码: {error_code}, 错误信息: {error_msg}")
                            
                            # 某些错误不应该重试（如参数错误）
                            if hasattr(response, 'code'):
                                if response.code in ['InvalidParameter', 'InvalidApiKey', 'InvalidModel']:
                                    print(f"[AI服务] ❌ 参数错误，不重试")
                                    break
                            
                            last_error = f"状态码: {response.status_code}, 错误: {error_msg}"
                            
                    except Exception as api_exception:
                        # 捕获API调用异常（如网络错误、超时等）
                        error_msg = str(api_exception)
                        print(f"[AI服务] ⚠️  API调用异常: {error_msg}")
                        last_error = f"异常: {error_msg}"
                    
                    retry_count += 1
                    
                    if retry_count <= max_retries:
                        print(f"[AI服务] 准备重试 ({retry_count}/{max_retries})...")
                    else:
                        print(f"[AI服务] ❌ 已达到最大重试次数 ({max_retries})，放弃重试")
                
                # 检查最终结果
                if not response or response.status_code != 200:
                    if last_error:
                        raise Exception(f"API调用失败（已重试{retry_count-1}次）: {last_error}")
                    else:
                        raise Exception(f"API调用失败（已重试{retry_count-1}次）: 未知错误")
                
                if response.status_code != 200:
                    print(f"[调试] API错误信息: {response.message if hasattr(response, 'message') else '未知错误'}")
                    if hasattr(response, 'code'):
                        print(f"[调试] 错误代码: {response.code}")
                    if hasattr(response, 'request_id'):
                        print(f"[调试] 请求ID: {response.request_id}")
                    
                    # 如果MultiModalConversation失败，尝试使用Generation作为备选
                    if hasattr(response, 'code') and response.code == 'InvalidParameter':
                        error_msg = response.message if hasattr(response, 'message') else ''
                        print(f"[警告] MultiModalConversation调用失败: {error_msg}")
                        
                        # 尝试使用Generation API（某些情况下可能支持）
                        print(f"[尝试] 使用Generation API作为备选...")
                        try:
                            # 尝试使用Generation API，但需要调整messages格式
                            gen_messages = [
                                {
                                    "role": "user",
                                    "content": [
                                        {
                                            "image": image_data_url
                                        },
                                        {
                                            "text": prompt_for_api
                                        }
                                    ]
                                }
                            ]
                            response = Generation.call(
                                api_key=dashscope.api_key,
                                model='qwen-vl-plus',
                                messages=gen_messages,
                                result_format="message"
                            )
                            print(f"[尝试] Generation响应状态码: {response.status_code}")
                            if response.status_code == 200:
                                print(f"[成功] 使用Generation调用成功")
                            else:
                                raise Exception(f"Generation也失败: {response.message}")
                        except Exception as gen_error:
                            print(f"[失败] Generation调用失败: {str(gen_error)}")
                            # 继续使用降级方案
                            raise Exception("图片格式错误，无法识别")
                        
                        # 降级方案：使用文本模型，只发送prompt（不包含图片）
                        # 注意：降级方案无法真正识别图片，只能基于文本描述进行分析
                        print(f"[降级] 使用文本模型qwen-plus作为降级方案")
                        fallback_prompt = """你是一位专业的营养师。由于图片识别暂时不可用，请根据常见食物知识，以JSON格式返回一个示例餐食分析。

请严格按照以下JSON格式返回，不要包含任何其他文字：

{
  "foodName": "轻食沙拉",
  "ingredients": ["生菜", "鸡胸肉", "番茄", "黄瓜"],
  "nutrition": {
    "calories": 350,
    "protein": 25,
    "fat": 10,
    "carbs": 30,
    "fiber": 5
  },
  "healthAdvice": [
    "富含蛋白质，适合健身人群",
    "低卡路里，适合减脂",
    "营养均衡，建议搭配主食"
  ],
  "healthScore": 4.5
}

请确保返回的是有效的JSON格式，不要包含markdown代码块标记。"""
                        response = Generation.call(
                            api_key=dashscope.api_key,
                            model='qwen-plus',
                            messages=[{"role": "user", "content": fallback_prompt}],
                            result_format="message"
                        )
                        print(f"[降级] 降级方案API响应状态码: {response.status_code}")
                        if response.status_code != 200:
                            raise Exception(f"降级方案也失败: {response.message if hasattr(response, 'message') else '未知错误'}")
                    else:
                        raise Exception(f"API调用失败: {response.message if hasattr(response, 'message') else '未知错误'}")
                    
            except Exception as api_error:
                print(f"[调试] API调用异常: {str(api_error)}")
                print(f"[调试] 异常类型: {type(api_error)}")
                import traceback
                print(f"[调试] 异常堆栈:\n{traceback.format_exc()}")
                raise
            
            if response.status_code == 200:
                # 1. 首选：从 response.output.choices[0].message.content 直接解析（大模型标准结构）
                parsed = AIService._parse_ai_response_from_api_response(response)
                if parsed is not None and parsed.get('foodName') and parsed.get('foodName') != '未知餐食':
                    print(f"[AI服务] ✅ 已从 choices[0].message.content 解析出: foodName={parsed.get('foodName')}, calories={parsed.get('nutrition', {}).get('calories', 0)}")
                    return parsed
                if parsed is not None:
                    print(f"[AI服务] 从 API 响应解析结果 foodName 为空或未知，使用该结果")
                    return parsed

                # 2. 兜底：按原逻辑从 output 中提取文本再解析
                print(f"[调试] 响应output类型: {type(response.output)}")
                result_text = None
                if hasattr(response.output, 'choices') and response.output.choices and len(response.output.choices) > 0:
                    choice = response.output.choices[0]
                    message = getattr(choice, 'message', choice)
                    content = getattr(message, 'content', None) or getattr(message, 'text', None)
                    if isinstance(content, list):
                        for item in content:
                            if isinstance(item, dict) and item.get('type') == 'text':
                                result_text = item.get('text', '')
                                break
                            elif isinstance(item, str):
                                result_text = item
                                break
                    elif isinstance(content, str):
                        result_text = content
                    elif hasattr(message, 'text'):
                        result_text = message.text
                if not result_text and hasattr(response.output, 'text') and response.output.text:
                    result_text = response.output.text
                if result_text:
                    print(f"[AI服务] 兜底：从 output 提取文本，长度: {len(result_text)}")
                    return AIService._parse_ai_response(result_text)
                # 最后兜底：整段 output 转字符串再解析（可能得到外层结构，_parse_ai_response 会尝试提取内层）
                print(f"[警告] 无法从响应中提取文本，尝试直接解析 response.output")
                result_text = str(response.output)
                return AIService._parse_ai_response(result_text)
            else:
                raise Exception(f"API调用失败: {response.message}")
        except Exception as e:
            print(f"AI分析错误: {str(e)}")
            raise
        finally:
            if temp_resized_path and os.path.exists(temp_resized_path):
                try:
                    os.remove(temp_resized_path)
                except Exception:
                    pass
    
    @staticmethod
    def _build_analysis_prompt(user_info: Optional[Dict] = None) -> str:
        """构建分析Prompt（强调仅根据本图内容，避免与图片不符的通用结果）"""
        base_prompt = """请根据【上面这张餐食图片】中实际出现的食物进行分析，不要猜测、不要使用示例或常见餐食名称。
必须做到：foodName、ingredients、nutrition 只描述图片里能看到的食物和合理估算，若看不清或无法辨认具体食物，foodName 填「无法识别」。
只返回一个JSON，不要```或说明。字段：foodName(字符串)、ingredients(字符串数组)、nutrition(calories,protein,fat,carbs,fiber 整数)、healthAdvice(字符串数组3-5条，紧扣本餐数据、简短可落地)、healthScore(1-5浮点数)。直接输出纯JSON。"""
        
        if user_info:
            user_context = "\n用户信息："
            if user_info.get('bmi') and user_info.get('bmi') > 0:
                user_context += f" BMI {user_info['bmi']:.1f}"
            if user_info.get('healthGoal') and len(user_info['healthGoal']) > 0:
                user_context += f" 目标:{','.join(user_info['healthGoal'])}"
            if user_info.get('diseaseHistory') and len(user_info['diseaseHistory']) > 0:
                user_context += f" 疾病史:{','.join(user_info['diseaseHistory'])}"
            user_context += "。healthAdvice 请结合上述信息做简短个性化（减重/控糖/疾病注意各一句即可）。"
            base_prompt += user_context
        
        return base_prompt
    
    @staticmethod
    def _enhance_health_advice(original_advice: str, meal_data: Dict, user_profile: Dict) -> Optional[str]:
        """
        基于用户画像增强健康建议
        
        Args:
            original_advice: AI生成的原始建议
            meal_data: 餐食数据
            user_profile: 用户画像
            
        Returns:
            增强后的建议文本
        """
        try:
            # 如果原始建议已经是数组，转换为文本
            if isinstance(original_advice, list):
                original_advice = ' '.join(original_advice)
            
            # 分析用户画像
            health_goals = user_profile.get('healthGoals', [])
            nutrition_needs = user_profile.get('nutritionNeeds', {})
            ingredient_prefs = user_profile.get('ingredientPreferences', {})
            favorites = ingredient_prefs.get('favorites', {})
            
            # 餐食营养成分
            meal_nutrition = meal_data.get('nutrition', {})
            meal_calories = meal_nutrition.get('calories', 0)
            meal_protein = meal_nutrition.get('protein', 0)
            meal_fat = meal_nutrition.get('fat', 0)
            meal_carbs = meal_nutrition.get('carbs', 0)
            
            # 生成个性化建议
            personalized_tips = []
            
            # 1. 基于健康目标
            if '减脂' in health_goals:
                if meal_calories > 400:
                    personalized_tips.append(f"此餐食卡路里较高（{meal_calories}kcal），建议减少分量或搭配低卡配菜。")
                elif meal_calories < 250:
                    personalized_tips.append(f"此餐食卡路里较低（{meal_calories}kcal），非常适合您的减脂目标，可适量搭配主食。")
            
            if '增肌' in health_goals:
                if meal_protein < 20:
                    personalized_tips.append(f"蛋白质含量较低（{meal_protein}g），建议增加优质蛋白来源，如鸡胸肉、鱼肉或豆类。")
                elif meal_protein >= 25:
                    personalized_tips.append(f"蛋白质含量充足（{meal_protein}g），非常适合您的增肌目标。")
            
            # 2. 基于营养需求对比
            avg_calories = nutrition_needs.get('avgDailyCalories', 0)
            if avg_calories > 0:
                calorie_ratio = meal_calories / (avg_calories / 3) if avg_calories > 0 else 1
                if calorie_ratio > 1.3:
                    personalized_tips.append("此餐食卡路里超出您日常单餐平均摄入，建议减少分量。")
                elif calorie_ratio < 0.7:
                    personalized_tips.append("此餐食卡路里低于您日常单餐平均摄入，建议搭配适量主食补充能量。")
            
            # 3. 基于食材偏好
            meal_ingredients = meal_data.get('ingredients', [])
            matched_ingredients = [ing for ing in meal_ingredients if ing in favorites]
            if matched_ingredients:
                personalized_tips.append(f"包含您常吃的{matched_ingredients[0]}，符合您的饮食习惯。")
            
            # 4. 营养均衡建议
            if meal_protein > 0 and meal_carbs > 0:
                protein_ratio = meal_protein / (meal_protein + meal_carbs) if (meal_protein + meal_carbs) > 0 else 0
                if protein_ratio < 0.2:
                    personalized_tips.append("碳水化合物比例较高，建议增加蛋白质和蔬菜以平衡营养。")
                elif protein_ratio > 0.4:
                    personalized_tips.append("蛋白质比例较高，适合健身人群，建议搭配适量主食。")
            
            # 合并建议
            if personalized_tips:
                enhanced_advice = original_advice
                if enhanced_advice and enhanced_advice != '暂无建议':
                    enhanced_advice += " " + " ".join(personalized_tips)
                else:
                    enhanced_advice = " ".join(personalized_tips)
                return enhanced_advice
            
            return original_advice
            
        except Exception as e:
            print(f"增强健康建议失败: {e}")
            return original_advice

    @staticmethod
    def _parse_ai_response_from_api_response(response) -> Optional[Dict[str, Any]]:
        """
        从大模型 API 响应对象中正确提取 choices[0].message.content，解析为餐食结构化数据。
        这是首选路径，避免误解析外层 text/choices 结构。
        """
        try:
            output = getattr(response, 'output', None) if not isinstance(response, dict) else response.get('output')
            if output is None:
                print("[解析] output 为空")
                return None
            # 兼容 output 为 dict（如 JSON 反序列化）或对象
            choices = output.get('choices') if isinstance(output, dict) else getattr(output, 'choices', None)
            if not choices or not len(choices):
                print("[解析] choices 为空或长度为0")
                return None
            choice = choices[0]
            message = choice.get('message', choice) if isinstance(choice, dict) else getattr(choice, 'message', choice)
            content = (message.get('content') or message.get('text')) if isinstance(message, dict) else (getattr(message, 'content', None) or getattr(message, 'text', None))
            if content is None:
                print("[解析] message.content 与 message.text 均为空")
                return None
            # content 可能是列表（多模态： [{type:'text', text:'...'}] 或 [{text:'...'}]）或字符串
            # 必须深入到 choices[0].message.content 取到内层 JSON 文本，不依赖 type 字段
            text = None
            if isinstance(content, list):
                for part in content:
                    if part is None:
                        continue
                    # 兼容 dict 与对象两种形态；只要有 text 就用，不要求 type=='text'
                    part_text = part.get('text', None) if isinstance(part, dict) else getattr(part, 'text', None)
                    if part_text and isinstance(part_text, str) and part_text.strip():
                        text = part_text
                        print(f"[解析] 已从 content 列表项提取文本，长度: {len(text)}")
                        break
                    if isinstance(part, str) and part.strip():
                        text = part
                        print(f"[解析] 已从 content 列表项(字符串)提取文本，长度: {len(text)}")
                        break
            elif isinstance(content, str) and content.strip():
                text = content
                print(f"[解析] content 为字符串，长度: {len(text)}")
            if not text or not isinstance(text, str):
                print("[解析] 未能从 content 中提取到文本; content 类型:", type(content))
                if isinstance(content, list) and content:
                    print("[解析] content[0] 类型:", type(content[0]), "content[0] 键/属性:", dir(content[0]) if not isinstance(content[0], str) else "(str)")
                return None
            # 清理格式标记并提取 JSON
            cleaned = text.strip()
            for mark in ('```json', '```'):
                if cleaned.startswith(mark):
                    cleaned = cleaned[len(mark):].strip()
                if cleaned.endswith('```'):
                    cleaned = cleaned[:-3].strip()
            start = cleaned.find('{')
            end = cleaned.rfind('}') + 1
            if start >= 0 and end > start:
                cleaned = cleaned[start:end]
            obj = json.loads(cleaned)
            if not obj:
                return None
            # 归一化为统一结构
            nutrition = obj.get('nutrition') or obj.get('nutrition_facts') or {}
            if not isinstance(nutrition, dict):
                nutrition = {}
            health_advice = obj.get('healthAdvice') or obj.get('health_advice') or ['暂无建议']
            if isinstance(health_advice, str):
                health_advice = [health_advice] if health_advice else ['暂无建议']
            return {
                'foodName': obj.get('foodName') or obj.get('food_name') or '未知餐食',
                'ingredients': obj.get('ingredients') or obj.get('ingredient_list') or [],
                'nutrition': {
                    'calories': int(nutrition.get('calories', nutrition.get('energy', 0)) or 0),
                    'protein': int(nutrition.get('protein', 0) or 0),
                    'fat': int(nutrition.get('fat', 0) or 0),
                    'carbs': int(nutrition.get('carbs', nutrition.get('carbohydrates', 0)) or 0),
                    'fiber': int(nutrition.get('fiber', nutrition.get('fibre', 0)) or 0),
                },
                'healthAdvice': health_advice,
                'healthScore': float(obj.get('healthScore', obj.get('health_score', 3.0)) or 3.0),
                'confidence': 0.9,
            }
        except Exception as e:
            print(f"[解析] 从 API 响应直接解析出错: {e}")
            import traceback
            traceback.print_exc()
            return None

    @staticmethod
    def _parse_ai_response(response_text: str) -> Dict[str, Any]:
        """解析AI返回的JSON文本"""
        # 保存最原始的文本用于调试（在任何处理之前）
        original_text = response_text
        
        try:
            print(f"[JSON解析] 原始响应长度: {len(response_text)}")
            print(f"[JSON解析] 原始响应前200字符: {response_text[:200]}...")
            
            # 步骤1: 清理多余的标记（按照用户建议）
            # 先去除首尾空白
            response_text = response_text.strip()
            
            # 去除开头的 ```json 标记
            if response_text.startswith('```json'):
                response_text = response_text[7:].strip()
                print(f"[JSON解析] 已去除开头的 ```json 标记")
            
            # 去除开头的 ``` 标记（如果没有json）
            elif response_text.startswith('```'):
                response_text = response_text[3:].strip()
                print(f"[JSON解析] 已去除开头的 ``` 标记")
            
            # 去除结尾的 ``` 标记
            if response_text.endswith('```'):
                response_text = response_text[:-3].strip()
                print(f"[JSON解析] 已去除结尾的 ``` 标记")
            
            # 再次清理首尾空白
            response_text = response_text.strip()
            print(f"[JSON解析] 清理标记后的文本长度: {len(response_text)}")
            print(f"[JSON解析] 清理标记后的文本前100字符: {response_text[:100]}...")
            
            # 步骤2: 提取JSON对象（去除前后可能的说明文字）
            json_start = response_text.find('{')
            json_end = response_text.rfind('}') + 1
            
            if json_start >= 0 and json_end > json_start:
                response_text = response_text[json_start:json_end]
                print(f"[JSON解析] 提取JSON对象，长度: {len(response_text)}")
            
            # 最终清理
            response_text = response_text.strip()
            
            # 尝试解析JSON（按照用户建议，清理标记后应该能直接解析）
            print(f"[JSON解析] 最终解析的文本前100字符: {response_text[:100]}...")
            print(f"[JSON解析] 最终解析的文本后100字符: ...{response_text[-100:]}")
            
            # 直接解析（清理标记后应该能成功）
            try:
                result = json.loads(response_text)
                print(f"[JSON解析] ✅ JSON解析成功！")
                print(f"[JSON解析] 解析出的顶层键: {list(result.keys())}")
                # 若解析出的是 API 外层（如 text/choices/output），则从中取出真正的内容再解析
                if 'foodName' not in result and 'food_name' not in result:
                    inner_text = None
                    # 1) 顶层直接有 text（如 DashScope 部分接口）
                    if not inner_text and 'text' in result and result['text']:
                        t = result['text']
                        if isinstance(t, str):
                            inner_text = t
                        elif isinstance(t, list):
                            for part in t:
                                pt = part.get('text', None) if isinstance(part, dict) else (part if isinstance(part, str) else None)
                                if pt and isinstance(pt, str) and pt.strip():
                                    inner_text = pt
                                    break
                                elif isinstance(part, str) and part.strip():
                                    inner_text = part
                                    break
                    # 2) output.text 或 output.choices[0].message.content
                    if not inner_text and 'output' in result and isinstance(result['output'], dict):
                        inner_text = result['output'].get('text') or (result['output'].get('choices') and len(result['output']['choices']) > 0 and result['output']['choices'][0].get('message', {}).get('content'))
                        if isinstance(inner_text, list):
                            for part in inner_text:
                                pt = part.get('text', None) if isinstance(part, dict) else (part if isinstance(part, str) else None)
                                if pt and isinstance(pt, str) and pt.strip():
                                    inner_text = pt
                                    break
                                elif isinstance(part, str) and part.strip():
                                    inner_text = part
                                    break
                            else:
                                inner_text = None
                    # 3) choices[0].message.content 或 choices[0].content（深入取内层 JSON）
                    if not inner_text and 'choices' in result and isinstance(result['choices'], list) and len(result['choices']) > 0:
                        choice0 = result['choices'][0]
                        msg = choice0.get('message', choice0)
                        content = msg.get('content', msg.get('text', ''))
                        if isinstance(content, list):
                            for part in content:
                                pt = part.get('text', None) if isinstance(part, dict) else (part if isinstance(part, str) else None)
                                if pt and isinstance(pt, str) and pt.strip():
                                    inner_text = pt
                                    break
                                elif isinstance(part, str) and part.strip():
                                    inner_text = part
                                    break
                        elif isinstance(content, str) and content.strip():
                            inner_text = content
                    if inner_text and isinstance(inner_text, str) and ('foodName' in inner_text or 'food_name' in inner_text):
                        print(f"[JSON解析] 检测到API外层，从 text/choices 提取内层文本，长度: {len(inner_text)}")
                        return AIService._parse_ai_response(inner_text)
                # 兼容 snake_case
                food_name_val = result.get('foodName') or result.get('food_name') or '未知餐食'
                print(f"[JSON解析] foodName: {food_name_val}")
            except json.JSONDecodeError as e:
                # 如果还是失败，保存完整信息用于调试
                print(f"[JSON解析] ❌ JSON解析失败: {str(e)} (位置: line {e.lineno}, col {e.colno})")
                print(f"[JSON解析] {'='*60}")
                print(f"[JSON解析] 原始响应文本（完整）:")
                print(original_text)
                print(f"[JSON解析] {'='*60}")
                print(f"[JSON解析] 清理后的文本（完整）:")
                print(response_text)
                print(f"[JSON解析] {'='*60}")
                print(f"[JSON解析] 清理后的文本（十六进制，前100字符）:")
                print(' '.join(f'{ord(c):02x}' for c in response_text[:100]))
                print(f"[JSON解析] {'='*60}")
                raise Exception(f"JSON解析失败: {str(e)} (位置: line {e.lineno}, col {e.colno})")
            
            if not result:
                raise Exception("JSON解析失败，result为None")
            
            nutrition_obj = result.get('nutrition') or result.get('nutrition_facts') or {}
            if not isinstance(nutrition_obj, dict):
                nutrition_obj = {}
            health_advice = result.get('healthAdvice') or result.get('health_advice') or ['暂无建议']
            if isinstance(health_advice, str):
                health_advice = [health_advice] if health_advice else ['暂无建议']
            return {
                'foodName': food_name_val,
                'ingredients': result.get('ingredients', []) or result.get('ingredient_list', []),
                'nutrition': {
                    'calories': int(nutrition_obj.get('calories', nutrition_obj.get('energy', 0)) or 0),
                    'protein': int(nutrition_obj.get('protein', 0) or 0),
                    'fat': int(nutrition_obj.get('fat', 0) or 0),
                    'carbs': int(nutrition_obj.get('carbs', nutrition_obj.get('carbohydrates', 0)) or 0),
                    'fiber': int(nutrition_obj.get('fiber', nutrition_obj.get('fibre', 0)) or 0)
                },
                'healthAdvice': health_advice,
                'healthScore': float(result.get('healthScore', result.get('health_score', 3.0)) or 3.0),
                'confidence': 0.9
            }
        except json.JSONDecodeError as e:
            print(f"JSON解析错误: {str(e)}")
            # 如果解析失败，返回默认值
            return {
                'foodName': '识别失败',
                'ingredients': [],
                'nutrition': {
                    'calories': 0,
                    'protein': 0,
                    'fat': 0,
                    'carbs': 0,
                    'fiber': 0
                },
                'healthAdvice': ['图片识别失败，请重新拍照'],
                'healthScore': 0.0,
                'confidence': 0.0
            }
    
    @staticmethod
    def generate_personalized_reason(meal: Dict, user_profile: Dict) -> str:
        """
        生成个性化推荐理由
        
        Args:
            meal: 餐食信息
            user_profile: 用户画像
            
        Returns:
            个性化推荐理由文本
        """
        # 使用通义千问生成推荐理由
        prompt = f"""你是一位专业的营养师。请根据以下信息，生成一条50-100字的个性化餐食推荐理由。

餐食信息：
- 名称：{meal.get('mealName', '')}
- 营养成分：卡路里{meal.get('calories', 0)}kcal，蛋白质{meal.get('protein', 0)}g，脂肪{meal.get('fat', 0)}g
- 主要成分：{', '.join(meal.get('ingredients', []))}

用户画像：
- BMI：{user_profile.get('basicInfo', {}).get('bmi', 0):.1f}
- 健康目标：{', '.join(user_profile.get('basicInfo', {}).get('healthGoal', []))}
- 平均每日卡路里：{user_profile.get('eatingProfile', {}).get('avgCalories', 0)}kcal
- 平均每日蛋白质：{user_profile.get('eatingProfile', {}).get('avgProtein', 0)}g

请用自然、专业的语言说明为什么推荐这个餐食给用户，突出对用户健康目标的帮助。"""
        
        try:
            from dashscope import Generation
            
            response = Generation.call(
                model='qwen-plus',
                prompt=prompt,
                max_tokens=200
            )
            
            if response.status_code == 200:
                # 支持两种响应格式
                reason = None
                if hasattr(response.output, 'text') and response.output.text:
                    reason = response.output.text.strip()
                elif hasattr(response.output, 'choices') and response.output.choices and len(response.output.choices) > 0:
                    if hasattr(response.output.choices[0], 'message') and hasattr(response.output.choices[0].message, 'content'):
                        reason = response.output.choices[0].message.content.strip()
                
                if reason:
                    # 移除可能的引号
                    reason = reason.strip('"').strip("'")
                    return reason
                else:
                    # 降级方案
                    return AIService._generate_fallback_reason(meal, user_profile)
            else:
                # 降级方案：使用基础推荐理由
                return AIService._generate_fallback_reason(meal, user_profile)
                
        except Exception as e:
            print(f"生成推荐理由失败: {str(e)}")
            return AIService._generate_fallback_reason(meal, user_profile)
    
    @staticmethod
    def _generate_fallback_reason(meal: Dict, user_profile: Dict) -> str:
        """生成基础推荐理由（降级方案）"""
        goals = user_profile.get('basicInfo', {}).get('healthGoal', [])
        meal_name = meal.get('mealName', '此餐食')
        
        if '减脂' in goals:
            return f"{meal_name}低卡路里高蛋白，非常适合您的减脂目标。营养均衡，有助于健康减重。"
        elif '增肌' in goals:
            return f"{meal_name}富含优质蛋白质，适合您的增肌目标。搭配合理的碳水化合物，有助于肌肉恢复和生长。"
        else:
            return f"{meal_name}营养均衡，富含维生素和矿物质，有助于维持健康。"


# 创建全局实例
ai_service = AIService()
