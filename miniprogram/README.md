# 健康管理平台微信小程序

## 项目简介

基于微信小程序开发的个人健康管理平台，提供智能推荐餐食、拍照识别食物营养成分、个人健康信息管理与周报分析等功能。

## 项目结构

```
miniprogram/
├── app.js                 # 小程序入口文件
├── app.json               # 小程序全局配置
├── app.wxss               # 小程序全局样式
├── sitemap.json           # 站点地图配置
├── pages/                 # 页面目录
│   ├── welcome/           # 欢迎/信息收集页
│   ├── recommendation/    # 推荐餐食页
│   ├── camera/            # 拍照页
│   ├── recognition/       # 识别结果页
│   └── profile/           # 个人信息页
├── utils/                 # 工具函数
│   ├── api.js            # API请求封装
│   ├── util.js           # 通用工具函数
│   └── config.js         # 配置文件
└── images/                # 图片资源
```

## 功能模块

### 1. 用户信息收集（welcome页面）
- 用户首次使用时收集基本信息
- 包括：昵称、性别、年龄、身高、体重、健康目标等

### 2. 智能推荐餐食（recommendation页面）
- 展示推荐的健康餐食
- 支持左滑切换
- 显示餐食图片、成分、营养成分、推荐原因

### 3. 拍照识别（camera页面）
- 调用相机拍照
- 支持从相册选择
- 跳转到识别结果页面

### 4. 识别结果（recognition页面）
- 显示识别出的食物信息
- 营养成分分析
- 健康建议
- 餐后提醒设置
- 保存记录

### 5. 个人信息（profile页面）
- 用户头像、昵称
- 个人信息档案
- 历史记录列表
- 本周健康周报

## 使用方法

1. **配置API地址**
   - 修改 `utils/config.js` 中的 `apiBaseUrl` 为实际的后端API地址
   - 修改 `app.js` 中的 `globalData.apiBaseUrl`

2. **配置小程序AppID**
   - 在微信开发者工具中设置小程序的AppID

3. **添加图标资源**
   - 在 `images/` 目录下添加tabBar图标：
     - recommend.png / recommend-active.png
     - camera.png / camera-active.png
     - profile.png / profile-active.png
     - default-avatar.png（默认头像）

4. **运行项目**
   - 使用微信开发者工具打开项目
   - 编译并预览

## 注意事项

1. **API接口**：当前使用的是模拟数据，实际开发时需要替换为真实的后端API接口
2. **图片资源**：需要添加实际的图片资源到 `images/` 目录
3. **权限配置**：需要在 `app.json` 中配置相机权限
4. **后端服务**：需要配合C++后端服务使用，详见项目根目录的 `build/REDDME.md`

## 开发计划

详见 `build/REDDME.md` 中的开发计划部分。
