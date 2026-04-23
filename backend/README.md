# 健康管理平台 C++ 后端服务

## 项目简介

基于C++开发的RESTful API后端服务，为健康管理平台微信小程序提供数据接口和业务逻辑处理。

## 技术栈

- **语言**: C++17
- **数据库**: MySQL
- **HTTP库**: libcurl (用于调用第三方API)
- **构建工具**: CMake
- **日志**: 自定义日志系统

## 项目结构

```
backend/
├── CMakeLists.txt         # CMake构建文件
├── src/                   # 源代码目录
│   ├── main.cpp          # 程序入口
│   ├── api/              # API路由处理
│   │   ├── user_api.cpp
│   │   ├── recommendation_api.cpp
│   │   ├── recognition_api.cpp
│   │   ├── record_api.cpp
│   │   └── report_api.cpp
│   ├── services/         # 业务逻辑层
│   │   ├── user_service.cpp
│   │   ├── recommendation_service.cpp
│   │   ├── recognition_service.cpp
│   │   └── report_service.cpp
│   ├── models/           # 数据模型
│   │   ├── user.cpp
│   │   ├── diet_record.cpp
│   │   └── weekly_report.cpp
│   ├── dao/              # 数据访问层
│   │   ├── database.cpp
│   │   ├── user_dao.cpp
│   │   └── record_dao.cpp
│   ├── utils/            # 工具函数
│   │   ├── json_util.cpp
│   │   ├── http_client.cpp
│   │   └── logger.cpp
│   └── config/           # 配置文件
│       └── config.cpp
├── include/              # 头文件目录
│   ├── api/
│   ├── services/
│   ├── models/
│   ├── dao/
│   ├── utils/
│   └── config/
└── README.md
```

## 编译和运行

### 前置要求

1. **MySQL开发库**
   ```bash
   # Ubuntu/Debian
   sudo apt-get install libmysqlclient-dev
   
   # CentOS/RHEL
   sudo yum install mysql-devel
   
   # macOS
   brew install mysql
   ```

2. **libcurl**
   ```bash
   # Ubuntu/Debian
   sudo apt-get install libcurl4-openssl-dev
   
   # macOS
   brew install curl
   ```

3. **CMake** (版本 >= 3.10)
   ```bash
   # Ubuntu/Debian
   sudo apt-get install cmake
   
   # macOS
   brew install cmake
   ```

### 编译步骤

```bash
cd backend
mkdir build
cd build
cmake ..
make
```

### 运行

```bash
./HealthManagementBackend
```

## 配置

在 `src/config/config.cpp` 中配置数据库连接信息：

```cpp
configMap["database.host"] = "localhost";
configMap["database.user"] = "root";
configMap["database.password"] = "your_password";
configMap["database.database"] = "health_management";
configMap["database.port"] = "3306";
configMap["server.port"] = "8080";
```

## 数据库初始化

执行以下SQL创建数据库表（参考REDDME.md中的数据库设计）：

```sql
CREATE DATABASE health_management;
USE health_management;

-- 用户表
CREATE TABLE users (
    user_id VARCHAR(50) PRIMARY KEY,
    nickname VARCHAR(50),
    avatar_url VARCHAR(255),
    gender CHAR(1),
    age INT,
    height DECIMAL(5,2),
    weight DECIMAL(5,2),
    health_goal TEXT,
    dietary_preference TEXT,
    disease_history TEXT,
    bmr DECIMAL(6,2),
    created_at DATETIME,
    updated_at DATETIME
);

-- 饮食记录表
CREATE TABLE diet_records (
    record_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id VARCHAR(50),
    meal_type VARCHAR(20),
    image_url VARCHAR(255),
    food_name VARCHAR(100),
    ingredients TEXT,
    calories DECIMAL(6,2),
    protein DECIMAL(6,2),
    fat DECIMAL(6,2),
    carbs DECIMAL(6,2),
    fiber DECIMAL(6,2),
    recognition_confidence DECIMAL(4,2),
    health_advice TEXT,
    record_time DATETIME,
    created_at DATETIME,
    FOREIGN KEY (user_id) REFERENCES users(user_id)
);

-- 推荐餐食表
CREATE TABLE recommended_meals (
    meal_id INT AUTO_INCREMENT PRIMARY KEY,
    meal_name VARCHAR(100),
    image_url VARCHAR(255),
    ingredients TEXT,
    calories DECIMAL(6,2),
    protein DECIMAL(6,2),
    fat DECIMAL(6,2),
    carbs DECIMAL(6,2),
    recipe TEXT,
    suitable_for TEXT,
    tags TEXT,
    created_at DATETIME
);
```

## API接口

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

1. **JSON解析**: 当前使用简化的JSON处理，实际生产环境建议使用 `nlohmann/json` 或 `rapidjson` 库
2. **HTTP服务器**: 当前使用简单的socket实现，建议使用成熟的框架如 `Crow`、`Drogon` 或 `oatpp`
3. **安全性**: 需要添加身份验证、SQL注入防护等安全措施
4. **错误处理**: 需要完善异常处理和错误响应

## 开发建议

1. 使用JSON库替换简化的JSON处理
2. 使用成熟的HTTP框架替换简单的socket实现
3. 添加单元测试
4. 完善日志系统
5. 添加配置文件支持（JSON/YAML）
6. 实现连接池优化数据库性能
