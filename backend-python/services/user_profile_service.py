"""
用户画像分析服务 - 分析历史记录，提取用户偏好
"""
from typing import List, Dict, Any, Optional
from datetime import datetime


class UserProfileService:
    """用户画像分析服务"""
    
    def __init__(self):
        pass
    
    def analyze_history(self, records: List[Dict], user_id: str) -> Dict:
        """
        分析历史记录，提取用户偏好
        
        Args:
            records: 历史记录列表
            user_id: 用户ID
            
        Returns:
            用户画像数据
        """
        if not records or len(records) == 0:
            return self._get_default_profile(user_id)
        
        profile = {
            'userId': user_id,
            'lastUpdated': datetime.now().isoformat(),
            'ingredientPreferences': {
                'favorites': {},
                'avoided': {},
                'neutral': {}
            },
            'tastePreferences': {
                'sweet': 0,
                'salty': 0,
                'spicy': 0,
                'sour': 0,
                'bitter': 0,
                'umami': 0
            },
            'mealTypePreferences': {
                'breakfast': {'count': 0, 'score': 0},
                'lunch': {'count': 0, 'score': 0},
                'dinner': {'count': 0, 'score': 0},
                'snack': {'count': 0, 'score': 0}
            },
            'nutritionNeeds': {
                'targetCalories': 1500,
                'targetProtein': 100,
                'targetFat': 50,
                'targetCarbs': 200,
                'avgDailyCalories': 0,
                'avgDailyProtein': 0,
                'avgDailyFat': 0,
                'avgDailyCarbs': 0
            },
            'statistics': {
                'totalRecords': len(records),
                'preferenceConfidence': 0,
                'lastRecordDate': None
            }
        }
        
        # 分析食材偏好
        ingredient_stats = {}
        meal_type_stats = {}
        nutrition_stats = {
            'totalCalories': 0,
            'totalProtein': 0,
            'totalFat': 0,
            'totalCarbs': 0,
            'count': 0
        }
        
        for record in records:
            # 统计食材
            if record.get('ingredients') and isinstance(record['ingredients'], list):
                for ingredient in record['ingredients']:
                    if ingredient not in ingredient_stats:
                        ingredient_stats[ingredient] = {'count': 0}
                    ingredient_stats[ingredient]['count'] += 1
            
            # 统计餐食类型
            meal_type = record.get('mealType', '').lower()
            if meal_type:
                if meal_type not in meal_type_stats:
                    meal_type_stats[meal_type] = {'count': 0}
                meal_type_stats[meal_type]['count'] += 1
            
            # 统计营养数据
            if record.get('calories'):
                nutrition_stats['totalCalories'] += record['calories']
            if record.get('protein'):
                nutrition_stats['totalProtein'] += record['protein']
            if record.get('fat'):
                nutrition_stats['totalFat'] += record['fat']
            if record.get('carbs'):
                nutrition_stats['totalCarbs'] += record['carbs']
            nutrition_stats['count'] += 1
        
        # 计算食材偏好分数
        total_records = len(records)
        for ingredient, stats in ingredient_stats.items():
            frequency = stats['count'] / total_records
            if frequency >= 0.3:  # 出现频率>=30%认为是喜欢的
                profile['ingredientPreferences']['favorites'][ingredient] = {
                    'count': stats['count'],
                    'frequency': frequency,
                    'score': min(100, frequency * 100)
                }
            elif frequency >= 0.1:  # 10%-30%认为是中性的
                profile['ingredientPreferences']['neutral'][ingredient] = {
                    'count': stats['count'],
                    'frequency': frequency,
                    'score': 50
                }
        
        # 计算餐食类型偏好
        for meal_type, stats in meal_type_stats.items():
            if meal_type in profile['mealTypePreferences']:
                profile['mealTypePreferences'][meal_type] = {
                    'count': stats['count'],
                    'score': min(100, (stats['count'] / total_records) * 100)
                }
        
        # 计算平均营养需求
        if nutrition_stats['count'] > 0:
            profile['nutritionNeeds']['avgDailyCalories'] = nutrition_stats['totalCalories'] / nutrition_stats['count']
            profile['nutritionNeeds']['avgDailyProtein'] = nutrition_stats['totalProtein'] / nutrition_stats['count']
            profile['nutritionNeeds']['avgDailyFat'] = nutrition_stats['totalFat'] / nutrition_stats['count']
            profile['nutritionNeeds']['avgDailyCarbs'] = nutrition_stats['totalCarbs'] / nutrition_stats['count']
        
        # 分析口味偏好（基于食材关键词）
        self._analyze_taste_preferences(records, profile)
        
        # 计算偏好置信度
        favorite_count = len(profile['ingredientPreferences']['favorites'])
        profile['statistics']['preferenceConfidence'] = min(100, (favorite_count * 10 + total_records * 2))
        
        # 更新最后记录日期
        if records:
            last_record = max(records, key=lambda r: r.get('createdAt', ''))
            profile['statistics']['lastRecordDate'] = last_record.get('createdAt')
        
        return profile
    
    def _analyze_taste_preferences(self, records: List[Dict], profile: Dict):
        """分析口味偏好"""
        taste_keywords = {
            'sweet': ['甜', '糖', '蜂蜜', '水果', '甜点', '蛋糕', '巧克力'],
            'salty': ['盐', '咸', '酱油', '腌制'],
            'spicy': ['辣', '辣椒', '胡椒', '麻辣', '香辣'],
            'sour': ['酸', '醋', '柠檬', '酸菜'],
            'umami': ['鲜', '蘑菇', '海带', '鱼', '肉', '汤']
        }
        
        taste_scores = {taste: 0 for taste in taste_keywords.keys()}
        total_records = len(records)
        
        for record in records:
            food_name = record.get('foodName', '').lower()
            ingredients = record.get('ingredients', [])
            all_text = food_name + ' ' + ' '.join(ingredients).lower()
            
            for taste, keywords in taste_keywords.items():
                for keyword in keywords:
                    if keyword in all_text:
                        taste_scores[taste] += 1
                        break
        
        # 归一化到0-100
        for taste, score in taste_scores.items():
            profile['tastePreferences'][taste] = min(100, (score / total_records) * 100) if total_records > 0 else 0
    
    def _get_default_profile(self, user_id: str) -> Dict:
        """获取默认用户画像（新用户）"""
        return {
            'userId': user_id,
            'lastUpdated': datetime.now().isoformat(),
            'ingredientPreferences': {
                'favorites': {},
                'avoided': {},
                'neutral': {}
            },
            'tastePreferences': {
                'sweet': 0,
                'salty': 0,
                'spicy': 0,
                'sour': 0,
                'bitter': 0,
                'umami': 0
            },
            'mealTypePreferences': {
                'breakfast': {'count': 0, 'score': 0},
                'lunch': {'count': 0, 'score': 0},
                'dinner': {'count': 0, 'score': 0},
                'snack': {'count': 0, 'score': 0}
            },
            'nutritionNeeds': {
                'targetCalories': 1500,
                'targetProtein': 100,
                'targetFat': 50,
                'targetCarbs': 200,
                'avgDailyCalories': 0,
                'avgDailyProtein': 0,
                'avgDailyFat': 0,
                'avgDailyCarbs': 0
            },
            'statistics': {
                'totalRecords': 0,
                'preferenceConfidence': 0,
                'lastRecordDate': None
            }
        }
