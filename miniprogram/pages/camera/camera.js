// pages/camera/camera.js
const api = require('../../utils/api.js')

Page({
  data: {
    cameraContext: null,
    showTips: true,
    cameraReady: false
  },

  onLoad() {
  },

  onShow() {
    if (getApp().globalData.fromCameraToRecognition) {
      getApp().globalData.fromCameraToRecognition = false
      wx.switchTab({ url: '/pages/recommendation/recommendation' })
    }
  },

  onReady() {
    // 页面渲染完成后再初始化相机，提升响应速度
    this.initCamera()
  },

  // 初始化相机 - 异步处理，不阻塞UI
  initCamera() {
    try {
      const ctx = wx.createCameraContext()
      this.setData({
        cameraContext: ctx,
        cameraReady: true
      })
    } catch (err) {
      console.error('相机初始化失败:', err)
      wx.showToast({
        title: '相机初始化失败',
        icon: 'none',
        duration: 2000
      })
    }
  },

  // 拍照
  takePhoto() {
    // 检查相机是否已准备好
    if (!this.data.cameraReady || !this.data.cameraContext) {
      wx.showToast({
        title: '相机未准备好，请稍候',
        icon: 'none',
        duration: 1500
      })
      // 如果未准备好，尝试重新初始化
      if (!this.data.cameraContext) {
        this.initCamera()
      }
      return
    }

    const ctx = this.data.cameraContext
    // 显示加载提示
    wx.showLoading({
      title: '处理中...',
      mask: true
    })
    
    getApp().globalData.fromCameraToRecognition = true
    ctx.takePhoto({
      quality: 'normal',
      success: (res) => {
        wx.hideLoading()
        wx.redirectTo({
          url: `/pages/recognition/recognition?imagePath=${encodeURIComponent(res.tempImagePath)}`
        })
      },
      fail: (err) => {
        wx.hideLoading()
        console.error('拍照失败:', err)
        wx.showToast({ 
          title: '拍照失败，请重试', 
          icon: 'none',
          duration: 2000
        })
      }
    })
  },

  // 从相册选择
  chooseFromAlbum() {
    wx.chooseImage({
      count: 1,
      sizeType: ['compressed'], // 只使用压缩图片，提升速度
      sourceType: ['album'],
      success: (res) => {
        const tempFilePath = res.tempFilePaths[0]
        // 显示加载提示
        wx.showLoading({
          title: '加载中...',
          mask: true
        })
        // 跳转到识别结果页面
        getApp().globalData.fromCameraToRecognition = true
        wx.redirectTo({
          url: `/pages/recognition/recognition?imagePath=${encodeURIComponent(tempFilePath)}`,
          success: () => {
            wx.hideLoading()
          },
          fail: () => {
            wx.hideLoading()
          }
        })
      },
      fail: (err) => {
        // 用户取消选择不提示错误
        if (err.errMsg && !err.errMsg.includes('cancel')) {
          wx.showToast({ 
            title: '选择图片失败', 
            icon: 'none',
            duration: 2000
          })
        }
      }
    })
  },

  onCameraError() {
    wx.showModal({
      title: '提示',
      content: '相机启动失败，请检查权限设置',
      showCancel: false
    })
  }
})
