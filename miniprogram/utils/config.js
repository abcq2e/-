// utils/config.js
// 配置文件

const config = {
  // API基础URL（需要替换为实际的后端API地址）
  apiBaseUrl: 'https://your-api-domain.com/api',
  
  // 图片上传配置
  imageUpload: {
    maxSize: 5 * 1024 * 1024, // 5MB
    allowedTypes: ['image/jpeg', 'image/png']
  },
  
  // 默认值
  defaults: {
    remindTime: 3, // 默认提醒时间（小时）
    pageSize: 10 // 每页显示数量
  }
}

module.exports = config
