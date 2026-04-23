# 小程序后端API接口文档

## 基础信息

- **Base URL**: `http://localhost:5000/api` (开发环境)
- **认证方式**: Bearer Token (通过 `Authorization` header 传递)
- **请求格式**: JSON
- **响应格式**: 
```json
{
  "success": true/false,
  "data": {},
  "message": "错误信息（可选）"
}
```

## 接口列表

### 1. 用户相关接口

#### 1.1 用户注册
- **URL**: `POST /api/user/register`
- **请求体**:
```json
{
  "nickname": "用户昵称",
  "gender": "男/女",
  "age": 25,
  "height": 170,
  "weight": 65,
  "healthGoal": ["减脂", "增肌"],
  "diseaseHistory": "疾病史",
  "dietaryPreference": ["素食", "低盐"]
}
```

#### 1.2 获取用户信息
- **URL**: `GET /api/user/info`
- **响应**: 返回用户完整信息

#### 1.3 更新用户信息
- **URL**: `PUT /api/user/info`
- **请求体**: 同注册接口

#### 1.4 上传头像
- **URL**: `POST /api/user/avatar`
- **请求类型**: `multipart/form-data`
- **参数**: `avatar` (文件)

### 2. 识别相关接口

#### 2.1 AI分析餐食（已实现）
- **URL**: `POST /api/recognition/ai-analyze`
- **请求类型**: `multipart/form-data`
- **参数**: 
  - `image` (文件)
  - `userId` (表单字段)
  - `bmi` (表单字段)
  - `healthGoal` (JSON字符串)
  - `diseaseHistory` (JSON字符串)
- **响应**:
```json
{
  "success": true,
  "data": {
    "foodName": "餐食名称",
    "ingredients": ["食材1", "食材2"],
    "calories": 280,
    "protein": 25,
    "fat": 12,
    "carbs": 15,
    "fiber": 5,
    "confidence": 0.95,
    "healthAdvice": "健康建议"
  }
}
```

#### 2.2 生成健康建议
- **URL**: `POST /api/recognition/generate-advice`
- **请求体**:
```json
{
  "mealData": {},
  "userProfile": {}
}
```

#### 2.3 获取识别结果
- **URL**: `GET /api/recognition/{recognitionId}`

### 3. 记录相关接口

#### 3.1 保存饮食记录
- **URL**: `POST /api/records`
- **请求体**:
```json
{
  "userId": "用户ID",
  "mealType": "早餐/午餐/晚餐/加餐",
  "imageUrl": "图片URL",
  "foodName": "餐食名称",
  "ingredients": ["食材1", "食材2"],
  "calories": 280,
  "protein": 25,
  "fat": 12,
  "carbs": 15,
  "fiber": 5,
  "healthAdvice": "健康建议",
  "recordTime": "2024-01-01T12:00:00Z"
}
```

#### 3.2 获取历史记录列表
- **URL**: `GET /api/records`
- **查询参数**: 
  - `userId` (可选)
  - `page` (可选，页码)
  - `pageSize` (可选，每页数量)
  - `startDate` (可选，开始日期)
  - `endDate` (可选，结束日期)

#### 3.3 获取记录详情
- **URL**: `GET /api/records/{recordId}`

#### 3.4 删除记录
- **URL**: `DELETE /api/records/{recordId}`

### 4. 推荐相关接口

#### 4.1 获取个性化推荐
- **URL**: `GET /api/recommendations`
- **查询参数**:
  - `userId` (必需)
- **响应**:
```json
{
  "success": true,
  "data": [
    {
      "mealId": 1,
      "mealName": "轻食沙拉",
      "imageUrl": "图片URL",
      "ingredients": ["食材1", "食材2"],
      "calories": 280,
      "protein": 25,
      "fat": 12,
      "carbs": 15,
      "fiber": 5,
      "recommendationReason": "推荐理由"
    }
  ]
}
```

#### 4.2 获取餐食详情
- **URL**: `GET /api/recommendations/{mealId}`

#### 4.3 生成个性化推荐理由
- **URL**: `POST /api/recommendations/personalized-reason`
- **请求体**:
```json
{
  "mealId": 1,
  "userProfile": {}
}
```

### 5. 周报相关接口

#### 5.1 获取本周周报
- **URL**: `GET /api/weekly-report`
- **查询参数**:
  - `userId` (必需)
- **响应**:
```json
{
  "success": true,
  "data": {
    "weekStartDate": "2024-01-01",
    "totalCalories": 8400,
    "avgDailyCalories": 1200,
    "nutritionScore": 85,
    "weightChange": -0.5,
    "summary": {
      "highlights": ["亮点1", "亮点2"],
      "concerns": ["关注点1", "关注点2"]
    },
    "nextWeekGoals": {
      "calorieTarget": 1150,
      "nutritionBalance": "提高纤维素摄入"
    },
    "recommendations": ["建议1", "建议2"]
  }
}
```

#### 5.2 获取历史周报
- **URL**: `GET /api/weekly-report/history`
- **查询参数**:
  - `userId` (必需)
  - `page` (可选)
  - `pageSize` (可选)

### 6. 用户画像相关接口

#### 6.1 获取用户画像
- **URL**: `GET /api/user/profile/{userId}`
- **响应**:
```json
{
  "success": true,
  "data": {
    "userId": "用户ID",
    "preferences": {
      "favoriteIngredients": ["食材1", "食材2"],
      "favoriteTastes": ["口味1", "口味2"],
      "mealTypes": ["早餐", "午餐"]
    },
    "nutritionNeeds": {
      "targetCalories": 1500,
      "targetProtein": 100,
      "targetFat": 50,
      "targetCarbs": 200
    },
    "dietaryHabits": {
      "avgMealTime": "12:00",
      "mealFrequency": 3
    }
  }
}
```

#### 6.2 更新用户画像
- **URL**: `PUT /api/user/profile/{userId}`
- **请求体**: 同获取接口的data结构

#### 6.3 获取用户偏好
- **URL**: `GET /api/user/preferences/{userId}`

### 7. 反馈相关接口

#### 7.1 提交餐食反馈
- **URL**: `POST /api/feedback/meal`
- **请求体**:
```json
{
  "userId": "用户ID",
  "mealId": 1,
  "feedback": "like" // 或 "dislike"
}
```

#### 7.2 收藏餐食
- **URL**: `POST /api/favorites`
- **请求体**:
```json
{
  "userId": "用户ID",
  "mealId": 1
}
```

#### 7.3 取消收藏
- **URL**: `DELETE /api/favorites/{mealId}`
- **查询参数**: `userId`

#### 7.4 获取收藏列表
- **URL**: `GET /api/favorites`
- **查询参数**: `userId`

### 8. 营养统计相关接口

#### 8.1 获取每日营养统计
- **URL**: `GET /api/nutrition/daily`
- **查询参数**:
  - `userId` (必需)
  - `date` (必需，格式: YYYY-MM-DD)

#### 8.2 获取营养趋势
- **URL**: `GET /api/nutrition/trend`
- **查询参数**:
  - `userId` (必需)
  - `startDate` (必需)
  - `endDate` (必需)

#### 8.3 设置营养目标
- **URL**: `PUT /api/nutrition/goal/{userId}`
- **请求体**:
```json
{
  "targetCalories": 1500,
  "targetProtein": 100,
  "targetFat": 50,
  "targetCarbs": 200
}
```

## 错误处理

所有接口在失败时应返回：
```json
{
  "success": false,
  "message": "错误信息"
}
```

常见HTTP状态码：
- `200`: 成功
- `400`: 请求参数错误
- `401`: 未授权
- `404`: 资源不存在
- `500`: 服务器错误

## 注意事项

1. 所有需要用户ID的接口都应该验证用户身份
2. 图片上传接口需要返回可访问的图片URL
3. 推荐接口应该基于用户画像和历史记录进行个性化推荐
4. 周报数据应该基于真实的记录数据计算
5. 用户画像应该基于历史记录自动分析和更新
