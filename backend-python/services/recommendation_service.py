"""
推荐服务 - 实现个性化推荐算法
"""
from typing import List, Dict, Any, Optional
from urllib.parse import quote
from services.user_profile_service import UserProfileService
from services.nutrition_db_service import nutrition_db_service
import os

# 使用 Unsplash 食物图库：每道餐食对应真实食物照片，与前端 mealImages.js 保持一致
def _unsplash_url(photo_id: str, width: int = 800, height: int = 600) -> str:
    return f"https://images.unsplash.com/photo-{photo_id}?w={width}&h={height}&fit=crop&q=85"

_MEAL_PHOTO_IDS = {
    '轻食沙拉': '1512621776951-a57141f2eefd',
    '全麦三明治': '1528735602780-2552fd46c7af',
    '水果燕麦粥': '1570197788417-0e82375c9371',
    '水煮蛋配全麦吐司': '1525351484163-7529414344d8',
    '紫薯粥配小菜': '1556910103-1c02745aae4d',
    '希腊酸奶配坚果': '1488477181946-6428a0291777',
    '糙米饭配清蒸鱼': '1546069901-ba9599a7e63c',
    '蒸蛋配蔬菜': '1505576399279-565b52d4ac71',
    '鸡胸肉配糙米饭': '1604503468506-a8da13d82791',
    '番茄鸡蛋面': '1569718212165-3a8278d5f624',
    '牛肉炒饭': '1603133873882-3ea5a277ade3',
    '日式寿司拼盘': '1579877003445-7bfdc6ec2dc1',
    '意式番茄意面': '1621996346565-0f8adec2a8d9',
    '韩式拌饭': '1599487488170-d81bf6a2041a',
    '清蒸鲈鱼配时蔬': '1544943910-4c1dc44aab44',
    '冬瓜排骨汤': '1547592166-23ac45744acd',
    '蒜蓉西兰花配鸡胸': '1604503468506-a8da13d82791',
    '麻婆豆腐配米饭': '1563245372-f21724e3856d',
    '牛油果沙拉': '1529692237871-6ed5a0d4c1ad',
    '蔬菜汤配全麦面包': '1547592166-23ac45744acd',
    '凉拌黄瓜配豆腐': '1546069901-ba9599a7e63c',
    '水煮鸡胸配蔬菜': '1505576399279-565b52d4ac71',
    '三文鱼配糙米饭': '1546069901-ba9599a7e63c',
    '牛排配烤蔬菜': '1558030006-4507d378fd32',
    '虾仁炒蛋配米饭': '1603133873882-3ea5a277ade3',
    '鸡胸肉沙拉': '1512621776951-a57141f2eefd',
    '素食拼盘': '1512621776951-a57141f2eefd',
    '蔬菜炒面': '1569718212165-3a8278d5f624',
    '墨西哥卷饼': '1621996346565-0f8adec2a8d9',
    '日式照烧鸡配米饭': '1604503468506-a8da13d82791',
    '泰式冬阴功汤': '1547592166-23ac45744acd',
    '地中海式烤鱼': '1544943910-4c1dc44aab44',
    '韩式泡菜汤': '1547592166-23ac45744acd',
    '印度咖喱鸡配米饭': '1565557623262-b137c8f79a6b',
    '越南春卷': '1599487488170-d81bf6a2041a',
}

# 关键词 → 对应餐食名（用于未知餐食的智能匹配，保证每次推荐都有合适的网络图）
# 按优先级从高到低匹配，越靠前越优先
_KEYWORD_TO_MEAL = [
    (['寿司', '刺身', '日料'], '日式寿司拼盘'),
    (['咖喱', '印度'], '印度咖喱鸡配米饭'),
    (['春卷', '越南'], '越南春卷'),
    (['泡菜', '韩式'], '韩式泡菜汤'),
    (['冬阴功', '泰式'], '泰式冬阴功汤'),
    (['卷饼', '墨西哥', '塔可'], '墨西哥卷饼'),
    (['意面', '意式', '意大利面', '番茄意面'], '意式番茄意面'),
    (['拌饭', '石锅'], '韩式拌饭'),
    (['烤鱼', '地中海'], '地中海式烤鱼'),
    (['鲈鱼', '清蒸鱼', '水煮鱼'], '清蒸鲈鱼配时蔬'),
    (['三文鱼'], '三文鱼配糙米饭'),
    (['虾', '虾仁'], '虾仁炒蛋配米饭'),
    (['牛排', '牛肉'], '牛排配烤蔬菜'),
    (['排骨', '冬瓜', '排骨汤'], '冬瓜排骨汤'),
    (['汤', '煲', '炖', '羹'], '冬瓜排骨汤'),
    (['沙拉', '凉拌', '生菜'], '轻食沙拉'),
    (['豆腐'], '麻婆豆腐配米饭'),
    (['面', '面条', '拉面', '刀削面', '乌冬'], '番茄鸡蛋面'),
    (['炒饭', '盖饭', '烩饭'], '牛肉炒饭'),
    (['饭', '米饭', '糙米'], '牛肉炒饭'),
    (['粥', '稀饭', '米粥'], '紫薯粥配小菜'),
    (['鸡胸', '鸡胸肉'], '鸡胸肉配糙米饭'),
    (['鸡', '鸡肉', '照烧'], '日式照烧鸡配米饭'),
    (['蛋', '鸡蛋', '蒸蛋'], '蒸蛋配蔬菜'),
    (['酸奶', '燕麦'], '水果燕麦粥'),
    (['三明治', '汉堡'], '全麦三明治'),
    (['吐司', '面包'], '水煮蛋配全麦吐司'),
    (['鱼'], '糙米饭配清蒸鱼'),
    (['蔬菜', '西兰花', '时蔬'], '蒜蓉西兰花配鸡胸'),
    (['牛油果'], '牛油果沙拉'),
]


def _meal_image_url(meal_name: str, width: int = 800, height: int = 600) -> str:
    """根据餐食名返回 Unsplash 网络图 URL，未知餐食按关键词智能匹配到最合适的食物图"""
    name = (meal_name or "meal").strip()
    # 1. 精确匹配
    photo_id = _MEAL_PHOTO_IDS.get(name)
    if photo_id:
        return _unsplash_url(photo_id, width, height)
    # 2. 关键词匹配（覆盖外部 API、AI 推荐等任意餐食名）
    for keywords, mapped_meal in _KEYWORD_TO_MEAL:
        if any(kw in name for kw in keywords):
            photo_id = _MEAL_PHOTO_IDS.get(mapped_meal, '1512621776951-a57141f2eefd')
            return _unsplash_url(photo_id, width, height)
    # 3. 默认：通用健康餐食图
    return _unsplash_url('1512621776951-a57141f2eefd', width, height)

MEAL_IMAGE_MAP = {name: _meal_image_url(name) for name in _MEAL_PHOTO_IDS}
DEFAULT_MEAL_IMAGE = _meal_image_url("健康餐食")


class RecommendationService:
    """推荐服务类"""
    
    def __init__(self):
        # 先初始化配置（必须在调用_init_meal_database之前）
        # 是否启用外部营养数据库（从环境变量读取）
        self.use_external_db = os.getenv('USE_EXTERNAL_NUTRITION_DB', 'false').lower() == 'true'
        
        # 外部数据库搜索关键词列表（用于补充本地知识库）
        # 扩展关键词列表，增加更多餐食类型
        self.external_search_keywords = [
            # 早餐类
            'oatmeal', 'cereal', 'pancake', 'waffle', 'yogurt', 'toast',
            # 沙拉类
            'chicken salad', 'caesar salad', 'greek salad', 'fruit salad',
            # 三明治/汉堡类
            'sandwich', 'burger', 'wrap', 'sub',
            # 肉类
            'grilled chicken', 'roasted chicken', 'beef steak', 'pork chop', 'turkey',
            # 鱼类
            'steamed fish', 'grilled salmon', 'tuna', 'cod',
            # 汤类
            'vegetable soup', 'chicken soup', 'tomato soup', 'miso soup',
            # 主食类
            'pasta', 'rice', 'noodles', 'quinoa', 'couscous',
            # 蔬菜类
            'stir fry', 'roasted vegetables', 'steamed vegetables', 'mixed vegetables',
            # 其他
            'pizza', 'sushi', 'burrito', 'taco', 'curry', 'stew'
        ]
        
        # 初始化其他服务
        self.profile_service = UserProfileService()
        
        # 最后初始化餐食知识库（此时use_external_db已经设置好了）
        self.meal_database = self._init_meal_database()
    
    def _init_meal_database(self) -> List[Dict]:
        """
        初始化餐食知识库 - 扩展版（30+餐食）
        支持从外部营养数据库API补充数据
        """
        # 1. 加载本地基础餐食知识库
        local_meals = self._load_local_meals()
        
        # 2. 如果启用了外部数据库，尝试补充数据
        if self.use_external_db:
            try:
                external_meals = self._load_external_meals()
                # 合并本地和外部数据（外部数据去重）
                all_meals = local_meals + external_meals
                print(f"[推荐服务] 已加载 {len(local_meals)} 个本地餐食 + {len(external_meals)} 个外部餐食")
                return all_meals
            except Exception as e:
                print(f"[推荐服务] 加载外部营养数据库失败，使用本地数据: {e}")
                return local_meals
        
        return local_meals
    
    def _load_local_meals(self) -> List[Dict]:
        """加载本地餐食知识库，图片由 MEAL_IMAGE_MAP 统一映射保证图文一致"""
        local_meals = [
            # ========== 早餐类 ==========
            {
                'mealId': 1,
                'mealName': '轻食沙拉',
                'imageUrl': '',
                'ingredients': ['生菜', '鸡胸肉', '番茄', '黄瓜', '橄榄油'],
                'calories': 280,
                'protein': 25,
                'fat': 12,
                'carbs': 15,
                'fiber': 5,
                'tags': ['低卡', '高蛋白', '减脂'],
                'suitableFor': ['减脂', '控制体重']
            },
            {
                'mealId': 2,
                'mealName': '全麦三明治',
                'imageUrl': '',
                'ingredients': ['全麦面包', '鸡蛋', '生菜', '番茄'],
                'calories': 320,
                'protein': 18,
                'fat': 10,
                'carbs': 40,
                'fiber': 6,
                'tags': ['营养均衡', '早餐'],
                'suitableFor': ['维持健康', '早餐']
            },
            {
                'mealId': 3,
                'mealName': '水果燕麦粥',
                'imageUrl': '',
                'ingredients': ['燕麦', '蓝莓', '香蕉', '坚果'],
                'calories': 280,
                'protein': 10,
                'fat': 8,
                'carbs': 45,
                'fiber': 8,
                'tags': ['高纤维', '低脂肪', '早餐'],
                'suitableFor': ['维持健康', '早餐']
            },
            {
                'mealId': 6,
                'mealName': '水煮蛋配全麦吐司',
                'imageUrl': '',
                'ingredients': ['鸡蛋', '全麦吐司', '牛油果', '番茄'],
                'calories': 290,
                'protein': 16,
                'fat': 12,
                'carbs': 32,
                'fiber': 5,
                'tags': ['高蛋白', '早餐', '营养均衡'],
                'suitableFor': ['维持健康', '早餐']
            },
            {
                'mealId': 7,
                'mealName': '紫薯粥配小菜',
                'imageUrl': '',
                'ingredients': ['紫薯', '大米', '咸菜', '豆腐'],
                'calories': 220,
                'protein': 8,
                'fat': 2,
                'carbs': 45,
                'fiber': 6,
                'tags': ['低脂肪', '高纤维', '早餐'],
                'suitableFor': ['减脂', '早餐']
            },
            {
                'mealId': 8,
                'mealName': '希腊酸奶配坚果',
                'imageUrl': '',
                'ingredients': ['希腊酸奶', '杏仁', '核桃', '蜂蜜', '蓝莓'],
                'calories': 320,
                'protein': 20,
                'fat': 15,
                'carbs': 25,
                'fiber': 4,
                'tags': ['高蛋白', '早餐', '营养丰富'],
                'suitableFor': ['增肌', '早餐']
            },
            
            # ========== 午餐类 ==========
            {
                'mealId': 4,
                'mealName': '糙米饭配清蒸鱼',
                'imageUrl': '',
                'ingredients': ['糙米', '鱼肉', '青菜', '蘑菇'],
                'calories': 350,
                'protein': 30,
                'fat': 8,
                'carbs': 42,
                'fiber': 6,
                'tags': ['高蛋白', '优质蛋白', '增肌'],
                'suitableFor': ['增肌', '维持健康']
            },
            {
                'mealId': 5,
                'mealName': '蒸蛋配蔬菜',
                'imageUrl': '',
                'ingredients': ['鸡蛋', '西兰花', '胡萝卜', '豆腐'],
                'calories': 250,
                'protein': 20,
                'fat': 8,
                'carbs': 18,
                'fiber': 7,
                'tags': ['高蛋白', '低脂肪', '健身'],
                'suitableFor': ['增肌', '健身']
            },
            {
                'mealId': 9,
                'mealName': '鸡胸肉配糙米饭',
                'imageUrl': '',
                'ingredients': ['鸡胸肉', '糙米', '西兰花', '胡萝卜'],
                'calories': 380,
                'protein': 35,
                'fat': 8,
                'carbs': 45,
                'fiber': 5,
                'tags': ['高蛋白', '增肌', '低脂肪'],
                'suitableFor': ['增肌', '健身']
            },
            {
                'mealId': 10,
                'mealName': '番茄鸡蛋面',
                'imageUrl': '',
                'ingredients': ['面条', '鸡蛋', '番茄', '青菜', '葱花'],
                'calories': 420,
                'protein': 18,
                'fat': 12,
                'carbs': 58,
                'fiber': 4,
                'tags': ['营养均衡', '午餐', '中式'],
                'suitableFor': ['维持健康', '午餐']
            },
            {
                'mealId': 11,
                'mealName': '牛肉炒饭',
                'imageUrl': '',
                'ingredients': ['牛肉', '米饭', '鸡蛋', '青豆', '胡萝卜'],
                'calories': 480,
                'protein': 28,
                'fat': 15,
                'carbs': 55,
                'fiber': 3,
                'tags': ['高蛋白', '午餐', '增肌'],
                'suitableFor': ['增肌', '午餐']
            },
            {
                'mealId': 12,
                'mealName': '日式寿司拼盘',
                'imageUrl': '',
                'ingredients': ['三文鱼', '米饭', '海苔', '黄瓜', '牛油果'],
                'calories': 350,
                'protein': 22,
                'fat': 10,
                'carbs': 42,
                'fiber': 2,
                'tags': ['优质蛋白', '日式', '午餐'],
                'suitableFor': ['维持健康', '午餐']
            },
            {
                'mealId': 13,
                'mealName': '意式番茄意面',
                'imageUrl': '',
                'ingredients': ['意大利面', '番茄', '洋葱', '大蒜', '橄榄油'],
                'calories': 380,
                'protein': 12,
                'fat': 10,
                'carbs': 62,
                'fiber': 5,
                'tags': ['低脂肪', '午餐', '西式'],
                'suitableFor': ['维持健康', '午餐']
            },
            {
                'mealId': 14,
                'mealName': '韩式拌饭',
                'imageUrl': '',
                'ingredients': ['米饭', '牛肉', '豆芽', '胡萝卜', '菠菜', '韩式辣酱'],
                'calories': 450,
                'protein': 20,
                'fat': 12,
                'carbs': 58,
                'fiber': 6,
                'tags': ['营养均衡', '韩式', '午餐'],
                'suitableFor': ['维持健康', '午餐']
            },
            
            # ========== 晚餐类 ==========
            {
                'mealId': 15,
                'mealName': '清蒸鲈鱼配时蔬',
                'imageUrl': '',
                'ingredients': ['鲈鱼', '青菜', '豆腐', '蘑菇', '姜丝'],
                'calories': 320,
                'protein': 32,
                'fat': 10,
                'carbs': 15,
                'fiber': 4,
                'tags': ['高蛋白', '低脂肪', '晚餐'],
                'suitableFor': ['减脂', '晚餐']
            },
            {
                'mealId': 16,
                'mealName': '冬瓜排骨汤',
                'imageUrl': '',
                'ingredients': ['排骨', '冬瓜', '玉米', '胡萝卜', '姜'],
                'calories': 280,
                'protein': 22,
                'fat': 12,
                'carbs': 18,
                'fiber': 3,
                'tags': ['高蛋白', '汤品', '晚餐'],
                'suitableFor': ['维持健康', '晚餐']
            },
            {
                'mealId': 17,
                'mealName': '蒜蓉西兰花配鸡胸',
                'imageUrl': '',
                'ingredients': ['鸡胸肉', '西兰花', '大蒜', '胡萝卜'],
                'calories': 290,
                'protein': 32,
                'fat': 8,
                'carbs': 20,
                'fiber': 6,
                'tags': ['高蛋白', '低卡', '减脂'],
                'suitableFor': ['减脂', '健身']
            },
            {
                'mealId': 18,
                'mealName': '麻婆豆腐配米饭',
                'imageUrl': '',
                'ingredients': ['豆腐', '牛肉末', '豆瓣酱', '米饭', '葱花'],
                'calories': 380,
                'protein': 18,
                'fat': 15,
                'carbs': 42,
                'fiber': 3,
                'tags': ['高蛋白', '中式', '晚餐'],
                'suitableFor': ['维持健康', '晚餐']
            },
            
            # ========== 轻食/减脂类 ==========
            {
                'mealId': 19,
                'mealName': '牛油果沙拉',
                'imageUrl': '',
                'ingredients': ['牛油果', '生菜', '番茄', '黄瓜', '橄榄油'],
                'calories': 240,
                'protein': 6,
                'fat': 18,
                'carbs': 15,
                'fiber': 8,
                'tags': ['低卡', '高纤维', '减脂'],
                'suitableFor': ['减脂', '控制体重']
            },
            {
                'mealId': 20,
                'mealName': '蔬菜汤配全麦面包',
                'imageUrl': '',
                'ingredients': ['番茄', '洋葱', '胡萝卜', '芹菜', '全麦面包'],
                'calories': 220,
                'protein': 8,
                'fat': 5,
                'carbs': 38,
                'fiber': 7,
                'tags': ['低卡', '高纤维', '减脂'],
                'suitableFor': ['减脂', '控制体重']
            },
            {
                'mealId': 21,
                'mealName': '凉拌黄瓜配豆腐',
                'imageUrl': '',
                'ingredients': ['黄瓜', '豆腐', '香菜', '醋', '蒜'],
                'calories': 180,
                'protein': 12,
                'fat': 8,
                'carbs': 15,
                'fiber': 4,
                'tags': ['低卡', '高蛋白', '减脂'],
                'suitableFor': ['减脂', '控制体重']
            },
            {
                'mealId': 22,
                'mealName': '水煮鸡胸配蔬菜',
                'imageUrl': '',
                'ingredients': ['鸡胸肉', '西兰花', '胡萝卜', '豆芽', '青菜'],
                'calories': 260,
                'protein': 38,
                'fat': 6,
                'carbs': 18,
                'fiber': 5,
                'tags': ['高蛋白', '低卡', '减脂'],
                'suitableFor': ['减脂', '健身']
            },
            
            # ========== 高蛋白/增肌类 ==========
            {
                'mealId': 23,
                'mealName': '三文鱼配糙米饭',
                'imageUrl': '',
                'ingredients': ['三文鱼', '糙米', '芦笋', '柠檬'],
                'calories': 420,
                'protein': 35,
                'fat': 18,
                'carbs': 38,
                'fiber': 4,
                'tags': ['高蛋白', '优质蛋白', '增肌'],
                'suitableFor': ['增肌', '健身']
            },
            {
                'mealId': 24,
                'mealName': '牛排配烤蔬菜',
                'imageUrl': '',
                'ingredients': ['牛排', '西兰花', '胡萝卜', '土豆', '橄榄油'],
                'calories': 520,
                'protein': 42,
                'fat': 22,
                'carbs': 32,
                'fiber': 5,
                'tags': ['高蛋白', '增肌', '西式'],
                'suitableFor': ['增肌', '健身']
            },
            {
                'mealId': 25,
                'mealName': '虾仁炒蛋配米饭',
                'imageUrl': '',
                'ingredients': ['虾仁', '鸡蛋', '米饭', '青豆', '葱花'],
                'calories': 380,
                'protein': 28,
                'fat': 12,
                'carbs': 42,
                'fiber': 3,
                'tags': ['高蛋白', '增肌', '午餐'],
                'suitableFor': ['增肌', '午餐']
            },
            {
                'mealId': 26,
                'mealName': '鸡胸肉沙拉',
                'imageUrl': '',
                'ingredients': ['鸡胸肉', '生菜', '番茄', '黄瓜', '橄榄油'],
                'calories': 300,
                'protein': 32,
                'fat': 10,
                'carbs': 18,
                'fiber': 5,
                'tags': ['高蛋白', '低卡', '增肌'],
                'suitableFor': ['增肌', '减脂']
            },
            
            # ========== 素食类 ==========
            {
                'mealId': 27,
                'mealName': '素食拼盘',
                'imageUrl': '',
                'ingredients': ['豆腐', '西兰花', '胡萝卜', '蘑菇', '糙米'],
                'calories': 320,
                'protein': 18,
                'fat': 10,
                'carbs': 42,
                'fiber': 8,
                'tags': ['素食', '高纤维', '营养均衡'],
                'suitableFor': ['维持健康', '素食']
            },
            {
                'mealId': 28,
                'mealName': '蔬菜炒面',
                'imageUrl': '',
                'ingredients': ['面条', '豆芽', '胡萝卜', '青菜', '香菇'],
                'calories': 350,
                'protein': 12,
                'fat': 8,
                'carbs': 58,
                'fiber': 6,
                'tags': ['素食', '低脂肪', '午餐'],
                'suitableFor': ['维持健康', '素食']
            },
            
            # ========== 特色类 ==========
            {
                'mealId': 29,
                'mealName': '墨西哥卷饼',
                'imageUrl': '',
                'ingredients': ['全麦饼', '鸡胸肉', '生菜', '番茄', '牛油果'],
                'calories': 380,
                'protein': 28,
                'fat': 12,
                'carbs': 38,
                'fiber': 6,
                'tags': ['高蛋白', '西式', '午餐'],
                'suitableFor': ['增肌', '午餐']
            },
            {
                'mealId': 30,
                'mealName': '日式照烧鸡配米饭',
                'imageUrl': '',
                'ingredients': ['鸡腿肉', '米饭', '西兰花', '胡萝卜', '照烧酱'],
                'calories': 420,
                'protein': 30,
                'fat': 12,
                'carbs': 48,
                'fiber': 4,
                'tags': ['高蛋白', '日式', '午餐'],
                'suitableFor': ['增肌', '午餐']
            },
            {
                'mealId': 31,
                'mealName': '泰式冬阴功汤',
                'imageUrl': '',
                'ingredients': ['虾', '蘑菇', '柠檬', '香茅', '椰奶'],
                'calories': 280,
                'protein': 22,
                'fat': 10,
                'carbs': 22,
                'fiber': 3,
                'tags': ['高蛋白', '泰式', '汤品'],
                'suitableFor': ['维持健康', '晚餐']
            },
            {
                'mealId': 32,
                'mealName': '地中海式烤鱼',
                'imageUrl': '',
                'ingredients': ['鲈鱼', '橄榄', '番茄', '洋葱', '柠檬'],
                'calories': 320,
                'protein': 30,
                'fat': 14,
                'carbs': 15,
                'fiber': 3,
                'tags': ['高蛋白', '地中海', '晚餐'],
                'suitableFor': ['维持健康', '晚餐']
            },
            {
                'mealId': 33,
                'mealName': '韩式泡菜汤',
                'imageUrl': '',
                'ingredients': ['泡菜', '豆腐', '金针菇', '韩式辣酱', '米饭'],
                'calories': 280,
                'protein': 15,
                'fat': 8,
                'carbs': 38,
                'fiber': 5,
                'tags': ['低卡', '韩式', '汤品'],
                'suitableFor': ['减脂', '晚餐']
            },
            {
                'mealId': 34,
                'mealName': '印度咖喱鸡配米饭',
                'imageUrl': '',
                'ingredients': ['鸡肉', '咖喱', '米饭', '洋葱', '番茄'],
                'calories': 450,
                'protein': 32,
                'fat': 15,
                'carbs': 48,
                'fiber': 4,
                'tags': ['高蛋白', '印度', '午餐'],
                'suitableFor': ['增肌', '午餐']
            },
            {
                'mealId': 35,
                'mealName': '越南春卷',
                'imageUrl': '',
                'ingredients': ['米纸', '虾', '生菜', '胡萝卜', '薄荷'],
                'calories': 220,
                'protein': 18,
                'fat': 5,
                'carbs': 28,
                'fiber': 4,
                'tags': ['低卡', '越南', '轻食'],
                'suitableFor': ['减脂', '控制体重']
            }
        ]
        for m in local_meals:
            m['imageUrl'] = _meal_image_url(m.get('mealName') or '')
        return local_meals
    
    def _filter_meals_by_period(self, meals: List[Dict], meal_period: Optional[str]) -> List[Dict]:
        """按时段筛选餐食：breakfast=早餐, lunch=午餐, dinner=晚餐"""
        if not meal_period:
            return meals
        period_label = {'breakfast': '早餐', 'lunch': '午餐', 'dinner': '晚餐'}.get(meal_period.lower())
        if not period_label:
            return meals
        out = []
        for meal in meals:
            tags = meal.get('tags') or []
            suitable = meal.get('suitableFor') or []
            if period_label in tags or period_label in suitable:
                out.append(meal)
        # 有时段要求时只返回该时段餐食，不退回“全部”（否则会变成早餐在前）
        return out if out else meals

    def _filter_meals_by_disease(self, meals: List[Dict], user_profile: Dict) -> List[Dict]:
        """根据用户疾病史过滤不适宜餐食：糖尿病不推高糖，高血压不推高钠等"""
        basic = user_profile.get('basicInfo') or {}
        disease = basic.get('diseaseHistory') or []
        if isinstance(disease, str):
            disease = [disease] if disease else []
        if not disease:
            return meals
        out = []
        for meal in meals:
            carbs = meal.get('carbs') or 0
            tags = (meal.get('tags') or []) + (meal.get('suitableFor') or [])
            tags_str = ' '.join(str(t) for t in tags)
            skip = False
            if any('糖尿病' in str(d) for d in disease):
                if carbs > 55 or '高糖' in tags_str:
                    skip = True
            if any('高血压' in str(d) for d in disease):
                if '高钠' in tags_str or '高盐' in tags_str:
                    skip = True
            if not skip:
                out.append(meal)
        return out if out else meals

    def get_recommendations(self, user_id: str, count: int = 5, user_profile: Optional[Dict] = None, meal_period: Optional[str] = None) -> List[Dict]:
        """
        获取个性化推荐
        
        Args:
            user_id: 用户ID
            count: 推荐数量
            user_profile: 用户画像（可选，如果提供则直接使用）
            meal_period: 餐段 breakfast/lunch/dinner，按时段筛选早/午/晚餐
            
        Returns:
            推荐餐食列表
        """
        # 按时段筛选候选餐食
        candidates = self._filter_meals_by_period(self.meal_database, meal_period)
        # 根据疾病史过滤：糖尿病不推高糖餐食，高血压不推高钠等
        candidates = self._filter_meals_by_disease(candidates, user_profile or {})
        # 如果没有提供用户画像或置信度低，返回基础推荐，但仍根据 basicInfo 生成个性化推荐原因
        if not user_profile or not user_profile.get('statistics') or user_profile['statistics'].get('preferenceConfidence', 0) < 30:
            recommendations = []
            for meal in candidates[:count]:
                reason = self.generate_personalized_reason(meal, user_profile or {})
                recommendations.append({
                    **meal,
                    'recommendationReason': reason,
                    'matchScore': 50,
                    'personalized': False
                })
            return recommendations
        
        # 应用个性化推荐算法（在时段筛选后的候选上）
        personalized_meals = self.personalize_recommendations(candidates, user_profile, count)
        
        return personalized_meals
    
    def personalize_recommendations(self, meals: List[Dict], user_profile: Dict, count: int = 5) -> List[Dict]:
        """
        个性化推荐算法
        
        Args:
            meals: 所有可用餐食
            user_profile: 用户画像
            count: 推荐数量
            
        Returns:
            个性化推荐餐食列表
        """
        # 1. 计算每个餐食的匹配分数
        meals_with_score = []
        for meal in meals:
            match_score = self.calculate_match_score(meal, user_profile)
            personalized_reason = self.generate_personalized_reason(meal, user_profile)
            
            meals_with_score.append({
                **meal,
                'matchScore': int(match_score * 100),  # 转换为0-100
                'recommendationReason': personalized_reason,
                'personalized': True
            })
        
        # 2. 过滤掉明确不喜欢的餐食（匹配分数为0）
        filtered_meals = [meal for meal in meals_with_score if meal['matchScore'] > 0]
        
        # 如果过滤后为空，使用原列表
        if not filtered_meals:
            filtered_meals = meals_with_score
        
        # 3. 按匹配分数排序
        filtered_meals.sort(key=lambda x: x['matchScore'], reverse=True)
        
        # 4. 优先返回匹配度高的推荐，但确保至少返回3个
        high_score_meals = [meal for meal in filtered_meals if meal['matchScore'] > 50]
        
        if len(high_score_meals) >= 3:
            return high_score_meals[:count]
        else:
            # 确保至少返回3-5个推荐
            return filtered_meals[:max(3, min(count, len(filtered_meals)))]
    
    def generate_personalized_reason(self, meal: Dict, user_profile: Dict) -> str:
        """
        根据用户健康目标、疾病史与餐食营养，生成个性化推荐理由，说明该餐食对用户的具体好处。
        """
        reasons = []
        basic = user_profile.get('basicInfo') or {}
        health_goals = basic.get('healthGoal') or []
        disease_history = basic.get('diseaseHistory') or []
        if isinstance(health_goals, str):
            health_goals = [health_goals] if health_goals else []
        if isinstance(disease_history, str):
            disease_history = [disease_history] if disease_history else []

        name = meal.get('mealName', '此餐食')
        cal = meal.get('calories', 0)
        protein = meal.get('protein', 0)
        fat = meal.get('fat', 0)
        carbs = meal.get('carbs', 0)
        fiber = meal.get('fiber', 0)

        # 1. 按健康目标说明对用户的好处（必须与餐食数据相符，不随便说）
        if '减脂' in health_goals:
            if cal <= 350:
                reasons.append(f'约{cal} kcal 低卡饱腹，有利于您控制热量、支持减脂')
            elif cal <= 450:
                reasons.append(f'约{cal} kcal 热量适中，搭配高蛋白与膳食纤维，有助于您减脂期饱腹不饿')
            elif protein >= 20 and fat <= 15:
                reasons.append(f'高蛋白（约{protein}g）低脂，适合减脂期维持肌肉、控制体脂')
        if '增肌' in health_goals:
            if protein >= 25:
                reasons.append(f'富含优质蛋白（约{protein}g），有助于您增肌与运动后恢复')
            if protein >= 20 and carbs >= 30:
                reasons.append(f'蛋白质与碳水搭配合理，利于增肌与训练后补充')
        if '维持' in health_goals or '调理' in health_goals or (not health_goals and not reasons):
            if 200 <= cal <= 500 and protein >= 10:
                reasons.append(f'营养均衡（约{cal} kcal、蛋白质{protein}g），适合日常维持健康')

        # 2. 按疾病史说明对用户的好处或注意点（仅在与餐食相符时提及）
        if any('糖尿病' in str(d) for d in disease_history):
            if fiber >= 4 or carbs <= 45:
                reasons.append('膳食纤维/碳水含量相对友好，适合控糖饮食')
        if any('高血压' in str(d) for d in disease_history):
            if fat <= 12 and cal <= 400:
                reasons.append('低脂清淡，适合控钠控压的饮食选择')
        if any('高血脂' in str(d) for d in disease_history):
            if fat <= 12:
                reasons.append('脂肪含量较低，利于血脂管理')

        # 3. 无健康目标/疾病时，用食材偏好或营养需求补充
        if not reasons:
            favorites = user_profile.get('ingredientPreferences', {}).get('favorites', {})
            meal_ingredients = meal.get('ingredients', [])
            for ing in meal_ingredients:
                if ing in favorites:
                    reasons.append(f'包含您常吃的{ing}')
                    break
        if not reasons:
            needs = user_profile.get('nutritionNeeds', {})
            avg_cal = needs.get('avgDailyCalories', 0)
            if avg_cal > 0 and abs(cal - avg_cal / 3) < 60:
                reasons.append('符合您日常单餐热量需求')
        if not reasons:
            if cal > 0 or protein > 0:
                reasons.append(f'本餐约{cal} kcal、蛋白质{protein}g、脂肪{fat}g，营养搭配合理，适合作为日常一餐')
            else:
                reasons.append(f'{name}营养均衡，适合您的健康需求')

        return '；'.join(reasons[:3]) + '。'
    
    def calculate_match_score(self, meal: Dict, user_profile: Dict) -> float:
        """
        计算餐食与用户的匹配度（参考前端算法）
        
        Args:
            meal: 餐食信息
            user_profile: 用户画像
            
        Returns:
            匹配度分数 (0-1)
        """
        score = 0.0
        
        # 1. 食材偏好匹配 (40%)
        ingredient_score = self._calculate_ingredient_score(meal, user_profile)
        score += ingredient_score * 0.4
        
        # 2. 营养需求匹配 (30%)
        nutrition_score = self._calculate_nutrition_score(meal, user_profile)
        score += nutrition_score * 0.3
        
        # 3. 反馈历史匹配 (20%)
        feedback_score = self._calculate_feedback_score(meal, user_profile)
        score += feedback_score * 0.2
        
        # 4. 口味偏好匹配 (10%)
        taste_score = self._calculate_taste_score(meal, user_profile)
        score += taste_score * 0.1
        
        return min(1.0, score)
    
    def _calculate_ingredient_score(self, meal: Dict, user_profile: Dict) -> float:
        """计算食材匹配分数"""
        if not meal.get('ingredients') or not isinstance(meal['ingredients'], list):
            return 0.5
        
        score = 0.0
        favorites = user_profile.get('ingredientPreferences', {}).get('favorites', {})
        avoided = user_profile.get('ingredientPreferences', {}).get('avoided', {})
        
        for ingredient in meal['ingredients']:
            if ingredient in favorites:
                ingredient_data = favorites[ingredient]
                score += (ingredient_data.get('score', 10) / 100.0) * 0.3
            if ingredient in avoided:
                score -= 0.2  # 避免的食材扣分
        
        return max(0.0, min(1.0, 0.5 + score))
    
    def _calculate_nutrition_score(self, meal: Dict, user_profile: Dict) -> float:
        """计算营养需求匹配分数"""
        needs = user_profile.get('nutritionNeeds', {})
        score = 1.0
        
        # 卡路里匹配
        target_calories = needs.get('targetCalories', 1500)
        if target_calories > 0:
            meal_calories = meal.get('calories', 0)
            calorie_diff = abs(meal_calories - target_calories / 3)  # 假设每餐占1/3
            score -= min(0.3, calorie_diff / 100.0)
        
        # 蛋白质匹配
        target_protein = needs.get('targetProtein', 100)
        if target_protein > 0:
            meal_protein = meal.get('protein', 0)
            protein_diff = abs(meal_protein - target_protein / 3)
            score -= min(0.2, protein_diff / 20.0)
        
        return max(0.0, min(1.0, score))
    
    def _calculate_feedback_score(self, meal: Dict, user_profile: Dict) -> float:
        """计算反馈历史匹配分数"""
        feedback = user_profile.get('feedbackHistory', {})
        liked_meals = feedback.get('likedMeals', [])
        disliked_meals = feedback.get('dislikedMeals', [])
        
        meal_id = meal.get('mealId')
        if meal_id in liked_meals:
            return 1.0  # 之前喜欢过，高分
        if meal_id in disliked_meals:
            return 0.0  # 之前不喜欢，低分
        
        return 0.5  # 默认中等分数
    
    def _calculate_taste_score(self, meal: Dict, user_profile: Dict) -> float:
        """计算口味偏好匹配分数"""
        taste_prefs = user_profile.get('tastePreferences', {})
        meal_name = meal.get('mealName', '').lower()
        meal_ingredients = ' '.join(meal.get('ingredients', [])).lower()
        all_text = meal_name + ' ' + meal_ingredients
        
        score = 0.5  # 基础分数
        
        # 检查口味关键词
        taste_keywords = {
            'sweet': ['甜', '糖', '蜂蜜', '水果', '甜点'],
            'salty': ['盐', '咸', '酱油'],
            'spicy': ['辣', '辣椒', '胡椒', '麻辣'],
            'sour': ['酸', '醋', '柠檬'],
            'umami': ['鲜', '蘑菇', '海带', '鱼', '肉']
        }
        
        for taste, keywords in taste_keywords.items():
            taste_pref = taste_prefs.get(taste, 0) / 100.0  # 归一化到0-1
            for keyword in keywords:
                if keyword in all_text:
                    # 如果用户喜欢这个口味，加分；不喜欢，减分
                    if taste_pref > 0.5:
                        score += 0.1
                    elif taste_pref < 0.3:
                        score -= 0.1
                    break
        
        return max(0.0, min(1.0, score))
    
    def _load_external_meals(self) -> List[Dict]:
        """
        从外部营养数据库API加载餐食数据
        
        Returns:
            外部餐食列表
        """
        external_meals = []
        seen_names = set()  # 用于去重
        
        # 遍历搜索关键词，从外部API获取数据
        for keyword in self.external_search_keywords:
            try:
                # 增加每个关键词的返回数量，从3个增加到5个
                results = nutrition_db_service.search_foods(keyword, limit=5)
                
                for meal in results:
                    # 去重：如果名称已存在，跳过
                    meal_name = meal.get('mealName', '').lower()
                    if meal_name in seen_names:
                        continue
                    seen_names.add(meal_name)
                    
                    # 确保数据完整性
                    if meal.get('calories', 0) > 0:  # 只添加有营养数据的餐食
                        meal.setdefault('tags', [])
                        meal.setdefault('suitableFor', [])
                        if not meal.get('imageUrl'):
                            meal['imageUrl'] = _meal_image_url(meal.get('mealName') or '')
                        external_meals.append(meal)
                
                # 避免请求过快
                import time
                time.sleep(0.5)
                
            except Exception as e:
                print(f"[推荐服务] 从外部API获取 '{keyword}' 失败: {e}")
                continue
        
        return external_meals
    
    def search_external_meals(self, query: str, limit: int = 10) -> List[Dict]:
        """
        实时搜索外部营养数据库（用于动态推荐）
        
        Args:
            query: 搜索关键词
            limit: 返回数量限制
            
        Returns:
            餐食列表
        """
        if not self.use_external_db:
            return []
        
        try:
            results = nutrition_db_service.search_foods(query, limit=limit)
            return results
        except Exception as e:
            print(f"[推荐服务] 实时搜索外部数据库失败: {e}")
            return []
