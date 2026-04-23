// pages/profile/user-profile/user-profile.js
const { UserProfile } = require('../../../utils/userProfile.js')
const app = getApp()

Page({
  data: {
    userId: null,
    profile: null,
    loading: true
  },

  onLoad() {
    const userInfo = app.getUserInfo()
    if (userInfo && userInfo.userId) {
      this.setData({ userId: userInfo.userId })
      this.loadProfile()
    } else {
      wx.showToast({ title: '请先登录', icon: 'none' })
      setTimeout(() => wx.navigateBack(), 1500)
    }
  },

  loadProfile() {
    this.setData({ loading: true })
    
    try {
      const profile = UserProfile.load(this.data.userId)
      if (profile && profile.profile) {
        this.setData({
          profile: profile.profile,
          loading: false
        })
      } else {
        this.setData({ loading: false })
        wx.showToast({ title: '暂无画像数据', icon: 'none' })
      }
    } catch (error) {
      console.error('加载用户画像失败:', error)
      this.setData({ loading: false })
      wx.showToast({ title: '加载失败', icon: 'none' })
    }
  },

  // 重新分析用户画像
  async reanalyzeProfile() {
    wx.showLoading({ title: '分析中...' })
    
    try {
      const { ProfileAnalyzer } = require('../../../utils/userProfile.js')
      const profile = await ProfileAnalyzer.fullAnalysis(this.data.userId)
      
      wx.hideLoading()
      
      if (profile) {
        this.loadProfile()
        wx.showToast({ title: '分析完成', icon: 'success' })
      } else {
        wx.showToast({ title: '分析失败', icon: 'none' })
      }
    } catch (error) {
      wx.hideLoading()
      wx.showToast({ title: '分析失败', icon: 'none' })
    }
  }
})
