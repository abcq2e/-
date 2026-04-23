# 微信小程序运行指南

## 前置要求

1. **安装微信开发者工具**
   - 下载地址：https://developers.weixin.qq.com/miniprogram/dev/devtools/download.html
   - 安装并登录微信开发者账号

2. **准备小程序AppID**
   - 如果没有AppID，可以使用测试号（在开发者工具中选择"使用测试号"）

## 运行步骤

### 1. 打开微信开发者工具

启动微信开发者工具，选择"小程序"项目。

### 2. 导入项目

1. 点击"+"创建新项目
2. 项目目录选择：`d:\CURSOR-DEMO\miniprogram`
3. AppID选择：
   - 如果有正式AppID，填写您的AppID
   - 如果没有，选择"使用测试号"
4. 项目名称：健康管理平台
5. 点击"新建"

### 3. 配置项目

#### 3.1 添加图标资源（可选）

如果tabBar图标缺失，有两个选择：

**选项A：移除图标配置（快速启动）**
编辑 `app.json`，将tabBar配置中的 `iconPath` 和 `selectedIconPath` 删除：
```json
"tabBar": {
  "list": [
    {
      "pagePath": "pages/recommendation/recommendation",
      "text": "推荐餐食"
      // 删除 iconPath 和 selectedIconPath
    }
  ]
}
```

**选项B：添加图标文件**
在 `images/` 目录下添加以下图标文件（建议尺寸：81px × 81px）：
- recommend.png / recommend-active.png
- camera.png / camera-active.png  
- profile.png / profile-active.png
- default-avatar.png

### 4. 配置API地址

编辑 `utils/config.js`，修改API地址（如果后端已启动）：
```javascript
apiBaseUrl: 'http://localhost:8080/api'  // 本地测试
// 或
apiBaseUrl: 'https://your-api-domain.com/api'  // 生产环境
```

### 5. 编译和运行

1. 在微信开发者工具中，点击"编译"按钮
2. 等待编译完成
3. 在模拟器中查看小程序

### 6. 预览和调试

- **模拟器预览**：在开发者工具的模拟器中查看效果
- **真机预览**：点击"预览"按钮，用微信扫码在手机上查看
- **调试**：使用开发者工具的调试工具查看日志和网络请求

## 常见问题

### 问题1：tabBar图标不显示

**解决方案**：
- 临时方案：删除 `app.json` 中tabBar的图标配置
- 永久方案：添加图标文件到 `images/` 目录

### 问题2：API请求失败

**解决方案**：
- 检查后端服务是否启动
- 检查 `utils/config.js` 中的API地址是否正确
- 检查网络连接
- 查看控制台错误信息

### 问题3：相机权限问题

**解决方案**：
- 在 `app.json` 中已配置相机权限
- 真机测试时需要在手机设置中允许小程序使用相机

### 问题4：页面空白或报错

**解决方案**：
- 查看控制台错误信息
- 检查页面路径是否正确
- 确认所有文件都已保存
- 尝试重新编译

## 测试流程

1. **首次使用流程**：
   - 打开小程序会自动跳转到欢迎页面（welcome）
   - 填写用户信息并提交
   - 跳转到推荐餐食页面

2. **功能测试**：
   - 推荐餐食：滑动查看推荐
   - 拍照功能：点击tabBar的"拍照"，测试相机调用
   - 个人信息：查看用户信息、历史记录、周报

3. **数据测试**：
   - 当前使用模拟数据
   - 需要连接真实后端才能测试完整功能

## 开发建议

1. **使用本地存储**：目前用户信息存储在本地，可以正常测试基本功能
2. **模拟数据**：API接口有模拟数据返回，可以在没有后端的情况下测试前端逻辑
3. **真机测试**：相机等功能需要在真机上测试

## 下一步

1. 启动后端服务（参考 `backend/README.md`）
2. 配置API地址连接到后端
3. 测试完整的前后端交互功能
