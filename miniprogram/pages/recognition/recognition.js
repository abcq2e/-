// pages/recognition/recognition.js
const api = require('../../utils/api.js')
const { ProfileAnalyzer } = require('../../utils/userProfile.js')
const { testBackendConnection, testRecognitionConnection } = require('../../utils/testConnection.js')
const app = getApp()

function parseHealthAdvice(healthAdvice) {
  if (!healthAdvice) return []
  if (Array.isArray(healthAdvice)) return healthAdvice.filter(Boolean)
  const str = String(healthAdvice).trim()
  if (!str) return []
  return str.split(/\n+/).map(s => s.trim()).filter(Boolean)
}

Page({
  data: {
    imagePath: '',
    recognitionResult: null,
    loading: true,
    ingredientsText: '',
    confidencePercent: 0,
    healthAdviceList: []
  },

  onLoad(options) {
    // 自动测试后端连接（仅开发调试用）
    // 可以在控制台查看连接状态
    this.testConnection()
    
    if (options.imagePath) {
      this.setData({
        imagePath: decodeURIComponent(options.imagePath)
      })
      this.recognizeImage(decodeURIComponent(options.imagePath))
    }
  },

  // 测试后端连接（用于诊断）；失败时自动重试 2 次、间隔 2 秒，避免后端刚启动尚未就绪时误报
  async testConnection() {
    const maxAttempts = 3
    const retryDelayMs = 2000

    console.log('='.repeat(50))
    console.log('🔍 开始测试后端连接...')
    console.log('='.repeat(50))

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      if (attempt > 1) {
        console.log(`⏳ 第 ${attempt} 次重试（${retryDelayMs / 1000} 秒后）...`)
        wx.showLoading({ title: '正在连接后端...', mask: true })
        await new Promise(r => setTimeout(r, retryDelayMs))
        wx.hideLoading()
      }

      const healthResult = await testBackendConnection()
      console.log(`📊 第 ${attempt} 次健康检查结果:`, healthResult)

      if (healthResult.success) {
        console.log('✅ 后端服务连接正常！')
        wx.showToast({
          title: '后端连接正常',
          icon: 'success',
          duration: 2000
        })
        console.log('='.repeat(50))
        return
      }
    }

    console.error('❌ 后端服务连接失败（已重试 ' + maxAttempts + ' 次）')
    wx.showToast({
      title: '后端连接失败',
      icon: 'none',
      duration: 3000
    })
    console.log('='.repeat(50))
  },

  // 识别图片（使用大模型API，带降级方案）
  async recognizeImage(imagePath) {
    if (!imagePath) {
      wx.showToast({
        title: '图片路径无效',
        icon: 'none'
      })
      this.setData({ loading: false })
      return
    }

    // 显示加载提示（先压缩再识别，整体更快）
    let loadingTimer = null
    wx.showLoading({
      title: '识别中...',
      mask: true
    })

    // 设置超时（50秒，与后端45秒和前端上传50秒匹配）
    const timeoutPromise = new Promise((_, reject) => {
      loadingTimer = setTimeout(() => {
        reject(new Error('识别超时，请重试或使用快速识别'))
      }, 50000)  // 50秒超时，给后端足够时间处理
    })

    try {
      const userInfo = app.getUserInfo()
      
      // 获取用户画像信息（用于个性化建议）
      let userProfile = null
      if (userInfo && userInfo.userId) {
        try {
          const { UserProfile } = require('../../utils/userProfile.js')
          userProfile = UserProfile.load(userInfo.userId)
        } catch (e) {
          console.warn('加载用户画像失败:', e)
        }
      }
      
      // 合并用户信息和用户画像
      const enhancedUserInfo = {
        ...userInfo,
        profile: userProfile ? userProfile.profile : null
      }
      
      const aiService = require('../../utils/aiService.js')
      
      // 尝试调用后端AI识别（带超时）
      console.log('[识别] 开始调用AI服务...')
      const recognitionPromise = aiService.analyzeMealWithAI(imagePath, enhancedUserInfo)
      const recognitionResult = await Promise.race([recognitionPromise, timeoutPromise])
      
      // 清除超时定时器
      if (loadingTimer) clearTimeout(loadingTimer)
      
      console.log('[识别] 收到识别结果:', recognitionResult)
      
      if (!recognitionResult) {
        console.error('[识别] ❌ 识别结果为空')
        throw new Error('识别结果为空')
      }
      
      // 处理成分数组转文本
      const ingredientsText = recognitionResult.ingredients && Array.isArray(recognitionResult.ingredients)
        ? recognitionResult.ingredients.join('、') 
        : (recognitionResult.ingredients || '')
      
      // 计算置信度百分比
      const confidencePercent = recognitionResult.confidence 
        ? Math.round(recognitionResult.confidence * 100) 
        : 0
      
      const healthAdviceList = parseHealthAdvice(recognitionResult.healthAdvice)
      console.log('[识别] ✅ 识别成功:', {
        foodName: recognitionResult.foodName,
        ingredients: ingredientsText,
        calories: recognitionResult.calories,
        confidence: confidencePercent
      })
      
      this.setData({
        recognitionResult: recognitionResult,
        ingredientsText: ingredientsText,
        confidencePercent: confidencePercent,
        healthAdviceList: healthAdviceList,
        loading: false
      })
      
      wx.hideLoading()
      console.log('[识别] ✅ 数据已更新到页面')
    } catch (error) {
      // 清除超时定时器
      if (loadingTimer) clearTimeout(loadingTimer)
      
      console.warn('AI识别失败，尝试降级方案:', error.message)
      
      // 降级方案：使用快速识别（基于常见餐食模板）
      try {
        wx.showLoading({
          title: '快速识别中...',
          mask: true
        })
        
        const fallbackResult = this.getFallbackRecognition(imagePath)
        
        if (fallbackResult) {
          const ingredientsText = fallbackResult.ingredients && Array.isArray(fallbackResult.ingredients)
            ? fallbackResult.ingredients.join('、') 
            : (fallbackResult.ingredients || '')
          
          this.setData({
            recognitionResult: fallbackResult,
            ingredientsText: ingredientsText,
            confidencePercent: 60,
            healthAdviceList: parseHealthAdvice(fallbackResult.healthAdvice),
            loading: false
          })
          
          wx.hideLoading()
          wx.showToast({
            title: '已使用快速识别',
            icon: 'none',
            duration: 2000
          })
          return
        }
      } catch (fallbackError) {
        console.error('降级方案也失败:', fallbackError)
      }
      
      // 如果降级方案也失败，显示错误
      this.setData({ 
        loading: false,
        recognitionResult: null,
        healthAdviceList: []
      })
      
      wx.hideLoading()
      wx.showModal({
        title: '识别失败',
        content: error.message || '图片识别失败，请检查网络连接或重试',
        showCancel: true,
        confirmText: '重试',
        cancelText: '手动输入',
        success: (res) => {
          if (res.confirm) {
            // 用户点击重试
            this.recognizeImage(imagePath)
          } else {
            // 用户点击手动输入，显示手动输入界面
            this.showManualInput()
          }
        }
      })
    } finally {
      wx.hideLoading()
    }
  },

  // 降级方案：快速识别（基于常见餐食模板）
  getFallbackRecognition(imagePath) {
    // 基于常见餐食的快速识别模板
    // 注意：这是简化方案，实际应该基于图片特征匹配
    const commonMeals = [
      {
        foodName: '轻食沙拉',
        ingredients: ['生菜', '鸡胸肉', '番茄', '黄瓜', '橄榄油'],
        calories: 280,
        protein: 25,
        fat: 12,
        carbs: 15,
        fiber: 5,
        confidence: 0.6,
        healthAdvice: '这是一份营养均衡的轻食沙拉，低卡路里高蛋白，非常适合减脂人群。建议搭配适量主食。'
      },
      {
        foodName: '营养餐食',
        ingredients: ['米饭', '蔬菜', '蛋白质'],
        calories: 350,
        protein: 20,
        fat: 10,
        carbs: 45,
        fiber: 4,
        confidence: 0.5,
        healthAdvice: '营养搭配合理，富含碳水化合物和蛋白质，适合作为正餐。建议增加蔬菜配菜。'
      }
    ]
    
    // 随机选择一个模板（实际应该基于图片分析）
    // 这里简化处理，返回第一个
    return commonMeals[0]
  },

  // 显示手动输入界面
  showManualInput() {
    wx.showModal({
      title: '手动输入',
      content: 'AI识别失败，您可以手动输入餐食信息',
      showCancel: true,
      confirmText: '去输入',
      cancelText: '取消',
      success: (res) => {
        if (res.confirm) {
          // 跳转到手动输入页面（如果存在）
          // 或者显示输入表单
          this.showInputForm()
        } else {
          wx.switchTab({ url: '/pages/recommendation/recommendation' })
        }
      }
    })
  },

  // 显示输入表单
  showInputForm() {
    // 这里可以显示一个输入表单让用户手动输入
    // 暂时使用简单的输入框
    wx.showModal({
      title: '输入餐食名称',
      editable: true,
      placeholderText: '请输入餐食名称',
      success: (res) => {
        if (res.confirm && res.content) {
          // 基于名称生成基础数据
          const manualResult = {
            foodName: res.content,
            ingredients: [res.content],
            calories: 300,
            protein: 20,
            fat: 10,
            carbs: 35,
            fiber: 3,
            confidence: 0.3,
            healthAdvice: '已手动输入，建议补充详细营养成分信息。'
          }
          
          const ingredientsText = manualResult.ingredients.join('、')
          
          this.setData({
            recognitionResult: manualResult,
            ingredientsText: ingredientsText,
            confidencePercent: 30,
            healthAdviceList: parseHealthAdvice(manualResult.healthAdvice),
            loading: false
          })
        }
      }
    })
  },

  // 保存记录
  async saveRecord() {
    if (!this.data.recognitionResult) {
      return
    }

    wx.showLoading({
      title: '保存中...'
    })

    try {
      const userInfo = app.getUserInfo()
      const record = {
        userId: userInfo?.userId || 'guest',
        mealType: this.getMealType(),
        ...this.data.recognitionResult,
        recordTime: new Date().toISOString()
      }
      record.imageUrl = this.data.imagePath || record.imageUrl

      await api.recordApi.saveRecord(record)

      // 异步更新用户画像（不阻塞保存流程）
      const userId = userInfo ? userInfo.userId : null
      if (userId) {
        // 延迟分析，避免阻塞UI
        setTimeout(() => {
          ProfileAnalyzer.fullAnalysis(userId).catch(err => {
            console.warn('用户画像分析失败:', err)
          })
        }, 500)
      }

      wx.hideLoading()
      wx.showToast({
        title: '保存成功',
        icon: 'success'
      })

      setTimeout(() => wx.switchTab({ url: '/pages/recommendation/recommendation' }), 1200)

    } catch (_) {
      wx.hideLoading()
      wx.showToast({ title: '保存失败', icon: 'none' })
    }
  },

  // 获取餐食类型（根据时间判断）
  getMealType() {
    const hour = new Date().getHours()
    if (hour >= 6 && hour < 10) {
      return '早餐'
    } else if (hour >= 10 && hour < 14) {
      return '午餐'
    } else if (hour >= 14 && hour < 18) {
      return '加餐'
    } else {
      return '晚餐'
    }
  },

})
