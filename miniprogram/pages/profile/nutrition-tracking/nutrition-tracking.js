// pages/profile/nutrition-tracking/nutrition-tracking.js
const api = require('../../../utils/api.js')
const app = getApp()

Page({
  data: {
    currentTab: 'daily', // daily | weekly
    selectedDate: '',
    selectedWeek: '',
    
    // 每日营养数据
    dailyNutrition: {
      calories: 0,
      protein: 0,
      fat: 0,
      carbs: 0,
      fiber: 0
    },
    
    // 每周营养数据
    weeklyNutrition: {
      calories: 0,
      protein: 0,
      fat: 0,
      carbs: 0,
      fiber: 0,
      avgDailyCalories: 0,
      avgDailyProtein: 0,
      avgDailyFat: 0,
      avgDailyCarbs: 0
    },
    
    // 营养目标
    nutritionGoal: {
      calories: 2000,
      protein: 100,
      fat: 60,
      carbs: 250,
      fiber: 25
    },
    
    // 趋势数据（用于图表）
    trendData: {
      dates: [],
      calories: [],
      protein: [],
      fat: [],
      carbs: []
    },
    
    loading: false,
    showGoalModal: false
  },

  onLoad() {
    this.initDates()
    this.loadNutritionGoal()
    this.loadDailyNutrition()
  },

  onReady() {
    // 页面渲染完成后加载趋势数据
    if (this.data.currentTab === 'weekly') {
      this.loadTrendData()
    }
  },

  // 初始化日期
  initDates() {
    const today = new Date()
    const dateStr = this.formatDate(today)
    this.setData({ selectedDate: dateStr })
    
    // 计算本周的开始和结束日期
    const weekStart = this.getWeekStart(today)
    const weekEnd = this.getWeekEnd(today)
    this.setData({ 
      selectedWeek: `${this.formatDate(weekStart)} ~ ${this.formatDate(weekEnd)}`
    })
  },

  // 格式化日期
  formatDate(date) {
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    return `${year}-${month}-${day}`
  },

  // 获取本周开始日期（周一）
  getWeekStart(date) {
    const day = date.getDay()
    const diff = date.getDate() - day + (day === 0 ? -6 : 1) // 调整为周一
    return new Date(date.setDate(diff))
  },

  // 获取本周结束日期（周日）
  getWeekEnd(date) {
    const weekStart = this.getWeekStart(new Date(date))
    weekStart.setDate(weekStart.getDate() + 6)
    return weekStart
  },

  // 切换标签
  switchTab(e) {
    const tab = e.currentTarget.dataset.tab
    this.setData({ currentTab: tab })
    
    if (tab === 'daily') {
      this.loadDailyNutrition()
    } else {
      this.loadWeeklyNutrition()
      // 延迟加载图表，确保canvas已渲染
      setTimeout(() => {
        this.loadTrendData()
      }, 300)
    }
  },

  // 选择日期
  onDateChange(e) {
    const date = e.detail.value
    this.setData({ selectedDate: date })
    this.loadDailyNutrition()
  },

  // 加载营养目标
  async loadNutritionGoal() {
    try {
      const userInfo = app.getUserInfo()
      const userId = userInfo ? userInfo.userId : null
      
      if (!userId) return
      
      // 从用户信息中获取BMR作为默认卡路里目标
      const bmr = userInfo.bmr || 2000
      
      // 计算营养目标（基于BMR）
      const goal = {
        calories: Math.round(bmr * 1.2), // BMR * 活动系数
        protein: Math.round(userInfo.weight * 1.5 || 100), // 体重(kg) * 1.5g
        fat: Math.round(bmr * 0.25 / 9), // 25%卡路里来自脂肪
        carbs: Math.round((bmr * 0.5) / 4), // 50%卡路里来自碳水
        fiber: 25 // 推荐每日25g
      }
      
      // 尝试从后端获取，如果失败使用计算值
      try {
        const result = await api.nutritionApi.setNutritionGoal(userId, goal)
        if (result.success && result.data) {
          this.setData({ nutritionGoal: result.data })
        } else {
          this.setData({ nutritionGoal: goal })
        }
      } catch (e) {
        // 使用本地存储
        const savedGoal = wx.getStorageSync(`nutritionGoal_${userId}`)
        if (savedGoal) {
          this.setData({ nutritionGoal: savedGoal })
        } else {
          this.setData({ nutritionGoal: goal })
        }
      }
    } catch (error) {
      console.error('加载营养目标失败:', error)
    }
  },

  // 加载每日营养统计
  async loadDailyNutrition() {
    this.setData({ loading: true })
    
    try {
      const userInfo = app.getUserInfo()
      const userId = userInfo ? userInfo.userId : null
      const date = this.data.selectedDate
      
      if (!userId) {
        this.setData({ loading: false })
        return
      }
      
      // 从本地记录计算
      const records = wx.getStorageSync('dietRecords') || []
      const dateRecords = records.filter(r => {
        const recordDate = r.createdAt ? r.createdAt.split('T')[0] : ''
        return recordDate === date && r.userId === userId
      })
      
      // 计算当日营养
      const daily = {
        calories: 0,
        protein: 0,
        fat: 0,
        carbs: 0,
        fiber: 0
      }
      
      dateRecords.forEach(record => {
        daily.calories += record.calories || 0
        daily.protein += record.protein || 0
        daily.fat += record.fat || 0
        daily.carbs += record.carbs || 0
        daily.fiber += record.fiber || 0
      })
      
      this.setData({ 
        dailyNutrition: daily,
        loading: false
      })
      
      // 尝试从后端获取（如果有）
      try {
        const result = await api.nutritionApi.getDailyNutrition(userId, date)
        if (result.success && result.data) {
          this.setData({ dailyNutrition: result.data })
        }
      } catch (e) {
        // 使用本地计算的数据
      }
    } catch (error) {
      console.error('加载每日营养失败:', error)
      this.setData({ loading: false })
    }
  },

  // 加载每周营养统计
  async loadWeeklyNutrition() {
    this.setData({ loading: true })
    
    try {
      const userInfo = app.getUserInfo()
      const userId = userInfo ? userInfo.userId : null
      
      if (!userId) {
        this.setData({ loading: false })
        return
      }
      
      // 计算本周日期范围
      const today = new Date()
      const weekStart = this.getWeekStart(today)
      const weekEnd = this.getWeekEnd(today)
      
      // 从本地记录计算
      const records = wx.getStorageSync('dietRecords') || []
      const weekRecords = records.filter(r => {
        if (!r.createdAt || r.userId !== userId) return false
        const recordDate = new Date(r.createdAt.split('T')[0])
        return recordDate >= weekStart && recordDate <= weekEnd
      })
      
      // 计算本周营养
      const weekly = {
        calories: 0,
        protein: 0,
        fat: 0,
        carbs: 0,
        fiber: 0
      }
      
      weekRecords.forEach(record => {
        weekly.calories += record.calories || 0
        weekly.protein += record.protein || 0
        weekly.fat += record.fat || 0
        weekly.carbs += record.carbs || 0
        weekly.fiber += record.fiber || 0
      })
      
      // 计算平均值
      const daysCount = Math.max(1, new Set(weekRecords.map(r => r.createdAt?.split('T')[0])).size)
      weekly.avgDailyCalories = Math.round(weekly.calories / daysCount)
      weekly.avgDailyProtein = Math.round(weekly.protein / daysCount)
      weekly.avgDailyFat = Math.round(weekly.fat / daysCount)
      weekly.avgDailyCarbs = Math.round(weekly.carbs / daysCount)
      
      this.setData({ 
        weeklyNutrition: weekly,
        loading: false
      })
    } catch (error) {
      console.error('加载每周营养失败:', error)
      this.setData({ loading: false })
    }
  },

  // 加载趋势数据
  async loadTrendData() {
    try {
      const userInfo = app.getUserInfo()
      const userId = userInfo ? userInfo.userId : null
      
      if (!userId) return
      
      // 获取最近7天的数据
      const dates = []
      const calories = []
      const protein = []
      const fat = []
      const carbs = []
      
      const records = wx.getStorageSync('dietRecords') || []
      
      for (let i = 6; i >= 0; i--) {
        const date = new Date()
        date.setDate(date.getDate() - i)
        const dateStr = this.formatDate(date)
        dates.push(dateStr.split('-').slice(1).join('/')) // MM/DD格式
        
        const dayRecords = records.filter(r => {
          const recordDate = r.createdAt ? r.createdAt.split('T')[0] : ''
          return recordDate === dateStr && r.userId === userId
        })
        
        let dayCalories = 0
        let dayProtein = 0
        let dayFat = 0
        let dayCarbs = 0
        
        dayRecords.forEach(r => {
          dayCalories += r.calories || 0
          dayProtein += r.protein || 0
          dayFat += r.fat || 0
          dayCarbs += r.carbs || 0
        })
        
        calories.push(dayCalories)
        protein.push(dayProtein)
        fat.push(dayFat)
        carbs.push(dayCarbs)
      }
      
      this.setData({
        trendData: { dates, calories, protein, fat, carbs }
      })
      
      // 绘制图表
      this.drawChart()
    } catch (error) {
      console.error('加载趋势数据失败:', error)
    }
  },

  // 绘制图表
  drawChart() {
    // 延迟执行，确保canvas已渲染
    setTimeout(() => {
      const query = wx.createSelectorQuery()
      query.select('#chartCanvas').fields({ node: true, size: true }).exec((res) => {
      const canvas = res[0].node
      const ctx = canvas.getContext('2d')
      const dpr = wx.getSystemInfoSync().pixelRatio
      canvas.width = res[0].width * dpr
      canvas.height = res[0].height * dpr
      ctx.scale(dpr, dpr)
      
      const { dates, calories } = this.data.trendData
      if (dates.length === 0) return
      
      const width = res[0].width
      const height = res[0].height
      const padding = 40
      const chartWidth = width - padding * 2
      const chartHeight = height - padding * 2
      
      // 清空画布
      ctx.clearRect(0, 0, width, height)
      
      // 计算最大值
      const maxValue = Math.max(...calories, this.data.nutritionGoal.calories)
      
      // 绘制背景网格
      ctx.strokeStyle = '#E0E0E0'
      ctx.lineWidth = 1
      for (let i = 0; i <= 5; i++) {
        const y = padding + (chartHeight / 5) * i
        ctx.beginPath()
        ctx.moveTo(padding, y)
        ctx.lineTo(width - padding, y)
        ctx.stroke()
      }
      
      // 绘制折线
      ctx.strokeStyle = '#4CAF50'
      ctx.lineWidth = 2
      ctx.beginPath()
      
      calories.forEach((value, index) => {
        const x = padding + (chartWidth / (dates.length - 1)) * index
        const y = padding + chartHeight - (value / maxValue) * chartHeight
        
        if (index === 0) {
          ctx.moveTo(x, y)
        } else {
          ctx.lineTo(x, y)
        }
      })
      ctx.stroke()
      
      // 绘制数据点
      ctx.fillStyle = '#4CAF50'
      calories.forEach((value, index) => {
        const x = padding + (chartWidth / (dates.length - 1)) * index
        const y = padding + chartHeight - (value / maxValue) * chartHeight
        
        ctx.beginPath()
        ctx.arc(x, y, 4, 0, Math.PI * 2)
        ctx.fill()
      })
      
      // 绘制目标线
      ctx.strokeStyle = '#FF9800'
      ctx.lineWidth = 1
      ctx.setLineDash([5, 5])
      const goalY = padding + chartHeight - (this.data.nutritionGoal.calories / maxValue) * chartHeight
      ctx.beginPath()
      ctx.moveTo(padding, goalY)
      ctx.lineTo(width - padding, goalY)
      ctx.stroke()
      ctx.setLineDash([])
      })
    }, 300)
  },

  // 显示目标设置弹窗
  showGoalModal() {
    this.setData({ showGoalModal: true })
  },

  // 关闭目标设置弹窗
  closeGoalModal() {
    this.setData({ showGoalModal: false })
  },

  // 保存营养目标
  async saveNutritionGoal() {
    try {
      const userInfo = app.getUserInfo()
      const userId = userInfo ? userInfo.userId : null
      
      if (!userId) {
        wx.showToast({ title: '请先登录', icon: 'none' })
        return
      }
      
      // 保存到本地
      wx.setStorageSync(`nutritionGoal_${userId}`, this.data.nutritionGoal)
      
      // 尝试保存到后端
      try {
        await api.nutritionApi.setNutritionGoal(userId, this.data.nutritionGoal)
      } catch (e) {
        // 静默失败
      }
      
      wx.showToast({ title: '保存成功', icon: 'success' })
      this.closeGoalModal()
    } catch (error) {
      wx.showToast({ title: '保存失败', icon: 'none' })
    }
  },

  // 更新营养目标
  updateGoal(e) {
    const field = e.currentTarget.dataset.field
    const value = parseFloat(e.detail.value) || 0
    this.setData({
      [`nutritionGoal.${field}`]: Math.max(0, value)
    })
  },

  // 阻止事件冒泡
  stopPropagation() {
    // 空函数，用于阻止弹窗点击事件冒泡
  },

  // 计算进度百分比
  getProgress(current, target) {
    if (!target || target === 0) return 0
    return Math.min(100, Math.round((current / target) * 100))
  }
})
