// pages/welcome/welcome.js
const app = getApp()

// 生成年龄选项 1–120 岁
const ageRange = Array.from({ length: 120 }, (_, i) => i + 1)

Page({
  data: {
    nickname: '',
    gender: '',
    genderIndex: 0,
    genderRange: ['男', '女'],
    age: '',
    ageIndex: 0,
    ageRange: ageRange,
    height: '',
    weight: '',
    healthGoal: [],
    healthGoalDisplay: '',
    healthGoalIndex: 0,
    healthGoalRange: ['减脂', '增肌', '维持', '调理'],
    dietaryPreference: [],
    dietaryDisplay: '',
    dietaryIndex: 0,
    dietaryRange: ['素食', '低盐', '低糖', '无麸质', '低脂'],
    diseaseHistory: '',
    showPickerSheet: false,
    pickerSheetType: '',
    sheetRange: [],
    sheetIndex: 0
  },

  onLoad() {
    // 检查是否已注册
    const userInfo = wx.getStorageSync('userInfo')
    if (userInfo) {
      wx.switchTab({
        url: '/pages/recommendation/recommendation'
      })
    }
  },

  // 输入框变化
  onNicknameInput(e) {
    this.setData({
      nickname: e.detail.value
    })
  },

  onAgeInput(e) {
    this.setData({
      age: e.detail.value
    })
  },

  onHeightInput(e) {
    this.setData({
      height: e.detail.value
    })
  },

  onWeightInput(e) {
    this.setData({
      weight: e.detail.value
    })
  },

  onDiseaseHistoryInput(e) {
    this.setData({
      diseaseHistory: e.detail.value
    })
  },

  openPickerSheet(e) {
    const type = e.currentTarget.dataset.type
    const d = this.data
    let sheetRange = []
    let sheetIndex = 0
    if (type === 'gender') {
      sheetRange = d.genderRange
      sheetIndex = d.genderIndex
    } else if (type === 'age') {
      sheetRange = d.ageRange.map(String)
      sheetIndex = d.ageIndex
    } else if (type === 'healthGoal') {
      sheetRange = d.healthGoalRange
      sheetIndex = d.healthGoalIndex
    } else if (type === 'dietary') {
      sheetRange = d.dietaryRange
      sheetIndex = d.dietaryIndex
    }
    this.setData({
      showPickerSheet: true,
      pickerSheetType: type,
      sheetRange,
      sheetIndex
    })
  },

  closePickerSheet() {
    this.setData({ showPickerSheet: false })
  },

  onSheetChange(e) {
    this.setData({
      sheetIndex: e.detail.value[0]
    })
  },

  confirmPickerSheet() {
    const type = this.data.pickerSheetType
    const i = this.data.sheetIndex
    const updates = { showPickerSheet: false }
    if (type === 'gender') {
      updates.genderIndex = i
      updates.gender = this.data.genderRange[i]
    } else if (type === 'age') {
      const age = this.data.ageRange[i]
      updates.ageIndex = i
      updates.age = String(age)
    } else if (type === 'healthGoal') {
      const val = this.data.healthGoalRange[i]
      updates.healthGoalIndex = i
      updates.healthGoalDisplay = val
      updates.healthGoal = [val]
    } else if (type === 'dietary') {
      const val = this.data.dietaryRange[i]
      updates.dietaryIndex = i
      updates.dietaryDisplay = val
      updates.dietaryPreference = [val]
    }
    this.setData(updates)
  },

  // 表单验证
  validateForm() {
    if (!this.data.nickname.trim()) {
      wx.showToast({
        title: '请输入昵称',
        icon: 'none'
      })
      return false
    }

    if (!this.data.gender) {
      wx.showToast({
        title: '请选择性别',
        icon: 'none'
      })
      return false
    }

    if (!this.data.age || isNaN(this.data.age) || this.data.age <= 0) {
      wx.showToast({
        title: '请输入有效的年龄',
        icon: 'none'
      })
      return false
    }

    if (!this.data.height || isNaN(this.data.height) || this.data.height <= 0) {
      wx.showToast({
        title: '请输入有效的身高',
        icon: 'none'
      })
      return false
    }

    if (!this.data.weight || isNaN(this.data.weight) || this.data.weight <= 0) {
      wx.showToast({
        title: '请输入有效的体重',
        icon: 'none'
      })
      return false
    }

    return true
  },

  // 计算BMI
  calculateBMI() {
    const height = parseFloat(this.data.height) / 100 // 转换为米
    const weight = parseFloat(this.data.weight)
    return weight / (height * height)
  },

  // 计算BMR（基础代谢率）
  calculateBMR() {
    const age = parseInt(this.data.age)
    const height = parseFloat(this.data.height)
    const weight = parseFloat(this.data.weight)
    const gender = this.data.gender

    if (gender === '男') {
      return 88.362 + (13.397 * weight) + (4.799 * height) - (5.677 * age)
    } else {
      return 447.593 + (9.247 * weight) + (3.098 * height) - (4.330 * age)
    }
  },

  // 提交表单
  async onSubmit() {
    // 验证表单
    if (!this.validateForm()) {
      return
    }

    // 显示加载提示
    wx.showLoading({
      title: '提交中...',
      mask: true // 防止用户重复点击
    })

    try {
      // 构建用户信息
      const userInfo = {
        nickname: this.data.nickname.trim(),
        gender: this.data.gender,
        age: parseInt(this.data.age),
        height: parseFloat(this.data.height),
        weight: parseFloat(this.data.weight),
        healthGoal: this.data.healthGoal || [],
        diseaseHistory: this.data.diseaseHistory || '',
        dietaryPreference: this.data.dietaryPreference || [],
        bmi: this.calculateBMI(),
        bmr: this.calculateBMR(),
        createdAt: new Date().toISOString(),
        userId: Date.now().toString() // 添加用户ID
      }

      try {
        wx.setStorageSync('userInfo', userInfo)
        app.setUserInfo(userInfo)
      } catch (_) {
        wx.hideLoading()
        wx.showModal({
          title: '提示',
          content: '保存数据失败，请检查存储空间',
          showCancel: false
        })
        return
      }

      try {
        const api = require('../../utils/api.js')
        await api.userApi.registerUser(userInfo)
      } catch (_) {}

      wx.hideLoading()
      
      // 显示成功提示
      wx.showToast({
        title: '注册成功',
        icon: 'success',
        duration: 2000
      })

      // 延迟跳转，让用户看到成功提示
      setTimeout(() => {
        wx.switchTab({
          url: '/pages/recommendation/recommendation',
          fail: () => wx.redirectTo({ url: '/pages/recommendation/recommendation' })
        })
      }, 1200)

    } catch (error) {
      wx.hideLoading()
      
      // 显示详细的错误信息
      wx.showModal({
        title: '提交失败',
        content: error.message || '网络错误，请检查网络连接后重试',
        showCancel: true,
        cancelText: '取消',
        confirmText: '重试',
        success: (res) => {
          if (res.confirm) {
            // 用户点击重试
            this.onSubmit()
          }
        }
      })
    }
  }
})
