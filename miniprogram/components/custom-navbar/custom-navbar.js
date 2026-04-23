// components/custom-navbar/custom-navbar.js
Component({
  properties: {
    title: {
      type: String,
      value: ''
    },
    showBack: {
      type: Boolean,
      value: false
    },
    backgroundImage: {
      type: String,
      value: ''
    },
    backgroundColor: {
      type: String,
      value: ''
    },
    titleColor: {
      type: String,
      value: '#2C3E50'
    }
  },
  data: {
    statusBarHeight: 0
  },
  attached() {
    // 获取状态栏高度
    const systemInfo = wx.getSystemInfoSync()
    this.setData({
      statusBarHeight: systemInfo.statusBarHeight || 20
    })
  },
  methods: {
    goBack() {
      wx.navigateBack()
    }
  }
})
