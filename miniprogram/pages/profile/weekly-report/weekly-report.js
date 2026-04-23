// pages/profile/weekly-report/weekly-report.js
const api = require('../../../utils/api.js')
const app = getApp()

Page({
  data: {
    currentTab: 'report', // report | nutrition
    weeklyReport: null,
    loading: true,
    
    // 营养统计相关
    selectedDate: '',
    dailyNutrition: {
      calories: 0,
      protein: 0,
      fat: 0,
      carbs: 0,
      fiber: 0
    },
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
    nutritionGoal: {
      calories: 2000,
      protein: 100,
      fat: 60,
      carbs: 250,
      fiber: 25
    },
    trendData: {
      dates: [],
      calories: [],
      protein: [],
      fat: [],
      carbs: []
    },
    showGoalModal: false
  },

  onLoad() {
    this.initDates()
    this.loadNutritionGoal().then(() => {
      this.loadWeeklyReport()
      this.loadDailyNutrition()
    })
  },

  onShow() {
    this.loadWeeklyReport()
    this.loadDailyNutrition()
    if (this.data.currentTab === 'nutrition') {
      this.loadWeeklyNutrition()
      setTimeout(() => this.loadTrendData(), 300)
    }
  },

  onReady() {
    if (this.data.currentTab === 'nutrition') {
      setTimeout(() => {
        this.loadTrendData()
      }, 300)
    }
  },

  // 初始化日期
  initDates() {
    const today = new Date()
    const dateStr = this.formatDate(today)
    this.setData({ selectedDate: dateStr })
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
    const diff = date.getDate() - day + (day === 0 ? -6 : 1)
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
    
    if (tab === 'nutrition') {
      this.loadWeeklyNutrition()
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

  async loadWeeklyReport() {
    this.setData({ loading: true })
    try {
      const result = await api.reportApi.getWeeklyReport()
      if (result.success) {
        let reportData = result.data
        
        // 生成个性化健康建议
        const personalizedRecommendations = this.generatePersonalizedRecommendations()
        if (personalizedRecommendations && personalizedRecommendations.length > 0) {
          reportData.recommendations = personalizedRecommendations
        }
        
        this.setData({
          weeklyReport: reportData,
          loading: false
        })
      }
    } catch (_) {
      this.setData({ loading: false })
      wx.showToast({ title: '加载失败', icon: 'none' })
    }
  },

  // 生成个性化健康建议（基于用户一周数据）
  generatePersonalizedRecommendations() {
    try {
      const userInfo = app.getUserInfo()
      const userId = userInfo ? userInfo.userId : null
      
      if (!userId) return []
      
      // 获取本周记录
      const today = new Date()
      const weekStart = this.getWeekStart(today)
      const weekEnd = this.getWeekEnd(today)
      
      const records = wx.getStorageSync('dietRecords') || []
      const weekRecords = records.filter(r => {
        if (!r.createdAt || r.userId !== userId) return false
        const recordDate = new Date(r.createdAt.split('T')[0])
        return recordDate >= weekStart && recordDate <= weekEnd
      })
      
      if (weekRecords.length === 0) {
        return ['建议开始记录饮食，以便获得个性化健康建议']
      }
      
      // 计算本周营养数据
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
      
      const daysCount = Math.max(1, new Set(weekRecords.map(r => r.createdAt?.split('T')[0])).size)
      const avgDailyCalories = Math.round(weekly.calories / daysCount)
      const avgDailyProtein = Math.round(weekly.protein / daysCount)
      const avgDailyFat = Math.round(weekly.fat / daysCount)
      const avgDailyCarbs = Math.round(weekly.carbs / daysCount)
      const avgDailyFiber = Math.round(weekly.fiber / daysCount)
      
      // 获取用户目标
      const goal = this.data.nutritionGoal || {
        calories: 2000,
        protein: 100,
        fat: 60,
        carbs: 250,
        fiber: 25
      }
      
      const recommendations = []
      
      // 1. 卡路里分析
      const calorieRatio = avgDailyCalories / goal.calories
      if (calorieRatio < 0.8) {
        recommendations.push('本周平均卡路里摄入偏低，建议适当增加营养摄入，保证身体能量需求')
      } else if (calorieRatio > 1.2) {
        recommendations.push('本周平均卡路里摄入偏高，建议控制饮食量，选择低卡路里的食物')
      } else if (calorieRatio >= 0.9 && calorieRatio <= 1.1) {
        recommendations.push('本周卡路里摄入控制良好，继续保持')
      }
      
      // 2. 蛋白质分析
      const proteinRatio = avgDailyProtein / goal.protein
      if (proteinRatio < 0.8) {
        recommendations.push('蛋白质摄入不足，建议增加瘦肉、鱼类、豆类等优质蛋白来源')
      } else if (proteinRatio > 1.3) {
        recommendations.push('蛋白质摄入偏高，建议适量减少，注意营养均衡')
      }
      
      // 3. 脂肪分析
      const fatRatio = avgDailyFat / goal.fat
      if (fatRatio > 1.2) {
        recommendations.push('脂肪摄入偏高，建议减少油炸食品和肥肉，选择清淡烹饪方式')
      } else if (fatRatio < 0.7) {
        recommendations.push('脂肪摄入偏低，可适量增加坚果、橄榄油等健康脂肪来源')
      }
      
      // 4. 碳水化合物分析
      const carbsRatio = avgDailyCarbs / goal.carbs
      if (carbsRatio > 1.2) {
        recommendations.push('碳水化合物摄入偏高，建议减少精制米面，增加全谷物和粗粮')
      } else if (carbsRatio < 0.7) {
        recommendations.push('碳水化合物摄入不足，建议增加主食摄入，保证能量供应')
      }
      
      // 5. 纤维素分析
      const fiberRatio = avgDailyFiber / goal.fiber
      if (fiberRatio < 0.7) {
        recommendations.push('纤维素摄入不足，建议增加蔬菜、水果和全谷物摄入，有助于肠道健康')
      }
      
      // 6. 记录频率分析
      if (daysCount < 3) {
        recommendations.push('本周饮食记录较少，建议坚持每日记录，以便更准确地分析营养状况')
      } else if (daysCount >= 5) {
        recommendations.push('本周记录完整，数据准确，继续保持良好的记录习惯')
      }
      
      // 7. 营养均衡度分析
      if (avgDailyCalories > 0) {
        const proteinPercent = (avgDailyProtein * 4) / avgDailyCalories * 100
        const fatPercent = (avgDailyFat * 9) / avgDailyCalories * 100
        const carbsPercent = (avgDailyCarbs * 4) / avgDailyCalories * 100
        
        if (proteinPercent < 10) {
          recommendations.push('蛋白质占比偏低，建议提高蛋白质在总热量中的比例至15-20%')
        }
        if (fatPercent > 35) {
          recommendations.push('脂肪占比偏高，建议控制在总热量的25-30%')
        }
        if (carbsPercent < 40) {
          recommendations.push('碳水化合物占比偏低，建议增加至总热量的50-60%')
        }
      }
      
      // 8. 基于用户健康目标
      if (userInfo.healthGoal && userInfo.healthGoal.length > 0) {
        if (userInfo.healthGoal.includes('减脂')) {
          if (calorieRatio > 1.0) {
            recommendations.push('为达成减脂目标，建议适当减少卡路里摄入，增加运动量')
          }
        }
        if (userInfo.healthGoal.includes('增肌')) {
          if (proteinRatio < 1.0) {
            recommendations.push('为达成增肌目标，建议增加蛋白质摄入至每公斤体重1.5-2g')
          }
        }
      }
      
      // 去重并限制数量
      const uniqueRecommendations = [...new Set(recommendations)]
      
      // 如果没有任何建议，提供通用建议
      if (uniqueRecommendations.length === 0) {
        return ['建议保持均衡饮食，适量运动，定期记录饮食情况']
      }
      
      return uniqueRecommendations.slice(0, 6) // 最多返回6条建议
      
    } catch (error) {
      console.error('生成个性化建议失败:', error)
      return ['建议保持均衡饮食，适量运动']
    }
  },

  // 加载营养目标
  async loadNutritionGoal() {
    try {
      const userInfo = app.getUserInfo()
      const userId = userInfo ? userInfo.userId : null
      
      if (!userId) {
        // 设置默认值
        this.setData({ 
          nutritionGoal: {
            calories: 2000,
            protein: 100,
            fat: 60,
            carbs: 250,
            fiber: 25
          }
        })
        return
      }
      
      const bmr = userInfo.bmr || 2000
      const goal = {
        calories: Math.round(bmr * 1.2),
        protein: Math.round(userInfo.weight * 1.5 || 100),
        fat: Math.round(bmr * 0.25 / 9),
        carbs: Math.round((bmr * 0.5) / 4),
        fiber: 25
      }
      
      try {
        const result = await api.nutritionApi.setNutritionGoal(userId, goal)
        if (result.success && result.data) {
          this.setData({ nutritionGoal: result.data })
        } else {
          this.setData({ nutritionGoal: goal })
        }
      } catch (e) {
        const savedGoal = wx.getStorageSync(`nutritionGoal_${userId}`)
        if (savedGoal) {
          this.setData({ nutritionGoal: savedGoal })
        } else {
          this.setData({ nutritionGoal: goal })
        }
      }
    } catch (error) {
      console.error('加载营养目标失败:', error)
      // 设置默认值
      this.setData({ 
        nutritionGoal: {
          calories: 2000,
          protein: 100,
          fat: 60,
          carbs: 250,
          fiber: 25
        }
      })
    }
  },

  // 加载每日营养统计
  async loadDailyNutrition() {
    try {
      const userInfo = app.getUserInfo()
      const userId = userInfo ? userInfo.userId : null
      const date = this.data.selectedDate
      
      if (!userId) return
      
      const records = wx.getStorageSync('dietRecords') || []
      const dateRecords = records.filter(r => {
        const recordDate = r.createdAt ? r.createdAt.split('T')[0] : ''
        return recordDate === date && r.userId === userId
      })
      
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
      
      this.setData({ dailyNutrition: daily })
      
      try {
        const result = await api.nutritionApi.getDailyNutrition(userId, date)
        if (result.success && result.data) {
          this.setData({ dailyNutrition: result.data })
        }
      } catch (e) {}
    } catch (error) {
      console.error('加载每日营养失败:', error)
    }
  },

  // 加载每周营养统计
  async loadWeeklyNutrition() {
    try {
      const userInfo = app.getUserInfo()
      const userId = userInfo ? userInfo.userId : null
      
      if (!userId) return
      
      const today = new Date()
      const weekStart = this.getWeekStart(today)
      const weekEnd = this.getWeekEnd(today)
      
      const records = wx.getStorageSync('dietRecords') || []
      const weekRecords = records.filter(r => {
        if (!r.createdAt || r.userId !== userId) return false
        const recordDate = new Date(r.createdAt.split('T')[0])
        return recordDate >= weekStart && recordDate <= weekEnd
      })
      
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
      
      const daysCount = Math.max(1, new Set(weekRecords.map(r => r.createdAt?.split('T')[0])).size)
      weekly.avgDailyCalories = Math.round(weekly.calories / daysCount)
      weekly.avgDailyProtein = Math.round(weekly.protein / daysCount)
      weekly.avgDailyFat = Math.round(weekly.fat / daysCount)
      weekly.avgDailyCarbs = Math.round(weekly.carbs / daysCount)
      
      this.setData({ weeklyNutrition: weekly })
    } catch (error) {
      console.error('加载每周营养失败:', error)
    }
  },

  // 加载趋势数据
  async loadTrendData() {
    try {
      const userInfo = app.getUserInfo()
      const userId = userInfo ? userInfo.userId : null
      
      if (!userId) return
      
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
        dates.push(dateStr.split('-').slice(1).join('/'))
        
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
      
      this.drawChart()
    } catch (error) {
      console.error('加载趋势数据失败:', error)
    }
  },

  // 绘制图表
  drawChart() {
    setTimeout(() => {
      const query = wx.createSelectorQuery()
      query.select('#chartCanvas').fields({ node: true, size: true }).exec((res) => {
        if (!res || !res[0]) return
        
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
        
        ctx.clearRect(0, 0, width, height)
        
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
      
      wx.setStorageSync(`nutritionGoal_${userId}`, this.data.nutritionGoal)
      
      try {
        await api.nutritionApi.setNutritionGoal(userId, this.data.nutritionGoal)
      } catch (e) {}
      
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
  stopPropagation() {},

  // 计算进度百分比
  getProgress(current, target) {
    if (!target || target === 0) return 0
    return Math.min(100, Math.round((current / target) * 100))
  }
})
