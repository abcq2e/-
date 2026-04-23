// pages/profile/profile.js
const api = require('../../utils/api.js')
const format = require('../../utils/format.js')
const app = getApp()

Page({
  data: {
    userInfo: null,
    defaultAvatarUrl: '/images/用户.png', // 未设置头像时：男 用户.png，女 用户1.png
    records: [], // 所有记录
    displayRecords: [], // 当前显示的记录
    weeklyReport: null,
    loading: false,
    bmiText: '0.0',
    bmiCategory: '正常',
    bmrText: '0',
    healthGoalText: '',
    showAllRecords: false, // 是否显示所有记录
    avatarLoadError: false // 头像加载失败标志
  },

  onLoad() {
    this.loadUserInfo()
    this.loadRecords()
    this.loadWeeklyReport()
  },

  onShow() {
    this.loadUserInfo()
    this.loadRecordsCount()
    this.loadWeeklyReport()
  },

  async loadRecordsCount() {
    try {
      const userId = app.getUserInfo()?.userId || 'guest'
      const result = await api.recordApi.getRecords({ userId })
      if (result.success) {
        this.setData({ records: result.data || [] })
      }
    } catch (_) {}
  },

  loadUserInfo() {
    const userInfo = app.getUserInfo()
    const displayUserInfo = userInfo || {
      nickname: '用户',
      avatarUrl: ''
    }
    
    // 确保昵称字段存在
    if (!displayUserInfo.nickname) {
      displayUserInfo.nickname = '用户'
    }
    
    // 优先使用本地存储的头像（如果存在）
    try {
      const localAvatar = wx.getStorageSync('userAvatar')
      if (localAvatar) displayUserInfo.avatarUrl = localAvatar
    } catch (_) {}
    // 未设置头像时按性别使用默认头像：男 用户.png，女 用户1.png
    const defaultAvatarUrl = (displayUserInfo.gender === '女')
      ? '/images/用户1.png'
      : '/images/用户.png'
    if (!displayUserInfo.avatarUrl) {
      displayUserInfo.avatarUrl = defaultAvatarUrl
    }
    
    // 处理显示文本
    const bmiText = displayUserInfo.bmi ? displayUserInfo.bmi.toFixed(1) : '0.0'
    const bmiCategory = displayUserInfo.bmi ? this.getBMICategory(displayUserInfo.bmi) : '正常'
    const bmrText = displayUserInfo.bmr ? displayUserInfo.bmr.toFixed(0) : '0'
    const healthGoalText = displayUserInfo.healthGoal && displayUserInfo.healthGoal.length > 0 
      ? displayUserInfo.healthGoal.join('、') 
      : ''
    
    this.setData({
      userInfo: displayUserInfo,
      defaultAvatarUrl,
      bmiText,
      bmiCategory,
      bmrText,
      healthGoalText
    })
    // 不再强制跳转欢迎页，用户可通过「去完善」弹窗或个人资料入口进入
  },

  // 加载历史记录
  async loadRecords(forceRefresh = false) {
    // 优化：如果已有数据且不是强制刷新，直接返回
    if (!forceRefresh && this.data.records && this.data.records.length > 0) {
      return
    }
    
    this.setData({ loading: true })
    try {
      const userId = app.getUserInfo()?.userId || 'guest'
      const result = await api.recordApi.getRecords({ userId })
      if (result.success) {
        const allRecords = result.data.map(record => ({
          ...record,
          formattedTime: format.formatTime(record.recordTime)
        }))
        
        // 计算显示的记录（默认3条）
        const displayRecords = this.data.showAllRecords 
          ? allRecords 
          : allRecords.slice(0, 3)
        
        // 优化：合并setData调用，减少渲染次数
        this.setData({
          records: allRecords,
          displayRecords: displayRecords,
          loading: false
        })
      } else {
        this.setData({ loading: false })
      }
    } catch (_) {
      this.setData({ loading: false })
    }
  },

  loadWeeklyReport() {
    Promise.resolve().then(async () => {
      try {
        const result = await api.reportApi.getWeeklyReport()
        if (result.success) this.setData({ weeklyReport: result.data })
      } catch (_) {}
    })
  },

  // 更换头像 - 优化：极速响应，立即更新
  changeAvatar() {
    wx.chooseImage({
      count: 1,
      sizeType: ['compressed'], // 使用压缩图片，减少文件大小
      sourceType: ['album', 'camera'],
      success: async (res) => {
        const tempFilePath = res.tempFilePaths[0]
        
        const userInfo = this.data.userInfo || {}
        userInfo.avatarUrl = tempFilePath
        this.setData({ userInfo })
        
        try {
          // 静默上传（不显示loading，因为已经显示预览了）
          const result = await api.userApi.uploadAvatar(tempFilePath)
          
          if (result.success) {
            // 更新为服务器返回的头像URL（如果有）
            if (result.data && result.data.avatarUrl) {
              userInfo.avatarUrl = result.data.avatarUrl
            } else {
              // 开发环境可能返回本地路径，保持使用
              userInfo.avatarUrl = tempFilePath
            }
            this.setData({ userInfo })
            app.setUserInfo(userInfo)
            
            // 保存到本地存储，下次直接使用
            try { wx.setStorageSync('userAvatar', userInfo.avatarUrl) } catch (_) {}
            wx.showToast({
              title: '头像已更新',
              icon: 'success',
              duration: 1000
            })
          }
        } catch (_) {}
      },
      fail: (err) => {
        // 用户取消选择不提示错误
        if (err.errMsg && !err.errMsg.includes('cancel')) {
          wx.showToast({
            title: '选择图片失败',
            icon: 'none',
            duration: 1500
          })
        }
      }
    })
  },

  // 编辑个人信息
  editProfile() {
    wx.navigateTo({
      url: '/pages/profile/edit/edit'
    })
  },

  // 查看所有记录总览 - 跳转到记录列表页面
  viewAllRecords() {
    wx.navigateTo({ url: '/pages/profile/records-list/records-list' })
  },
  
  // 显示二维码
  showQRCode() {
    wx.showToast({
      title: '二维码功能开发中',
      icon: 'none'
    })
  },

  // 查看单个记录详情
  viewRecordDetail(e) {
    const recordId = e.currentTarget.dataset.id
    if (!recordId) {
      wx.showToast({ title: '记录ID无效', icon: 'none' })
      return
    }
    wx.navigateTo({ url: `/pages/profile/record-detail/record-detail?id=${recordId}` })
  },


  // 查看周报详情
  viewWeeklyReport() {
    wx.navigateTo({
      url: '/pages/profile/weekly-report/weekly-report'
    })
  },

  // 查看用户画像
  viewUserProfile() {
    wx.navigateTo({
      url: '/pages/profile/user-profile/user-profile'
    })
  },

  // 计算BMI评价
  getBMICategory(bmi) {
    if (bmi < 18.5) return '偏瘦'
    if (bmi < 24) return '正常'
    if (bmi < 28) return '偏胖'
    return '肥胖'
  },

  // 头像加载失败处理：若当前是自定义头像则回退到默认头像（按性别）
  onAvatarError() {
    const { userInfo, defaultAvatarUrl } = this.data
    const hasCustomAvatar = userInfo && userInfo.avatarUrl && userInfo.avatarUrl !== defaultAvatarUrl
    if (hasCustomAvatar && defaultAvatarUrl) {
      const next = { ...userInfo, avatarUrl: defaultAvatarUrl }
      this.setData({ userInfo: next, avatarLoadError: false })
    } else {
      this.setData({ avatarLoadError: true })
    }
  }
})
