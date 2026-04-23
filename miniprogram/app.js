// app.js
App({
  onLaunch() {
    const logs = wx.getStorageSync('logs') || []
    logs.unshift(Date.now())
    wx.setStorageSync('logs', logs.slice(0, 10))

    wx.login({ success: () => {} })
    // 不再强制跳转欢迎页，改为进入主界面后弹窗提示「请完善个人信息」
    this.globalData.hasShownCompleteProfileModal = false
    // 冷启动：推荐页作为首屏，在推荐页内做自定义启动过渡；预拉数据减少白屏
    this.globalData.isColdStart = true
    const userInfo = this.getUserInfo()
    const userId = userInfo ? userInfo.userId : null
    // 在 onLaunch 内再 require api，避免 app 未注册时 api.js 里 getApp() 为 undefined
    const api = require('./utils/api.js')
    api.recommendationApi.getRecommendations({ userId }).then(result => {
      this.globalData.preloadedRecommendations = result
    }).catch(() => {
      this.globalData.preloadedRecommendations = null
    })
  },

  // 全局数据
  globalData: {
    userInfo: null,
    hasShownCompleteProfileModal: false, // 本启动周期内是否已弹过「请完善个人信息」
    isColdStart: true,   // 是否冷启动（首屏显示自定义启动层）
    preloadedRecommendations: null,
    // 后端请求地址（必须与后端实际端口一致，否则会报 ERR_CONNECTION_REFUSED）
    // - 模拟器调试：用 localhost 或 127.0.0.1，端口与 backend-python 的 app.py 一致（默认 5000）
    // - 真机调试：必须用电脑局域网 IP，例如 'http://192.168.1.105:5000/api'，且手机与电脑同一 WiFi
    apiBaseUrl: 'http://127.0.0.1:5000/api',
    // 开发模式：如果后端不可用，设置为 true 可以禁用后端请求，直接使用本地存储
    useLocalStorageOnly: false, // 设置为 true 可禁用后端请求
    // 是否显示后端错误日志（开发调试用）
    showBackendErrors: true // 设置为 true 显示后端错误，便于调试
  },

  // 设置用户信息
  setUserInfo(userInfo) {
    this.globalData.userInfo = userInfo
    wx.setStorageSync('userInfo', userInfo)
  },

  // 获取用户信息
  getUserInfo() {
    if (!this.globalData.userInfo) {
      this.globalData.userInfo = wx.getStorageSync('userInfo')
    }
    return this.globalData.userInfo
  }
})
