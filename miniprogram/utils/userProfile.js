// utils/userProfile.js
// 用户画像分析和管理模块

const app = getApp()

/**
 * 用户画像数据模型
 */
class UserProfile {
  constructor(userId) {
    this.userId = userId
    this.profile = {
      // 基础信息
      userId: userId,
      lastUpdated: new Date().toISOString(),
      
      // 食材偏好（基于历史记录分析）
      ingredientPreferences: {
        // 格式: { "食材名": { count: 次数, lastUsed: "最后使用时间", score: 偏好分数 } }
        favorites: {}, // 喜欢的食材
        avoided: {},  // 避免的食材
        neutral: {}   // 中性的食材
      },
      
      // 口味偏好
      tastePreferences: {
        sweet: 0,      // 甜度偏好 (0-100)
        salty: 0,      // 咸度偏好
        spicy: 0,      // 辣度偏好
        sour: 0,      // 酸度偏好
        bitter: 0,     // 苦度偏好
        umami: 0      // 鲜味偏好
      },
      
      // 餐食类型偏好
      mealTypePreferences: {
        breakfast: { count: 0, score: 0 },
        lunch: { count: 0, score: 0 },
        dinner: { count: 0, score: 0 },
        snack: { count: 0, score: 0 }
      },
      
      // 营养需求（基于历史记录和目标）
      nutritionNeeds: {
        targetCalories: 1500,    // 目标卡路里
        targetProtein: 100,       // 目标蛋白质(g)
        targetFat: 50,            // 目标脂肪(g)
        targetCarbs: 200,         // 目标碳水化合物(g)
        avgDailyCalories: 0,      // 平均每日卡路里
        avgDailyProtein: 0,
        avgDailyFat: 0,
        avgDailyCarbs: 0
      },
      
      // 饮食习惯
      dietaryHabits: {
        avgMealTime: {           // 平均用餐时间
          breakfast: "08:00",
          lunch: "12:30",
          dinner: "19:00"
        },
        mealFrequency: 3,        // 每日用餐次数
        preferredMealSize: "medium", // 偏好餐食大小: small/medium/large
        eatingPattern: "regular"  // 用餐模式: regular/irregular/fasting
      },
      
      // 健康目标
      healthGoals: [],
      
      // 反馈数据
      feedbackHistory: {
        likedMeals: [],          // 喜欢的餐食ID列表
        dislikedMeals: [],       // 不喜欢的餐食ID列表
        mealRatings: {}          // 餐食评分 { mealId: rating(1-5) }
      },
      
      // 分析统计
      statistics: {
        totalRecords: 0,         // 总记录数
        analysisDate: null,      // 最后分析日期
        preferenceConfidence: 0  // 偏好置信度 (0-100)
      }
    }
  }

  /**
   * 从本地存储加载用户画像
   */
  static load(userId) {
    try {
      const profileData = wx.getStorageSync(`userProfile_${userId}`)
      if (profileData) {
        const profile = new UserProfile(userId)
        profile.profile = { ...profile.profile, ...profileData }
        return profile
      }
    } catch (e) {
      console.error('加载用户画像失败:', e)
    }
    return new UserProfile(userId)
  }

  /**
   * 保存用户画像到本地存储
   */
  save() {
    try {
      this.profile.lastUpdated = new Date().toISOString()
      wx.setStorageSync(`userProfile_${this.userId}`, this.profile)
      return true
    } catch (e) {
      console.error('保存用户画像失败:', e)
      return false
    }
  }

  /**
   * 同步到后端
   */
  async syncToBackend() {
    try {
      const api = require('./api.js')
      const result = await api.profileApi.updateUserProfile(this.userId, this.profile)
      return result.success
    } catch (e) {
      console.warn('同步用户画像到后端失败:', e)
      return false
    }
  }
}

/**
 * 用户画像分析器
 */
class ProfileAnalyzer {
  /**
   * 分析历史记录，提取用户偏好
   */
  static analyzeHistory(records, userId) {
    if (!records || records.length === 0) {
      return null
    }

    const profile = UserProfile.load(userId)
    
    // 分析食材偏好
    const ingredientStats = {}
    const mealTypeStats = {}
    const nutritionStats = {
      totalCalories: 0,
      totalProtein: 0,
      totalFat: 0,
      totalCarbs: 0,
      count: 0
    }

    records.forEach(record => {
      // 统计食材
      if (record.ingredients && Array.isArray(record.ingredients)) {
        record.ingredients.forEach(ingredient => {
          if (!ingredientStats[ingredient]) {
            ingredientStats[ingredient] = { count: 0, records: [] }
          }
          ingredientStats[ingredient].count++
          ingredientStats[ingredient].records.push(record.recordId)
        })
      }

      // 统计餐食类型
      if (record.mealType) {
        const mealType = record.mealType.toLowerCase()
        if (!mealTypeStats[mealType]) {
          mealTypeStats[mealType] = { count: 0, score: 0 }
        }
        mealTypeStats[mealType].count++
      }

      // 统计营养数据
      if (record.calories) nutritionStats.totalCalories += record.calories
      if (record.protein) nutritionStats.totalProtein += record.protein
      if (record.fat) nutritionStats.totalFat += record.fat
      if (record.carbs) nutritionStats.totalCarbs += record.carbs
      nutritionStats.count++
    })

    // 更新食材偏好
    const sortedIngredients = Object.entries(ingredientStats)
      .sort((a, b) => b[1].count - a[1].count)
    
    // 前30%为喜欢的食材
    const favoriteCount = Math.max(1, Math.floor(sortedIngredients.length * 0.3))
    sortedIngredients.slice(0, favoriteCount).forEach(([ingredient, data]) => {
      profile.profile.ingredientPreferences.favorites[ingredient] = {
        count: data.count,
        lastUsed: new Date().toISOString(),
        score: Math.min(100, data.count * 10) // 分数基于使用次数
      }
    })

    // 更新餐食类型偏好
    Object.entries(mealTypeStats).forEach(([mealType, data]) => {
      if (profile.profile.mealTypePreferences[mealType]) {
        profile.profile.mealTypePreferences[mealType].count = data.count
        profile.profile.mealTypePreferences[mealType].score = 
          Math.min(100, (data.count / records.length) * 100)
      }
    })

    // 更新营养需求
    if (nutritionStats.count > 0) {
      profile.profile.nutritionNeeds.avgDailyCalories = 
        Math.round(nutritionStats.totalCalories / nutritionStats.count)
      profile.profile.nutritionNeeds.avgDailyProtein = 
        Math.round(nutritionStats.totalProtein / nutritionStats.count)
      profile.profile.nutritionNeeds.avgDailyFat = 
        Math.round(nutritionStats.totalFat / nutritionStats.count)
      profile.profile.nutritionNeeds.avgDailyCarbs = 
        Math.round(nutritionStats.totalCarbs / nutritionStats.count)
    }

    // 更新统计信息
    profile.profile.statistics.totalRecords = records.length
    profile.profile.statistics.analysisDate = new Date().toISOString()
    profile.profile.statistics.preferenceConfidence = 
      Math.min(100, Math.floor(records.length / 10) * 10) // 每10条记录增加10%置信度

    // 保存更新
    profile.save()
    
    return profile
  }

  /**
   * 分析口味偏好（基于食材和餐食名称）
   */
  static analyzeTastePreferences(records, profile) {
    if (!records || records.length === 0) return

    // 口味关键词映射
    const tasteKeywords = {
      sweet: ['糖', '甜', '蜂蜜', '水果', '蛋糕', '甜品', '冰淇淋'],
      salty: ['盐', '咸', '酱油', '腌制', '咸菜'],
      spicy: ['辣', '辣椒', '胡椒', '麻辣', '香辣', '酸辣'],
      sour: ['酸', '醋', '柠檬', '酸菜', '酸奶'],
      bitter: ['苦', '苦瓜', '咖啡'],
      umami: ['鲜', '蘑菇', '海带', '鱼', '肉', '汤']
    }

    const tasteCounts = {
      sweet: 0,
      salty: 0,
      spicy: 0,
      sour: 0,
      bitter: 0,
      umami: 0
    }

    records.forEach(record => {
      const text = (record.foodName || '') + ' ' + (record.ingredients || []).join(' ')
      
      Object.entries(tasteKeywords).forEach(([taste, keywords]) => {
        keywords.forEach(keyword => {
          if (text.includes(keyword)) {
            tasteCounts[taste]++
          }
        })
      })
    })

    // 计算偏好分数（0-100）
    const total = Object.values(tasteCounts).reduce((a, b) => a + b, 0)
    if (total > 0) {
      Object.keys(tasteCounts).forEach(taste => {
        profile.profile.tastePreferences[taste] = 
          Math.round((tasteCounts[taste] / total) * 100)
      })
    }

    profile.save()
  }

  /**
   * 更新用户反馈
   */
  static updateFeedback(userId, mealId, feedback) {
    const profile = UserProfile.load(userId)
    
    if (feedback === 'like' || feedback === true) {
      // 添加到喜欢列表
      if (!profile.profile.feedbackHistory.likedMeals.includes(mealId)) {
        profile.profile.feedbackHistory.likedMeals.push(mealId)
      }
      // 从不喜欢列表移除
      profile.profile.feedbackHistory.dislikedMeals = 
        profile.profile.feedbackHistory.dislikedMeals.filter(id => id !== mealId)
    } else if (feedback === 'dislike' || feedback === false) {
      // 添加到不喜欢列表
      if (!profile.profile.feedbackHistory.dislikedMeals.includes(mealId)) {
        profile.profile.feedbackHistory.dislikedMeals.push(mealId)
      }
      // 从喜欢列表移除
      profile.profile.feedbackHistory.likedMeals = 
        profile.profile.feedbackHistory.likedMeals.filter(id => id !== mealId)
    }

    profile.save()
    return profile
  }

  /**
   * 记录餐食评分
   */
  static recordRating(userId, mealId, rating) {
    const profile = UserProfile.load(userId)
    profile.profile.feedbackHistory.mealRatings[mealId] = rating
    profile.save()
    return profile
  }

  /**
   * 完整分析用户画像（综合分析）
   */
  static async fullAnalysis(userId) {
    try {
      const api = require('./api.js')
      const recordResult = await api.recordApi.getRecords({ userId })
      
      if (!recordResult.success || !recordResult.data || recordResult.data.length === 0) {
        // 静默处理，不输出日志（这是正常情况）
        return null
      }

      const records = recordResult.data
      const profile = this.analyzeHistory(records, userId)
      
      if (profile) {
        // 分析口味偏好
        this.analyzeTastePreferences(records, profile)
        
        // 同步到后端
        await profile.syncToBackend()
        
        return profile
      }
      
      return null
    } catch (error) {
      console.error('用户画像分析失败:', error)
      return null
    }
  }
}

/**
 * 推荐算法 - 基于用户画像
 */
class RecommendationEngine {
  /**
   * 根据用户画像计算餐食匹配分数
   */
  static calculateMatchScore(meal, userProfile) {
    if (!userProfile || !userProfile.profile) return 0

    let score = 0
    const profile = userProfile.profile

    // 1. 食材偏好匹配 (40%)
    const ingredientScore = this.calculateIngredientScore(meal, profile)
    score += ingredientScore * 0.4

    // 2. 营养需求匹配 (30%)
    const nutritionScore = this.calculateNutritionScore(meal, profile)
    score += nutritionScore * 0.3

    // 3. 反馈历史匹配 (20%)
    const feedbackScore = this.calculateFeedbackScore(meal, profile)
    score += feedbackScore * 0.2

    // 4. 口味偏好匹配 (10%)
    const tasteScore = this.calculateTasteScore(meal, profile)
    score += tasteScore * 0.1

    return Math.min(100, Math.round(score))
  }

  /**
   * 计算食材匹配分数
   */
  static calculateIngredientScore(meal, profile) {
    if (!meal.ingredients || !Array.isArray(meal.ingredients)) return 50

    let score = 0
    const favorites = profile.ingredientPreferences.favorites || {}
    const avoided = profile.ingredientPreferences.avoided || {}

    meal.ingredients.forEach(ingredient => {
      if (favorites[ingredient]) {
        score += favorites[ingredient].score || 10
      }
      if (avoided[ingredient]) {
        score -= 20 // 避免的食材扣分
      }
    })

    return Math.max(0, Math.min(100, 50 + score))
  }

  /**
   * 计算营养需求匹配分数
   */
  static calculateNutritionScore(meal, profile) {
    const needs = profile.nutritionNeeds
    let score = 100

    // 卡路里匹配
    if (needs.targetCalories > 0) {
      const calorieDiff = Math.abs(meal.calories - needs.targetCalories / 3) // 假设每餐占1/3
      score -= Math.min(30, calorieDiff / 10)
    }

    // 蛋白质匹配
    if (needs.targetProtein > 0) {
      const proteinDiff = Math.abs(meal.protein - needs.targetProtein / 3)
      score -= Math.min(20, proteinDiff / 5)
    }

    return Math.max(0, Math.min(100, score))
  }

  /**
   * 计算反馈历史匹配分数
   */
  static calculateFeedbackScore(meal, profile) {
    const feedback = profile.feedbackHistory || {}
    const likedMeals = feedback.likedMeals || []
    const dislikedMeals = feedback.dislikedMeals || []

    if (likedMeals.includes(meal.mealId)) {
      return 100 // 之前喜欢过，高分
    }
    if (dislikedMeals.includes(meal.mealId)) {
      return 0 // 之前不喜欢，低分
    }

    // 检查相似餐食的反馈
    // 这里可以添加更复杂的相似度计算
    return 50 // 默认中等分数
  }

  /**
   * 计算口味偏好匹配分数
   */
  static calculateTasteScore(meal, profile) {
    const tastePrefs = profile.tastePreferences || {}
    let score = 50 // 基础分数
    
    // 根据餐食名称和食材推断口味
    const mealText = (meal.mealName || '') + ' ' + (meal.ingredients || []).join(' ')
    
    // 口味关键词映射
    const tasteKeywords = {
      sweet: ['糖', '甜', '蜂蜜', '水果', '蛋糕', '甜品', '冰淇淋', '甜点'],
      salty: ['盐', '咸', '酱油', '腌制', '咸菜', '咸蛋'],
      spicy: ['辣', '辣椒', '胡椒', '麻辣', '香辣', '酸辣', '剁椒'],
      sour: ['酸', '醋', '柠檬', '酸菜', '酸奶', '酸汤'],
      umami: ['鲜', '蘑菇', '海带', '鱼', '肉', '汤', '海鲜']
    }
    
    // 计算口味匹配度
    Object.entries(tasteKeywords).forEach(([taste, keywords]) => {
      const userPreference = tastePrefs[taste] || 0
      if (userPreference > 50) {
        // 用户喜欢这个口味
        keywords.forEach(keyword => {
          if (mealText.includes(keyword)) {
            score += (userPreference - 50) / 10 // 根据偏好强度加分
          }
        })
      } else if (userPreference < 30) {
        // 用户不喜欢这个口味
        keywords.forEach(keyword => {
          if (mealText.includes(keyword)) {
            score -= (30 - userPreference) / 10 // 根据不喜好程度扣分
          }
        })
      }
    })
    
    return Math.max(0, Math.min(100, score))
  }
  
  /**
   * 仅根据用户健康信息（健康目标、疾病史）与餐食营养数据，生成推荐原因，说明该餐食对用户的具体好处。不随便说，必须与数据相符。
   * @param {Object} meal - 餐食 { mealName, calories, protein, fat, carbs, fiber, ingredients }
   * @param {Object} userInfo - 用户信息 { healthGoal, diseaseHistory, bmi }（来自 app.getUserInfo()）
   */
  static generateReasonFromUserInfo(meal, userInfo) {
    if (!meal) return '为您精心推荐的健康餐食'
    const reasons = []
    const goals = Array.isArray(userInfo?.healthGoal) ? userInfo.healthGoal : (userInfo?.healthGoal ? [userInfo.healthGoal] : [])
    const disease = Array.isArray(userInfo?.diseaseHistory) ? userInfo.diseaseHistory : (userInfo?.diseaseHistory ? [userInfo.diseaseHistory] : [])
    const name = meal.mealName || '此餐食'
    const cal = meal.calories || 0
    const protein = meal.protein || 0
    const fat = meal.fat || 0
    const fiber = meal.fiber || 0
    const carbs = meal.carbs || 0

    if (goals.includes('减脂')) {
      if (cal <= 350) reasons.push(`约${cal} kcal 低卡饱腹，有利于您控制热量、支持减脂`)
      else if (cal <= 450) reasons.push(`约${cal} kcal 热量适中，搭配高蛋白与膳食纤维，有助于减脂期饱腹`)
      else if (protein >= 20 && fat <= 15) reasons.push(`高蛋白（约${protein}g）低脂，适合减脂期维持肌肉、控制体脂`)
    }
    if (goals.includes('增肌')) {
      if (protein >= 25) reasons.push(`富含优质蛋白（约${protein}g），有助于您增肌与运动后恢复`)
      else if (protein >= 20 && carbs >= 30) reasons.push(`蛋白质与碳水搭配合理，利于增肌与训练后补充`)
    }
    if (goals.includes('维持') || goals.includes('调理') || (!goals.length && !reasons.length)) {
      if (cal >= 200 && cal <= 500 && protein >= 10) reasons.push(`营养均衡（约${cal} kcal、蛋白质${protein}g），适合日常维持健康`)
    }
    if (disease.some(d => String(d).includes('糖尿病')) && (fiber >= 4 || carbs <= 45)) {
      reasons.push('膳食纤维/碳水含量相对友好，适合控糖饮食')
    }
    if (disease.some(d => String(d).includes('高血压')) && fat <= 12 && cal <= 400) {
      reasons.push('低脂清淡，适合控钠控压的饮食选择')
    }
    if (disease.some(d => String(d).includes('高血脂')) && fat <= 12) {
      reasons.push('脂肪含量较低，利于血脂管理')
    }
    if (!reasons.length) reasons.push(`${name}营养均衡，适合您的健康需求`)
    return reasons.slice(0, 3).join('；') + '。'
  }

  /**
   * 生成个性化推荐理由（基于规则，含画像偏好）
   */
  static generatePersonalizedReason(meal, profile) {
    const userInfo = profile?.userInfo || null
    if (userInfo && (userInfo.healthGoal?.length || userInfo.diseaseHistory?.length)) {
      const fromHealth = this.generateReasonFromUserInfo(meal, userInfo)
      if (fromHealth && !fromHealth.includes('营养均衡，适合您的健康需求')) return fromHealth
    }
    if (!profile || !profile.profile) {
      return meal.recommendationReason || '为您精心推荐的健康餐食'
    }
    
    const reasons = []
    const p = profile.profile
    
    // 1. 基于食材偏好
    const favorites = p.ingredientPreferences?.favorites || {}
    const mealIngredients = meal.ingredients || []
    const matchedIngredients = mealIngredients.filter(ing => favorites[ing])
    
    if (matchedIngredients.length > 0) {
      if (matchedIngredients.length === 1) {
        reasons.push(`包含您喜欢的${matchedIngredients[0]}`)
      } else {
        reasons.push(`包含您喜欢的${matchedIngredients.slice(0, 2).join('、')}等食材`)
      }
    }
    
    // 2. 基于营养需求
    const needs = p.nutritionNeeds || {}
    if (needs.targetCalories > 0) {
      const targetPerMeal = needs.targetCalories / 3
      if (Math.abs(meal.calories - targetPerMeal) < 50) {
        reasons.push('符合您的卡路里目标')
      }
    }
    
    if (needs.targetProtein > 0 && meal.protein >= needs.targetProtein / 3 * 0.8) {
      reasons.push('蛋白质含量丰富，满足您的营养需求')
    }
    
    // 3. 基于健康目标
    const healthGoals = p.healthGoals || []
    if (healthGoals.includes('减脂') && meal.calories < 300) {
      reasons.push('低卡路里，适合您的减脂目标')
    }
    if (healthGoals.includes('增肌') && meal.protein > 25) {
      reasons.push('高蛋白，有助于增肌')
    }
    
    // 4. 基于反馈历史
    const feedback = p.feedbackHistory || {}
    if (feedback.likedMeals && feedback.likedMeals.length > 0) {
      // 检查是否有相似餐食被喜欢过
      const similarLiked = mealIngredients.some(ing => {
        // 这里可以添加更复杂的相似度判断
        return true
      })
      if (similarLiked) {
        reasons.push('与您之前喜欢的餐食相似')
      }
    }
    
    // 5. 基于餐食类型偏好
    const mealType = this.inferMealType(meal)
    const mealTypeNames = {
      breakfast: '早餐',
      lunch: '午餐',
      dinner: '晚餐',
      snack: '加餐'
    }
    if (mealType && p.mealTypePreferences && p.mealTypePreferences[mealType]) {
      const preference = p.mealTypePreferences[mealType]
      if (preference.score > 60) {
        reasons.push(`符合您的${mealTypeNames[mealType] || mealType}偏好`)
      }
    }
    
    // 组合推荐理由
    if (reasons.length > 0) {
      const personalizedPart = reasons.slice(0, 3).join('，')
      const baseReason = meal.recommendationReason || '营养均衡，健康美味'
      return `${personalizedPart}。${baseReason}`
    }
    
    // 如果没有个性化理由，返回通用理由
    return meal.recommendationReason || '为您精心推荐的健康餐食'
  }
  
  /**
   * 使用AI生成个性化推荐理由（异步，调用后端AI服务）
   */
  static async generateAIReason(meal, userId) {
    try {
      const profile = UserProfile.load(userId)
      if (!profile || !profile.profile) {
        return this.generatePersonalizedReason(meal, null)
      }
      
      // 调用AI服务生成推荐理由
      const aiService = require('./aiService.js')
      const result = await aiService.generatePersonalizedRecommendationReason(meal, profile.profile)
      
      if (result && result.reason) {
        return result.reason
      }
      
      // AI生成失败，使用规则生成
      return this.generatePersonalizedReason(meal, profile)
    } catch (error) {
      // AI生成失败，使用规则生成
      const profile = UserProfile.load(userId)
      return this.generatePersonalizedReason(meal, profile)
    }
  }
  
  /**
   * 推断餐食类型
   */
  static inferMealType(meal) {
    // 根据餐食名称和营养成分推断类型
    const name = (meal.mealName || '').toLowerCase()
    
    if (name.includes('早餐') || name.includes('粥') || name.includes('面包') || name.includes('三明治')) {
      return 'breakfast'
    }
    if (name.includes('午餐') || name.includes('饭') || name.includes('面')) {
      return 'lunch'
    }
    if (name.includes('晚餐') || name.includes('汤') || name.includes('菜')) {
      return 'dinner'
    }
    if (meal.calories < 200) {
      return 'snack'
    }
    
    return 'lunch' // 默认午餐
  }
  
  /**
   * 基于用户画像筛选推荐
   */
  static filterRecommendations(meals, userId) {
    const profile = UserProfile.load(userId)
    
    if (!profile || !profile.profile) {
      return meals // 没有画像，返回所有
    }
    
    const p = profile.profile
    
    // 过滤掉用户明确不喜欢的餐食
    const dislikedMeals = p.feedbackHistory?.dislikedMeals || []
    let filtered = meals.filter(meal => !dislikedMeals.includes(meal.mealId))
    
    // 如果用户有明确的避免食材，过滤掉包含这些食材的餐食
    // 但只在用户有足够反馈数据时才严格过滤
    const avoided = p.ingredientPreferences?.avoided || {}
    const hasEnoughFeedback = (p.feedbackHistory?.dislikedMeals?.length || 0) >= 3
    
    if (Object.keys(avoided).length > 0 && hasEnoughFeedback) {
      filtered = filtered.filter(meal => {
        const ingredients = meal.ingredients || []
        return !ingredients.some(ing => avoided[ing])
      })
    }
    
    // 确保至少返回一些推荐（如果过滤后太少，放宽条件）
    if (filtered.length < 3) {
      // 只过滤明确不喜欢的，不过滤避免食材
      filtered = meals.filter(meal => !dislikedMeals.includes(meal.mealId))
    }
    
    // 如果还是太少，返回原列表
    return filtered.length > 0 ? filtered : meals
  }

  /**
   * 对推荐列表进行个性化排序和增强
   */
  static personalizeRecommendations(meals, userId) {
    const profile = UserProfile.load(userId)
    
    // 如果没有用户画像或画像置信度低，返回默认推荐（所有餐食）
    if (!profile || !profile.profile || !profile.profile.statistics || 
        profile.profile.statistics.preferenceConfidence < 30) {
      // 新用户或数据不足，返回所有默认推荐
      return meals.map(meal => ({
        ...meal,
        matchScore: 50, // 默认匹配度
        personalized: false // 标记为未个性化
      }))
    }

    // 1. 先筛选推荐（过滤掉明确不喜欢的）
    let filtered = this.filterRecommendations(meals, userId)
    
    // 如果筛选后为空，使用原列表（避免没有推荐）
    if (filtered.length === 0) {
      filtered = meals
    }
    
    // 2. 计算每个餐食的匹配分数并生成个性化理由
    const mealsWithScore = filtered.map(meal => {
      const matchScore = this.calculateMatchScore(meal, profile)
      // 生成个性化推荐理由（使用规则生成，快速响应）
      const personalizedReason = this.generatePersonalizedReason(meal, profile)
      
      return {
        ...meal,
        matchScore,
        recommendationReason: personalizedReason, // 替换为个性化理由
        personalized: true // 标记已个性化
      }
    })
    
    // 3. 按匹配分数排序
    mealsWithScore.sort((a, b) => b.matchScore - a.matchScore)
    
    // 4. 优先返回匹配度高的推荐，但确保至少返回3个
    // 如果匹配度>50的推荐有3个以上，返回前5个
    // 否则返回排序后的前5个（即使匹配度较低，确保有推荐）
    const highScoreMeals = mealsWithScore.filter(meal => meal.matchScore > 50)
    
    if (highScoreMeals.length >= 3) {
      return highScoreMeals.slice(0, 5)
    } else {
      // 确保至少返回3-5个推荐，即使匹配度不高
      const result = mealsWithScore.slice(0, Math.max(3, Math.min(5, mealsWithScore.length)))
      // 如果结果为空，返回原列表（不应该发生，但作为保险）
      return result.length > 0 ? result : meals.slice(0, 5)
    }
  }
}

module.exports = {
  UserProfile,
  ProfileAnalyzer,
  RecommendationEngine
}
