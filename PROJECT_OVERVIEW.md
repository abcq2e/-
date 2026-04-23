# 健康管理平台 - 完整项目总览

## 项目结构

```
CURSOR-DEMO/
├── miniprogram/          # 微信小程序前端
│   ├── app.js
│   ├── app.json
│   ├── app.wxss
│   ├── pages/           # 页面目录
│   │   ├── welcome/     # 用户信息收集
│   │   ├── recommendation/  # 推荐餐食
│   │   ├── camera/      # 拍照
│   │   ├── recognition/ # 识别结果
│   │   └── profile/     # 个人信息
│   ├── components/      # 组件
│   └── utils/          # 工具函数
│
├── backend/             # C++后端服务
│   ├── CMakeLists.txt
│   ├── src/            # 源代码
│   │   ├── main.cpp
│   │   ├── api/        # API路由
│   │   ├── services/   # 业务逻辑
│   │   ├── models/     # 数据模型
│   │   ├── dao/        # 数据访问
│   │   ├── utils/      # 工具函数
│   │   └── config/     # 配置
│   └── include/        # 头文件
│
└── build/
    └── REDDME.md       # 需求文档和开发计划
```

## 已完成的功能

### 前端（微信小程序）

✅ **用户信息收集页面** (welcome)
- 收集用户基本信息（昵称、性别、年龄、身高、体重等）
- 健康目标和饮食偏好选择
- 自动计算BMI和BMR

✅ **智能推荐餐食页面** (recommendation)
- 滑动切换推荐餐食
- 展示餐食图片、成分、营养成分
- 显示个性化推荐原因

✅ **拍照识别页面** (camera)
- 调用相机拍照
- 支持从相册选择图片

✅ **识别结果页面** (recognition)
- 显示识别出的食物信息
- 营养成分分析
- 健康建议
- 餐后提醒设置
- 保存记录

✅ **个人信息页面** (profile)
- 用户头像和基本信息展示
- 历史记录列表
- 本周健康周报概览

### 后端（C++）

✅ **数据模型层**
- User（用户模型）
- DietRecord（饮食记录模型）
- WeeklyReport（周报模型）

✅ **数据访问层（DAO）**
- Database（数据库连接管理）
- UserDAO（用户数据访问）
- RecordDAO（记录数据访问）

✅ **业务逻辑层（Service）**
- UserService（用户管理服务）
- RecommendationService（推荐服务）
- RecognitionService（识别服务）
- ReportService（周报服务）

✅ **API路由层**
- UserAPI（用户相关接口）
- RecommendationAPI（推荐接口）
- RecognitionAPI（识别接口）
- RecordAPI（记录接口）
- ReportAPI（周报接口）

✅ **工具函数**
- JsonUtil（JSON处理）
- Logger（日志系统）
- HttpClient（HTTP客户端）
- Config（配置管理）

## 快速开始

### 1. 前端（微信小程序）

1. 使用微信开发者工具打开 `miniprogram` 目录
2. 配置小程序AppID
3. 修改 `utils/config.js` 中的API地址
4. 添加图标资源到 `images/` 目录
5. 编译运行

### 2. 后端（C++）

1. 安装依赖：
   ```bash
   # MySQL开发库
   sudo apt-get install libmysqlclient-dev
   
   # libcurl
   sudo apt-get install libcurl4-openssl-dev
   
   # CMake
   sudo apt-get install cmake
   ```

2. 初始化数据库：
   - 创建数据库 `health_management`
   - 执行SQL创建表结构（参考 `backend/README.md`）

3. 配置数据库连接：
   - 修改 `backend/src/config/config.cpp` 中的数据库配置

4. 编译运行：
   ```bash
   cd backend
   mkdir build && cd build
   cmake ..
   make
   ./HealthManagementBackend
   ```

## API接口说明

### 用户相关
- `POST /api/user/register` - 用户注册
- `GET /api/user/info` - 获取用户信息
- `PUT /api/user/info` - 更新用户信息

### 推荐餐食
- `GET /api/recommendations` - 获取推荐餐食列表

### 识别相关
- `POST /api/recognition/upload` - 上传图片进行识别

### 记录相关
- `GET /api/records` - 获取历史记录列表
- `POST /api/records` - 保存记录
- `DELETE /api/records/{id}` - 删除记录

### 周报相关
- `GET /api/weekly-report` - 获取本周周报

## 注意事项

### 前端
1. 当前API接口使用模拟数据，需要连接真实后端
2. 需要添加实际的图片资源
3. 需要配置小程序AppID和权限

### 后端
1. JSON处理使用简化实现，建议使用 `nlohmann/json` 库
2. HTTP服务器使用简单的socket实现，建议使用 `Crow` 或 `Drogon` 框架
3. 需要添加身份验证和安全性措施
4. 需要完善错误处理和异常处理

## 下一步开发建议

1. **完善JSON处理**：集成专业的JSON库
2. **使用HTTP框架**：替换简单的socket实现
3. **添加身份验证**：实现JWT或OAuth认证
4. **完善错误处理**：统一错误响应格式
5. **添加单元测试**：提高代码质量
6. **性能优化**：数据库连接池、缓存等
7. **日志系统**：完善日志记录和分析
8. **API文档**：使用Swagger生成API文档

## 开发计划

详细开发计划请参考 `build/REDDME.md`

---

**项目状态**: 基础框架已完成，可进行功能开发和测试
