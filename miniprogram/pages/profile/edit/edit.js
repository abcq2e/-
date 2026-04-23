// pages/profile/edit/edit.js - 与欢迎页一致：同行+下拉选择，保存仍用数组
const app = getApp()

const ageRange = Array.from({ length: 120 }, (_, i) => i + 1)
const healthGoalRange = ['减脂', '增肌', '维持', '调理']
const dietaryRange = ['素食', '低盐', '低糖', '无麸质', '低脂']

Page({
  data: {
    userInfo: null,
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
    healthGoalRange: healthGoalRange,
    dietaryPreference: [],
    dietaryDisplay: '',
    dietaryIndex: 0,
    dietaryRange: dietaryRange,
    diseaseHistory: '',
    showPickerSheet: false,
    pickerSheetType: '',
    sheetRange: [],
    sheetIndex: 0
  },

  onLoad() {
    const userInfo = app.getUserInfo()
    if (userInfo) {
      const genderIdx = (userInfo.gender && this.data.genderRange.indexOf(userInfo.gender)) >= 0
        ? this.data.genderRange.indexOf(userInfo.gender) : 0
      const ageVal = userInfo.age != null ? Number(userInfo.age) : 0
      const ageIdx = ageVal >= 1 && ageVal <= 120 ? ageVal - 1 : 0
      const hg = userInfo.healthGoal && userInfo.healthGoal[0]
      const dp = userInfo.dietaryPreference && userInfo.dietaryPreference[0]
      const healthGoalIdx = hg && healthGoalRange.indexOf(hg) >= 0 ? healthGoalRange.indexOf(hg) : 0
      const dietaryIdx = dp && dietaryRange.indexOf(dp) >= 0 ? dietaryRange.indexOf(dp) : 0

      this.setData({
        userInfo: userInfo,
        nickname: userInfo.nickname || '',
        gender: userInfo.gender || '',
        genderIndex: genderIdx,
        age: userInfo.age != null ? String(userInfo.age) : '',
        ageIndex: ageIdx,
        height: userInfo.height != null ? String(userInfo.height) : '',
        weight: userInfo.weight != null ? String(userInfo.weight) : '',
        healthGoal: userInfo.healthGoal || [],
        healthGoalDisplay: hg || '',
        healthGoalIndex: healthGoalIdx,
        dietaryPreference: userInfo.dietaryPreference || [],
        dietaryDisplay: dp || '',
        dietaryIndex: dietaryIdx,
        diseaseHistory: userInfo.diseaseHistory || ''
      })
    }
  },

  onNicknameInput(e) {
    this.setData({ nickname: e.detail.value })
  },

  onHeightInput(e) {
    this.setData({ height: e.detail.value })
  },

  onWeightInput(e) {
    this.setData({ weight: e.detail.value })
  },

  onDiseaseHistoryInput(e) {
    this.setData({ diseaseHistory: e.detail.value })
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

  calculateBMI() {
    const h = parseFloat(this.data.height) / 100
    const w = parseFloat(this.data.weight)
    if (!h || !w) return 0
    return w / (h * h)
  },

  calculateBMR() {
    const age = parseInt(this.data.age, 10)
    const height = parseFloat(this.data.height)
    const weight = parseFloat(this.data.weight)
    const gender = this.data.gender
    if (!age || !height || !weight || !gender) return 0
    if (gender === '男') {
      return 88.362 + (13.397 * weight) + (4.799 * height) - (5.677 * age)
    }
    return 447.593 + (9.247 * weight) + (3.098 * height) - (4.330 * age)
  },

  async onSave() {
    if (!this.data.nickname.trim()) {
      wx.showToast({ title: '请输入昵称', icon: 'none' })
      return
    }
    if (!this.data.gender) {
      wx.showToast({ title: '请选择性别', icon: 'none' })
      return
    }
    const ageNum = parseInt(this.data.age, 10)
    if (!this.data.age || isNaN(ageNum) || ageNum < 1 || ageNum > 120) {
      wx.showToast({ title: '请选择年龄', icon: 'none' })
      return
    }
    const heightNum = parseFloat(this.data.height)
    if (!this.data.height || isNaN(heightNum) || heightNum <= 0) {
      wx.showToast({ title: '请输入有效身高', icon: 'none' })
      return
    }
    const weightNum = parseFloat(this.data.weight)
    if (!this.data.weight || isNaN(weightNum) || weightNum <= 0) {
      wx.showToast({ title: '请输入有效体重', icon: 'none' })
      return
    }

    wx.showLoading({ title: '保存中...' })

    try {
      const userInfo = {
        ...this.data.userInfo,
        nickname: this.data.nickname.trim(),
        gender: this.data.gender,
        age: ageNum,
        height: heightNum,
        weight: weightNum,
        healthGoal: this.data.healthGoal && this.data.healthGoal.length ? this.data.healthGoal : [],
        diseaseHistory: this.data.diseaseHistory || '',
        dietaryPreference: this.data.dietaryPreference && this.data.dietaryPreference.length ? this.data.dietaryPreference : [],
        bmi: this.calculateBMI(),
        bmr: this.calculateBMR(),
        updatedAt: new Date().toISOString()
      }

      wx.setStorageSync('userInfo', userInfo)
      app.setUserInfo(userInfo)

      const api = require('../../../utils/api.js')
      await api.userApi.updateUserInfo(userInfo)

      wx.hideLoading()
      wx.showToast({
        title: '保存成功',
        icon: 'success'
      })

      setTimeout(() => wx.navigateBack(), 1200)
    } catch (_) {
      wx.hideLoading()
      wx.showToast({ title: '保存失败', icon: 'none' })
    }
  }
})
