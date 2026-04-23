"""
营养数据库服务 - 接入第三方营养数据库API
支持多种营养数据库API，包括USDA、Edamam、Spoonacular等
"""
import os
import requests
from typing import List, Dict, Any, Optional
from dotenv import load_dotenv
import time

load_dotenv()


class NutritionDBService:
    """营养数据库服务类"""
    
    def __init__(self):
        # API配置（从环境变量读取）
        self.usda_api_key = os.getenv('USDA_API_KEY', '')
        self.edamam_app_id = os.getenv('EDAMAM_APP_ID', '')
        self.edamam_app_key = os.getenv('EDAMAM_APP_KEY', '')
        self.spoonacular_api_key = os.getenv('SPOONACULAR_API_KEY', '')
        self.nutritionix_app_id = os.getenv('NUTRITIONIX_APP_ID', '')
        self.nutritionix_api_key = os.getenv('NUTRITIONIX_API_KEY', '')
        
        # API端点
        self.usda_base_url = 'https://api.nal.usda.gov/fdc/v1'
        self.edamam_base_url = 'https://api.edamam.com/api/food-database/v2'
        self.spoonacular_base_url = 'https://api.spoonacular.com'
        self.nutritionix_base_url = 'https://trackapi.nutritionix.com/v2'
        
        # 请求超时时间（秒）
        self.timeout = 10
        
        # 缓存（避免重复请求）
        self._cache = {}
        self._cache_ttl = 3600  # 缓存1小时
    
    def search_foods(self, query: str, limit: int = 10) -> List[Dict]:
        """
        搜索食物/餐食
        
        Args:
            query: 搜索关键词（如"chicken salad"、"轻食沙拉"）
            limit: 返回结果数量限制
            
        Returns:
            食物列表，格式统一为系统内部格式
        """
        # 按优先级尝试不同的API（USDA优先，因为完全免费）
        results = []
        
        # 1. 优先尝试USDA API（完全免费，推荐）
        if self.usda_api_key:
            try:
                results = self._search_usda(query, limit)
                if results:
                    return results
            except Exception as e:
                print(f"[营养数据库] USDA API失败: {e}")
        
        # 2. 尝试Edamam API（如果配置了）
        if self.edamam_app_id and self.edamam_app_key:
            try:
                results = self._search_edamam(query, limit)
                if results:
                    return results
            except Exception as e:
                print(f"[营养数据库] Edamam API失败: {e}")
        
        # 3. 尝试Spoonacular API（如果配置了）
        if self.spoonacular_api_key:
            try:
                results = self._search_spoonacular(query, limit)
                if results:
                    return results
            except Exception as e:
                print(f"[营养数据库] Spoonacular API失败: {e}")
        
        # 4. 尝试Nutritionix API（如果配置了）
        if self.nutritionix_app_id and self.nutritionix_api_key:
            try:
                results = self._search_nutritionix(query, limit)
                if results:
                    return results
            except Exception as e:
                print(f"[营养数据库] Nutritionix API失败: {e}")
        
        return results
    
    def get_food_details(self, food_id: str, source: str = 'edamam') -> Optional[Dict]:
        """
        获取食物详细信息
        
        Args:
            food_id: 食物ID
            source: 数据源（'edamam', 'usda', 'spoonacular', 'nutritionix'）
            
        Returns:
            食物详细信息
        """
        if source == 'edamam' and self.edamam_app_id and self.edamam_app_key:
            return self._get_edamam_details(food_id)
        elif source == 'usda' and self.usda_api_key:
            return self._get_usda_details(food_id)
        elif source == 'spoonacular' and self.spoonacular_api_key:
            return self._get_spoonacular_details(food_id)
        elif source == 'nutritionix' and self.nutritionix_app_id and self.nutritionix_api_key:
            return self._get_nutritionix_details(food_id)
        
        return None
    
    def _search_edamam(self, query: str, limit: int = 10) -> List[Dict]:
        """使用Edamam API搜索食物"""
        cache_key = f"edamam_search_{query}_{limit}"
        if cache_key in self._cache:
            cached_data, cached_time = self._cache[cache_key]
            if time.time() - cached_time < self._cache_ttl:
                return cached_data
        
        url = f"{self.edamam_base_url}/parser"
        params = {
            'app_id': self.edamam_app_id,
            'app_key': self.edamam_app_key,
            'ingr': query,
            'limit': limit
        }
        
        response = requests.get(url, params=params, timeout=self.timeout)
        response.raise_for_status()
        
        data = response.json()
        results = []
        
        for item in data.get('hints', [])[:limit]:
            food = item.get('food', {})
            nutrients = food.get('nutrients', {})
            
            # 转换为系统内部格式
            meal = {
                'mealId': f"edamam_{food.get('foodId', '')}",
                'mealName': food.get('label', query),
                'imageUrl': food.get('image', ''),
                'ingredients': [food.get('label', query)],
                'calories': round(nutrients.get('ENERC_KCAL', 0)),
                'protein': round(nutrients.get('PROCNT', 0)),
                'fat': round(nutrients.get('FAT', 0)),
                'carbs': round(nutrients.get('CHOCDF', 0)),
                'fiber': round(nutrients.get('FIBTG', 0)),
                'tags': [],
                'suitableFor': [],
                'source': 'edamam',
                'externalId': food.get('foodId', '')
            }
            results.append(meal)
        
        # 缓存结果
        self._cache[cache_key] = (results, time.time())
        return results
    
    def _get_edamam_details(self, food_id: str) -> Optional[Dict]:
        """获取Edamam食物详细信息"""
        # Edamam的详细信息需要通过nutrition端点获取
        # 这里简化处理，返回基本信息
        return None
    
    def _search_usda(self, query: str, limit: int = 10) -> List[Dict]:
        """使用USDA FoodData Central API搜索食物"""
        cache_key = f"usda_search_{query}_{limit}"
        if cache_key in self._cache:
            cached_data, cached_time = self._cache[cache_key]
            if time.time() - cached_time < self._cache_ttl:
                return cached_data
        
        url = f"{self.usda_base_url}/foods/search"
        params = {
            'api_key': self.usda_api_key,
            'query': query,
            'pageSize': limit,
            'dataType': 'Foundation,SR Legacy'  # 只搜索基础数据和标准参考数据
        }
        
        response = requests.get(url, params=params, timeout=self.timeout)
        response.raise_for_status()
        
        data = response.json()
        results = []
        
        for item in data.get('foods', [])[:limit]:
            # 提取营养成分
            nutrients = {}
            for nutrient in item.get('foodNutrients', []):
                # USDA API可能返回两种格式：
                # 1. 简化格式：直接包含 nutrientId
                # 2. 完整格式：嵌套在 nutrient 对象中
                nutrient_id = nutrient.get('nutrientId') or nutrient.get('nutrient', {}).get('id')
                # value 字段也可能在不同位置
                amount = nutrient.get('value') or nutrient.get('amount', 0)
                
                # 映射营养成分ID到名称
                if nutrient_id == 1008:  # Energy (kcal)
                    nutrients['calories'] = round(amount)
                elif nutrient_id == 1003:  # Protein
                    nutrients['protein'] = round(amount)
                elif nutrient_id == 1004:  # Total lipid (fat)
                    nutrients['fat'] = round(amount)
                elif nutrient_id == 1005:  # Carbohydrate, by difference
                    nutrients['carbs'] = round(amount)
                elif nutrient_id == 1079:  # Fiber, total dietary
                    nutrients['fiber'] = round(amount)
            
            # 转换为系统内部格式
            meal = {
                'mealId': f"usda_{item.get('fdcId', '')}",
                'mealName': item.get('description', query),
                'imageUrl': '',
                'ingredients': [item.get('description', query)],
                'calories': nutrients.get('calories', 0),
                'protein': nutrients.get('protein', 0),
                'fat': nutrients.get('fat', 0),
                'carbs': nutrients.get('carbs', 0),
                'fiber': nutrients.get('fiber', 0),
                'tags': [],
                'suitableFor': [],
                'source': 'usda',
                'externalId': str(item.get('fdcId', ''))
            }
            results.append(meal)
        
        # 缓存结果
        self._cache[cache_key] = (results, time.time())
        return results
    
    def _get_usda_details(self, fdc_id: str) -> Optional[Dict]:
        """获取USDA食物详细信息"""
        url = f"{self.usda_base_url}/food/{fdc_id}"
        params = {
            'api_key': self.usda_api_key
        }
        
        try:
            response = requests.get(url, params=params, timeout=self.timeout)
            response.raise_for_status()
            return response.json()
        except Exception as e:
            print(f"[营养数据库] 获取USDA详情失败: {e}")
            return None
    
    def _search_spoonacular(self, query: str, limit: int = 10) -> List[Dict]:
        """使用Spoonacular API搜索食物"""
        cache_key = f"spoonacular_search_{query}_{limit}"
        if cache_key in self._cache:
            cached_data, cached_time = self._cache[cache_key]
            if time.time() - cached_time < self._cache_ttl:
                return cached_data
        
        url = f"{self.spoonacular_base_url}/food/search"
        params = {
            'apiKey': self.spoonacular_api_key,
            'query': query,
            'number': limit
        }
        
        response = requests.get(url, params=params, timeout=self.timeout)
        response.raise_for_status()
        
        data = response.json()
        results = []
        
        for item in data.get('searchResults', [])[:limit]:
            for product in item.get('results', [])[:1]:  # 每个分类只取第一个
                # 获取营养成分
                nutrition = product.get('nutrition', {})
                nutrients = nutrition.get('nutrients', [])
                
                # 提取营养成分
                calories = 0
                protein = 0
                fat = 0
                carbs = 0
                fiber = 0
                
                for nutrient in nutrients:
                    name = nutrient.get('name', '').lower()
                    amount = nutrient.get('amount', 0)
                    
                    if 'calories' in name or 'energy' in name:
                        calories = round(amount)
                    elif 'protein' in name:
                        protein = round(amount)
                    elif 'fat' in name:
                        fat = round(amount)
                    elif 'carbohydrate' in name or 'carbs' in name:
                        carbs = round(amount)
                    elif 'fiber' in name:
                        fiber = round(amount)
                
                meal = {
                    'mealId': f"spoonacular_{product.get('id', '')}",
                    'mealName': product.get('name', query),
                    'imageUrl': product.get('image', ''),
                    'ingredients': [product.get('name', query)],
                    'calories': calories,
                    'protein': protein,
                    'fat': fat,
                    'carbs': carbs,
                    'fiber': fiber,
                    'tags': [],
                    'suitableFor': [],
                    'source': 'spoonacular',
                    'externalId': str(product.get('id', ''))
                }
                results.append(meal)
                break  # 每个分类只取一个
        
        # 缓存结果
        self._cache[cache_key] = (results, time.time())
        return results
    
    def _get_spoonacular_details(self, food_id: str) -> Optional[Dict]:
        """获取Spoonacular食物详细信息"""
        url = f"{self.spoonacular_base_url}/food/products/{food_id}"
        params = {
            'apiKey': self.spoonacular_api_key
        }
        
        try:
            response = requests.get(url, params=params, timeout=self.timeout)
            response.raise_for_status()
            return response.json()
        except Exception as e:
            print(f"[营养数据库] 获取Spoonacular详情失败: {e}")
            return None
    
    def _search_nutritionix(self, query: str, limit: int = 10) -> List[Dict]:
        """使用Nutritionix API搜索食物"""
        cache_key = f"nutritionix_search_{query}_{limit}"
        if cache_key in self._cache:
            cached_data, cached_time = self._cache[cache_key]
            if time.time() - cached_time < self._cache_ttl:
                return cached_data
        
        url = f"{self.nutritionix_base_url}/search/instant"
        headers = {
            'x-app-id': self.nutritionix_app_id,
            'x-app-key': self.nutritionix_api_key
        }
        params = {
            'query': query,
            'limit': limit
        }
        
        response = requests.get(url, headers=headers, params=params, timeout=self.timeout)
        response.raise_for_status()
        
        data = response.json()
        results = []
        
        for item in data.get('common', [])[:limit]:
            # 需要再次调用API获取详细信息
            # 这里简化处理，只返回基本信息
            meal = {
                'mealId': f"nutritionix_{item.get('tag_id', '')}",
                'mealName': item.get('food_name', query),
                'imageUrl': item.get('photo', {}).get('thumb', ''),
                'ingredients': [item.get('food_name', query)],
                'calories': 0,  # 需要调用详细信息API
                'protein': 0,
                'fat': 0,
                'carbs': 0,
                'fiber': 0,
                'tags': [],
                'suitableFor': [],
                'source': 'nutritionix',
                'externalId': item.get('tag_id', '')
            }
            results.append(meal)
        
        # 缓存结果
        self._cache[cache_key] = (results, time.time())
        return results
    
    def _get_nutritionix_details(self, food_id: str) -> Optional[Dict]:
        """获取Nutritionix食物详细信息"""
        url = f"{self.nutritionix_base_url}/natural/nutrients"
        headers = {
            'x-app-id': self.nutritionix_app_id,
            'x-app-key': self.nutritionix_api_key,
            'Content-Type': 'application/json'
        }
        
        try:
            # Nutritionix需要发送食物名称而不是ID
            # 这里简化处理
            return None
        except Exception as e:
            print(f"[营养数据库] 获取Nutritionix详情失败: {e}")
            return None
    
    def convert_to_meal_format(self, external_food: Dict, source: str) -> Dict:
        """
        将外部API返回的食物数据转换为系统内部格式
        
        Args:
            external_food: 外部API返回的食物数据
            source: 数据源名称
            
        Returns:
            系统内部格式的餐食数据
        """
        # 这个方法可以根据不同API的返回格式进行统一转换
        # 目前各个_search方法已经做了转换，这个方法可以作为备用
        return external_food


# 创建全局实例
nutrition_db_service = NutritionDBService()
