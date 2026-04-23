// pages/recommendation/recommendation.js
const api = require('../../utils/api.js')
const { ProfileAnalyzer, RecommendationEngine } = require('../../utils/userProfile.js')
const { getMealImagePath } = require('../../utils/mealImages.js')
const app = getApp()

const MEAL_PLACEHOLDER_IMAGE = '/images/餐食.png'
// 本地餐食图（多张轮换）；未配置真实图时使用
const LOCAL_MEAL_IMAGES = ['/images/图一.png', '/images/图二.png', '/images/图三.png', '/images/餐食.png']
function getLocalMealImageUrl(mealName) {
  const name = (mealName || '').toString().trim()
  let hash = 0
  for (let i = 0; i < name.length; i++) hash = ((hash << 5) - hash) + name.charCodeAt(i) | 0
  const index = Math.abs(hash) % LOCAL_MEAL_IMAGES.length
  return LOCAL_MEAL_IMAGES[index]
}
/**
 * 方案 A：图片与餐食信息绑定
 * 1. 优先后端返回的 imageUrl（同接口一次性拿到，保证一一对应）
 * 2. 缺失时按 mealName 从前端映射表获取（方案 B 兜底）
 * 3. 最后用本地占位图
 */
function resolveMealImageUrl(mealName, backendUrl) {
  if (backendUrl && typeof backendUrl === 'string' && backendUrl.startsWith('http')) return backendUrl
  return getMealImagePath(mealName) || getLocalMealImageUrl(mealName)
}
// 将接口返回的 result 转成页面用的 meals（每条餐食都解析 imageUrl，保证图文一一对应）
function processResultToMeals(result) {
  if (!result || !result.success || !result.data || !Array.isArray(result.data) || result.data.length === 0) return null
  const userInfo = app.getUserInfo()
  return result.data.map(meal => {
    const ingredients = meal.ingredients && Array.isArray(meal.ingredients) ? meal.ingredients : (meal.ingredients ? [meal.ingredients] : [])
    const nameForImage = meal.mealName || meal.foodName || ''
    let imageUrl = resolveMealImageUrl(nameForImage, meal.imageUrl)
    const reason = userInfo
      ? RecommendationEngine.generateReasonFromUserInfo(
          { ...meal, ingredients, calories: meal.calories || 0, protein: meal.protein || 0, fat: meal.fat || 0, carbs: meal.carbs || 0, fiber: meal.fiber || 0 },
          userInfo
        )
      : (meal.recommendationReason || '为您精心推荐的健康餐食')
    return {
      ...meal,
      ingredients,
      ingredientsText: ingredients.join('、'),
      calories: meal.calories || 0,
      protein: meal.protein || 0,
      fat: meal.fat || 0,
      carbs: meal.carbs || 0,
      fiber: meal.fiber || 0,
      recommendationReason: reason,
      imageLoadError: false,
      imageRetryCount: 0,
      imageUrl,
      imageLoading: true,
      matchScore: meal.matchScore || 0,
      isLiked: false,
      isDisliked: false
    }
  })
}

const LOGO_ANIM_MS = 1600   // Logo 动效 1.6s，与 WXSS 一致；无额外静止停留，动画结束即联动淡出
const SPLASH_MIN_MS = 2000  // 总展示不低于 2s（谁慢等谁），动画 1.6s 结束后若已满 2s 直接淡出
const SPLASH_MAX_MS = 3200  // 最多展示 3.2s，数据/资源慢则等后再淡出
const SPLASH_FADE_MS = 350  // 过渡 350ms，利落且柔和

// 根据当前时间返回餐段：breakfast=早餐, lunch=午餐, dinner=晚餐
function getMealPeriod() {
  const hour = new Date().getHours()
  if (hour >= 5 && hour < 10) return 'breakfast'
  if (hour >= 10 && hour < 14) return 'lunch'
  if (hour >= 17 && hour < 21) return 'dinner'
  return 'lunch' // 默认午餐
}

// 根据用户疾病史过滤不适宜餐食：糖尿病不推高糖（单餐碳水>55g），高血压不推高钠
function filterMealsByDisease(meals, userInfo) {
  if (!meals || !Array.isArray(meals) || meals.length === 0) return meals
  const disease = Array.isArray(userInfo?.diseaseHistory) ? userInfo.diseaseHistory : (userInfo?.diseaseHistory ? [userInfo.diseaseHistory] : [])
  if (!disease.length) return meals
  const hasDiabetes = disease.some(d => String(d).indexOf('糖尿病') !== -1)
  const hasHypertension = disease.some(d => String(d).indexOf('高血压') !== -1)
  const filtered = meals.filter(meal => {
    const carbs = meal.carbs != null ? meal.carbs : 0
    const tags = meal.tags || []
    const suitable = meal.suitableFor || []
    const tagsStr = tags.concat(suitable).join(' ')
    if (hasDiabetes && (carbs > 55 || tagsStr.indexOf('高糖') !== -1)) return false
    if (hasHypertension && (tagsStr.indexOf('高钠') !== -1 || tagsStr.indexOf('高盐') !== -1)) return false
    return true
  })
  return filtered.length > 0 ? filtered : meals
}

Page({
  data: {
    meals: [],
    currentIndex: 0,
    loading: true,
    contentReady: false,
    splashHidden: false,
    splashExit: false,
    firstMealImageLoaded: false,
    currentMealPeriod: ''  // 当前列表对应的时段，时段变化时重新拉取
  },

  onLoad() {
    this._splashStart = Date.now()
    const tabBar = this.getTabBar && this.getTabBar()
    if (!app.globalData.isColdStart) {
      this.setData({ splashHidden: true })
      if (tabBar) tabBar.setData({ tabBarHidden: false })
    } else {
      if (tabBar) tabBar.setData({ tabBarHidden: true })
      this._splashFallbackTimer = setTimeout(() => this._maybeHideSplash(), SPLASH_MAX_MS)
    }
    this.loadRecommendations()
  },

  _maybeHideSplash() {
    if (this.data.splashHidden) return
    const elapsed = Date.now() - this._splashStart
    const dataReady = (this.data.meals && this.data.meals.length > 0) || !this.data.loading
    // 满 2s 且数据就绪即淡出，不强制等首图（首图可能不触发 load），避免启动层一直不消失
    const canHide = elapsed >= SPLASH_MIN_MS && dataReady
    if (elapsed >= SPLASH_MAX_MS || canHide) {
      if (this._splashFallbackTimer) {
        clearTimeout(this._splashFallbackTimer)
        this._splashFallbackTimer = null
      }
      this.setData({ splashExit: true, contentReady: true })
      const t = setTimeout(() => {
        this.setData({ splashHidden: true, splashExit: false })
        app.globalData.isColdStart = false
        const bar = this.getTabBar && this.getTabBar()
        if (bar) bar.setData({ tabBarHidden: false })
      }, SPLASH_FADE_MS)
      this._splashHideTimer = t
      return
    }
    if (dataReady && elapsed < SPLASH_MIN_MS) {
      this._splashHideTimer = setTimeout(() => this._maybeHideSplash(), SPLASH_MIN_MS - elapsed)
    }
  },

  onShow() {
    const hasMeals = this.data.meals && this.data.meals.length > 0
    if (hasMeals) {
      this.setData({ contentReady: true, splashHidden: true })
    }
    const nowPeriod = getMealPeriod()
    if (!hasMeals) {
      this.loadRecommendations()
    } else if (this.data.currentMealPeriod !== nowPeriod) {
      this.setData({ meals: [], currentIndex: 0, currentMealPeriod: nowPeriod })
      this.loadRecommendations()
    }
    // 未完善个人信息时，延迟约 4.5～5s 再弹「请完善个人信息」，先让用户看清界面，更协调
    const userInfo = app.getUserInfo()
    if (!userInfo && !app.globalData.hasShownCompleteProfileModal) {
      if (this._profileModalTimer) clearTimeout(this._profileModalTimer)
      this._profileModalTimer = setTimeout(() => {
        this._profileModalTimer = null
        if (app.globalData.hasShownCompleteProfileModal) return
        app.globalData.hasShownCompleteProfileModal = true
        wx.showModal({
          title: '请完善个人信息',
          content: '完善个人信息后可获得更好的推荐与健康建议。',
          confirmText: '去完善',
          cancelText: '稍后',
          success: (res) => {
            if (res.confirm) wx.navigateTo({ url: '/pages/profile/edit/edit' })
          }
        })
      }, 4800)
    }
  },

  onUnload() {
    if (this._profileModalTimer) clearTimeout(this._profileModalTimer)
    if (this._splashFallbackTimer) clearTimeout(this._splashFallbackTimer)
    if (this._splashHideTimer) clearTimeout(this._splashHideTimer)
  },

  async loadRecommendations() {
    const mealPeriod = getMealPeriod()
    if (this.data.meals && this.data.meals.length > 0 && this.data.currentMealPeriod === mealPeriod) return
    this.setData({ loading: true })
    try {
      const userInfo = app.getUserInfo()
      const userId = userInfo ? userInfo.userId : null

      if (userId) {
        ProfileAnalyzer.fullAnalysis(userId).catch(() => {})
      }

      const result = await api.recommendationApi.getRecommendations({ userId, mealPeriod })

      if (result && result.success && result.data && Array.isArray(result.data) && result.data.length > 0) {
        let meals = processResultToMeals(result)
        meals = filterMealsByDisease(meals || [], userInfo)
        if (meals && meals.length > 0) {
          this.setData({ meals, currentIndex: 0, currentMealPeriod: mealPeriod, loading: false, contentReady: true }, () => {
            this._maybeHideSplash()
          })
        } else {
          // 如果处理后为空，重新获取默认推荐
          console.warn('推荐数据为空，重新获取默认推荐')
          const defaultResult = await api.recommendationApi.getMockRecommendations(mealPeriod)
          if (defaultResult && defaultResult.success && defaultResult.data && defaultResult.data.length > 0) {
            const userInfo = app.getUserInfo()
            let defaultMeals = defaultResult.data.map(meal => {
              const ingredients = meal.ingredients || []
              const reason = userInfo ? RecommendationEngine.generateReasonFromUserInfo(meal, userInfo) : (meal.recommendationReason || '为您精心推荐的健康餐食')
              const img = resolveMealImageUrl(meal.mealName, meal.imageUrl)
              return {
                ...meal,
                ingredients,
                ingredientsText: Array.isArray(ingredients) ? ingredients.join('、') : '',
                recommendationReason: reason,
                imageUrl: img,
                imageLoadError: false,
                imageRetryCount: 0,
                imageLoading: true,
                matchScore: 50,
                isLiked: false,
                isDisliked: false
              }
            })
            defaultMeals = filterMealsByDisease(defaultMeals, userInfo)
            this.setData({ meals: defaultMeals, currentIndex: 0, currentMealPeriod: mealPeriod, loading: false, contentReady: true }, () => {
              this._maybeHideSplash()
            })
          } else {
            this.setData({ loading: false }, () => this._maybeHideSplash())
            wx.showToast({ title: '暂无推荐数据', icon: 'none', duration: 2000 })
          }
        }
      } else {
        console.warn('推荐API返回失败，尝试获取默认推荐')
        try {
          const defaultResult = await api.recommendationApi.getMockRecommendations(mealPeriod)
          if (defaultResult && defaultResult.success && defaultResult.data && defaultResult.data.length > 0) {
            const userInfo = app.getUserInfo()
            let defaultMeals = defaultResult.data.map(meal => {
              const ingredients = meal.ingredients || []
              const reason = userInfo ? RecommendationEngine.generateReasonFromUserInfo(meal, userInfo) : (meal.recommendationReason || '为您精心推荐的健康餐食')
              const img = resolveMealImageUrl(meal.mealName, meal.imageUrl)
              return {
                ...meal,
                ingredients,
                ingredientsText: Array.isArray(ingredients) ? ingredients.join('、') : '',
                recommendationReason: reason,
                imageUrl: img,
                imageLoadError: false,
                imageRetryCount: 0,
                imageLoading: true,
                matchScore: 50,
                isLiked: false,
                isDisliked: false
              }
            })
            defaultMeals = filterMealsByDisease(defaultMeals, userInfo)
            this.setData({ meals: defaultMeals, currentIndex: 0, currentMealPeriod: mealPeriod, loading: false, contentReady: true }, () => {
              this._maybeHideSplash()
            })
          } else {
            this.setData({ loading: false }, () => this._maybeHideSplash())
            wx.showToast({ title: '暂无推荐数据', icon: 'none', duration: 2000 })
          }
        } catch (e) {
          this.setData({ loading: false }, () => this._maybeHideSplash())
          wx.showToast({ title: '加载失败', icon: 'none', duration: 2000 })
        }
      }
    } catch (error) {
      this.setData({ loading: false }, () => this._maybeHideSplash())
      wx.showToast({ title: '加载失败', icon: 'none', duration: 2000 })
    }
  },

  onSwiperChange(e) {
    const newIndex = e.detail.current
    this.setData({
      currentIndex: newIndex
    })
  },

  onImageTap() {
    const currentMeal = this.data.meals[this.data.currentIndex]
    if (currentMeal) {
      wx.previewImage({
        urls: [currentMeal.imageUrl],
        current: currentMeal.imageUrl
      })
    }
  },

  // 图片加载成功
  onImageLoad(e) {
    const mealId = e.currentTarget.dataset.mealId
    const mealIndex = this.data.meals.findIndex(m => m.mealId === mealId)
    if (mealIndex === -1) return
    
    const meal = this.data.meals[mealIndex]
    if (!meal) return
    
    // 清除可能存在的加载超时定时器
    if (meal._loadTimeout) {
      clearTimeout(meal._loadTimeout)
      meal._loadTimeout = null
    }
    
    // 清除可能存在的加载超时定时器
    if (meal._loadTimeout) {
      clearTimeout(meal._loadTimeout)
      meal._loadTimeout = null
    }
    
    // 图片加载成功，立即清除错误状态和重试计数
    const updates = {
      [`meals[${mealIndex}].imageLoadError`]: false,
      [`meals[${mealIndex}].imageRetryCount`]: 0,
      [`meals[${mealIndex}].imageLoading`]: false // 加载完成
    }
    if (!this.data.firstMealImageLoaded) {
      updates.firstMealImageLoaded = true
    }
    this.setData(updates, () => {
      if (updates.firstMealImageLoaded) this._maybeHideSplash()
    })
    
    // 调试日志（可选，生产环境可移除）
    // console.log('图片加载成功:', { 
    //   mealId, 
    //   mealName: meal.mealName,
    //   imageUrl: meal.imageUrl 
    // })
  },

  onImageError(e) {
    const mealId = e.currentTarget.dataset.mealId
    const mealIndex = this.data.meals.findIndex(m => m.mealId === mealId)
    if (mealIndex === -1) return

    const meal = this.data.meals[mealIndex]
    if (!meal) return

    if (meal._loadTimeout) {
      clearTimeout(meal._loadTimeout)
      meal._loadTimeout = null
    }

    const url = meal.imageUrl || ''
    const isExternal = url.indexOf('unsplash.com') !== -1 || url.indexOf('picsum.photos') !== -1 || url.indexOf('pexels.com') !== -1
    const localPlaceholder = getLocalMealImageUrl(meal.mealName)

    if (isExternal) {
      this.setData({
        [`meals[${mealIndex}].imageUrl`]: localPlaceholder,
        [`meals[${mealIndex}].imageLoadError`]: false,
        [`meals[${mealIndex}].imageLoading`]: false
      })
      return
    }

    const retryCount = (meal.imageRetryCount || 0) + 1
    const maxRetries = 1

    const updates = {
      [`meals[${mealIndex}].imageRetryCount`]: retryCount,
      [`meals[${mealIndex}].imageLoading`]: false,
      [`meals[${mealIndex}].imageLoadError`]: retryCount > maxRetries
    }
    if (retryCount > maxRetries) {
      updates[`meals[${mealIndex}].imageUrl`] = localPlaceholder
      updates[`meals[${mealIndex}].imageLoadError`] = false
    }
    this.setData(updates)

    if (retryCount <= maxRetries) {
      setTimeout(() => {
        const currentMeal = this.data.meals.find(m => m.mealId === mealId)
        if (currentMeal) this.retryImageLoad(mealId)
      }, 300)
    }
  },

  // 重试加载图片（优化：使用路径更新）
  retryImageLoad(e) {
    // 支持从事件对象或直接传入mealId
    const mealId = e && e.currentTarget ? e.currentTarget.dataset.mealId : e
    if (!mealId) return
    
    const mealIndex = this.data.meals.findIndex(m => m.mealId === mealId)
    if (mealIndex === -1) return
    
    const meal = this.data.meals[mealIndex]
    if (!meal || !meal.imageUrl) return
    
    let imageUrl = meal.imageUrl
    const retryCount = meal.imageRetryCount || 0
    
    // 备选图片源列表（确保与餐食内容匹配）
    const fallbackUrlsByMeal = {
      1: [ // 轻食沙拉
        'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=600&h=600&fit=crop&q=80',
        'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=400&h=400&fit=crop&q=75',
        'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=300&h=300&fit=crop&q=70'
      ],
      2: [ // 全麦三明治
        'https://images.unsplash.com/photo-1528735602780-2552fd46c7af?w=600&h=600&fit=crop&q=80',
        'https://images.unsplash.com/photo-1528735602780-2552fd46c7af?w=400&h=400&fit=crop&q=75',
        'https://images.unsplash.com/photo-1528735602780-2552fd46c7af?w=300&h=300&fit=crop&q=70'
      ],
      3: [ // 蒸蛋配蔬菜
        'https://images.unsplash.com/photo-1505576399279-565b52d4ac71?w=600&h=600&fit=crop&q=80',
        'https://images.unsplash.com/photo-1505576399279-565b52d4ac71?w=400&h=400&fit=crop&q=75',
        'https://images.unsplash.com/photo-1505576399279-565b52d4ac71?w=300&h=300&fit=crop&q=70'
      ],
      4: [ // 糙米饭配清蒸鱼
        'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=600&h=600&fit=crop&q=80',
        'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400&h=400&fit=crop&q=75',
        'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=300&h=300&fit=crop&q=70'
      ],
      5: [ // 水果燕麦粥
        'https://images.unsplash.com/photo-1570197788417-0e82375c9371?w=600&h=600&fit=crop&q=80',
        'https://images.unsplash.com/photo-1570197788417-0e82375c9371?w=400&h=400&fit=crop&q=75',
        'https://images.unsplash.com/photo-1570197788417-0e82375c9371?w=300&h=300&fit=crop&q=70'
      ]
    }
    
    // 根据餐食ID选择对应的备选图片
    const fallbackUrls = fallbackUrlsByMeal[mealId] || []
    const fallbackIndex = Math.min(retryCount - 1, fallbackUrls.length - 1)
    
    if (retryCount <= 3 && fallbackIndex >= 0 && fallbackIndex < fallbackUrls.length) {
      // 使用对应餐食的备选图片源
      imageUrl = fallbackUrls[fallbackIndex]
    } else if (imageUrl.includes('unsplash.com')) {
      // 如果还是 unsplash，尝试更小的尺寸
      const baseUrl = imageUrl.split('?')[0]
      if (retryCount === 1) {
        imageUrl = `${baseUrl}?w=400&h=400&fit=crop&q=75`
      } else if (retryCount === 2) {
        imageUrl = `${baseUrl}?w=300&h=300&fit=crop&q=70`
      }
    }
    
    const timestamp = Date.now()
    imageUrl = imageUrl + (imageUrl.includes('?') ? '&' : '?') + 't=' + timestamp

    // 优化：使用路径更新，只更新需要的字段
    // 重置错误状态，准备重新加载
    this.setData({
      [`meals[${mealIndex}].imageUrl`]: imageUrl,
      [`meals[${mealIndex}].imageLoadError`]: false,
      [`meals[${mealIndex}].imageLoading`]: true, // 标记为正在加载
      [`meals[${mealIndex}].imageRetryCount`]: retryCount
    })
    
    // 设置加载超时（10秒），如果超时仍未加载成功，标记为失败
    // 注意：meal 变量已在上面声明，这里直接使用
    if (meal) {
      // 清除之前的超时定时器（如果存在）
      if (meal._loadTimeout) {
        clearTimeout(meal._loadTimeout)
      }
      
      meal._loadTimeout = setTimeout(() => {
        const currentMeal = this.data.meals.find(m => m.mealId === mealId)
        if (currentMeal && currentMeal.imageLoading) {
          const timeoutMealIndex = this.data.meals.findIndex(m => m.mealId === mealId)
          if (timeoutMealIndex !== -1) {
            this.setData({
              [`meals[${timeoutMealIndex}].imageLoading`]: false,
              [`meals[${timeoutMealIndex}].imageLoadError`]: true
            })
          }
        }
      }, 10000) // 10秒超时
    }
  },

  // 用户反馈：喜欢
  onLikeMeal(e) {
    const mealId = e.currentTarget.dataset.mealId
    const mealIndex = this.data.meals.findIndex(m => m.mealId === mealId)
    if (mealIndex === -1) return

    const userInfo = app.getUserInfo()
    const userId = userInfo ? userInfo.userId : null
    
    if (!userId) {
      wx.showToast({ title: '请先登录', icon: 'none' })
      return
    }

    // 更新本地状态
    const meal = this.data.meals[mealIndex]
    const isLiked = !meal.isLiked
    const isDisliked = false

    this.setData({
      [`meals[${mealIndex}].isLiked`]: isLiked,
      [`meals[${mealIndex}].isDisliked`]: isDisliked
    })

    // 更新用户画像
    if (isLiked) {
      ProfileAnalyzer.updateFeedback(userId, mealId, 'like')
      // 同步到后端（静默处理，失败不影响功能）
      api.feedbackApi.submitMealFeedback(userId, mealId, 'like').catch(() => {
        // 静默处理，反馈已保存到本地
      })
      wx.showToast({ title: '已添加到喜欢', icon: 'success', duration: 1500 })
    } else {
      ProfileAnalyzer.updateFeedback(userId, mealId, null)
      wx.showToast({ title: '已取消喜欢', icon: 'none', duration: 1500 })
    }
  },

  // 用户反馈：不喜欢
  onDislikeMeal(e) {
    const mealId = e.currentTarget.dataset.mealId
    const mealIndex = this.data.meals.findIndex(m => m.mealId === mealId)
    if (mealIndex === -1) return

    const userInfo = app.getUserInfo()
    const userId = userInfo ? userInfo.userId : null
    
    if (!userId) {
      wx.showToast({ title: '请先登录', icon: 'none' })
      return
    }

    // 更新本地状态
    const meal = this.data.meals[mealIndex]
    const isDisliked = !meal.isDisliked
    const isLiked = false

    this.setData({
      [`meals[${mealIndex}].isDisliked`]: isDisliked,
      [`meals[${mealIndex}].isLiked`]: isLiked
    })

    // 更新用户画像
    if (isDisliked) {
      ProfileAnalyzer.updateFeedback(userId, mealId, 'dislike')
      // 同步到后端（静默处理，失败不影响功能）
      api.feedbackApi.submitMealFeedback(userId, mealId, 'dislike').catch(() => {
        // 静默处理，反馈已保存到本地
      })
      wx.showToast({ title: '已记录不喜欢', icon: 'none', duration: 1500 })
    } else {
      ProfileAnalyzer.updateFeedback(userId, mealId, null)
      wx.showToast({ title: '已取消', icon: 'none', duration: 1500 })
    }
  }
})
