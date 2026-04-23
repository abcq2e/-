// utils/api.js
// 延迟获取 app，避免在 app 未就绪时 getApp() 返回 undefined 导致报错
function _getApp() {
  try {
    return getApp()
  } catch (e) {
    return null
  }
}

function _getConfig() {
  const app = _getApp()
  if (!app || !app.globalData) {
    return {
      apiBaseUrl: 'http://localhost:5000/api',
      useLocalStorageOnly: false,
      showBackendErrors: true
    }
  }
  return {
    apiBaseUrl: app.globalData.apiBaseUrl || 'http://localhost:5000/api',
    useLocalStorageOnly: app.globalData.useLocalStorageOnly || false,
    showBackendErrors: app.globalData.showBackendErrors !== false
  }
}

const REQUEST_TIMEOUT = 10000

function request(url, method = 'GET', data = {}) {
  const { apiBaseUrl, useLocalStorageOnly, showBackendErrors } = _getConfig()
  if (useLocalStorageOnly) {
    return Promise.reject(new Error('LOCAL_STORAGE_ONLY'))
  }

  const fullUrl = apiBaseUrl + url
  if (showBackendErrors && method === 'GET' && Object.keys(data).length > 0) {
    const queryString = Object.keys(data)
      .map(key => `${encodeURIComponent(key)}=${encodeURIComponent(data[key])}`)
      .join('&')
    console.log('发送GET请求:', {
      baseUrl: fullUrl,
      queryParams: data,
      queryString: queryString,
      fullUrl: fullUrl + (queryString ? '?' + queryString : '')
    })
  }

  return new Promise((resolve, reject) => {
    wx.request({
      url: fullUrl,
      method,
      data,
      timeout: REQUEST_TIMEOUT,
      header: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + (wx.getStorageSync('token') || '')
      },
      success: (res) => {
        if (showBackendErrors) {
          console.log('后端请求成功:', {
            url: apiBaseUrl + url,
            statusCode: res.statusCode,
            data: res.data
          })
        }
        if (res.statusCode === 200) {
          resolve(res.data)
        } else {
          const errorMsg = res.data?.message || `请求失败 (${res.statusCode})`
          if (showBackendErrors) {
            console.error('后端返回错误:', {
              url: apiBaseUrl + url,
              statusCode: res.statusCode,
              error: errorMsg,
              response: res.data
            })
          }
          reject(new Error(errorMsg))
        }
      },
      fail: (err) => {
        if (showBackendErrors) {
          console.error('后端请求失败:', {
            url: apiBaseUrl + url,
            method: method,
            data: data,
            error: err
          })
          const msg = (err && err.errMsg) ? String(err.errMsg) : ''
          if (msg.includes('connect') || msg.includes('refuse')) {
            console.warn('提示: 请确认后端是否仍在运行（不要关闭运行 python app.py 的窗口）；退出识别后切到推荐/记录页会再次请求后端。')
          }
        }
        reject(err)
      }
    })
  })
}

// 用户相关API
const userApi = {
  // 用户注册
  async registerUser(userInfo) {
    try {
      return await request('/user/register', 'POST', userInfo)
    } catch (error) {
      // 降级方案：保存到本地存储
      console.warn('后端注册失败，使用本地存储:', error)
      wx.setStorageSync('userInfo', userInfo)
      return { success: true, data: userInfo, fromLocal: true }
    }
  },

  // 获取用户信息
  async getUserInfo() {
    try {
      return await request('/user/info', 'GET')
    } catch (error) {
      // 降级方案：从本地存储读取
      console.warn('后端获取用户信息失败，使用本地存储:', error)
      const userInfo = wx.getStorageSync('userInfo')
      return { success: true, data: userInfo, fromLocal: true }
    }
  },

  // 更新用户信息
  async updateUserInfo(userInfo) {
    try {
      const result = await request('/user/info', 'PUT', userInfo)
      // 同时更新本地存储
      wx.setStorageSync('userInfo', userInfo)
      return result
    } catch (error) {
      // 降级方案：保存到本地存储
      console.warn('后端更新失败，使用本地存储:', error)
      wx.setStorageSync('userInfo', userInfo)
      return { success: true, data: userInfo, fromLocal: true }
    }
  },

  // 上传头像 - 优化：极速响应，开发环境立即返回
  uploadAvatar(filePath) {
    return new Promise((resolve, reject) => {
      // 开发环境：立即返回，无需等待（用于快速测试）
      const cfg = _getConfig()
      const isDev = cfg.apiBaseUrl.includes('localhost') ||
                    cfg.apiBaseUrl.includes('127.0.0.1') ||
                    cfg.apiBaseUrl.includes('your-api-domain') ||
                    !cfg.apiBaseUrl.startsWith('http')
      
      if (isDev) {
        // 立即返回，使用微任务确保异步性
        Promise.resolve().then(() => {
          // 使用本地文件路径作为头像URL（开发环境）
          const mockAvatarUrl = filePath
          resolve({
            success: true,
            data: {
              avatarUrl: mockAvatarUrl
            },
            message: '头像更新成功'
          })
        })
        return
      }
      
      // 生产环境：真实上传
      // 设置超时（20秒，减少等待时间）
      const timeout = setTimeout(() => {
        reject(new Error('上传超时，请检查网络连接'))
      }, 20000)
      
      wx.uploadFile({
        url: cfg.apiBaseUrl + '/user/avatar',
        filePath: filePath,
        name: 'avatar',
        header: {
          'Authorization': 'Bearer ' + (wx.getStorageSync('token') || '')
        },
        success: (res) => {
          clearTimeout(timeout)
          try {
            const data = JSON.parse(res.data)
            resolve(data)
          } catch (e) {
            reject(new Error('服务器响应格式错误'))
          }
        },
        fail: (err) => {
          clearTimeout(timeout)
          let errorMsg = '上传失败'
          if (err.errMsg) {
            if (err.errMsg.includes('timeout')) errorMsg = '上传超时，请重试'
            else if (err.errMsg.includes('fail')) errorMsg = '网络错误，请检查网络连接'
          }
          reject(new Error(errorMsg))
        }
      })
    })
  }
}

let _recommendationCache = null
let _recommendationCacheTime = 0
const CACHE_TTL_MS = 2 * 60 * 1000

const recommendationApi = {
  async getRecommendations(params = {}) {
    const userInfo = _getApp()?.getUserInfo?.() || null
    const userId = userInfo?.userId || 'guest'
    const mealPeriod = params.mealPeriod || ''

    const healthFingerprint = userInfo
      ? [].concat(userInfo.healthGoal || []).join(',') + '|' + (typeof userInfo.diseaseHistory === 'string' ? userInfo.diseaseHistory : (userInfo.diseaseHistory || []).join(','))
      : ''
    const cacheKey = `recommendations_${userId || 'guest'}_${mealPeriod}_${healthFingerprint}`
    const now = Date.now()
    if (_recommendationCache && _recommendationCache.cacheKey === cacheKey &&
        now - _recommendationCacheTime < CACHE_TTL_MS) {
      return Promise.resolve(_recommendationCache)
    }

    try {
      const requestParams = {
        userId: userId,
        ...params
      }
      if (userInfo) {
        try {
          const dh = userInfo.diseaseHistory
          const diseaseArr = Array.isArray(dh) ? dh : (dh && String(dh).trim() ? [String(dh).trim()] : [])
          requestParams.userInfo = JSON.stringify({
            healthGoal: [].concat(userInfo.healthGoal || []),
            diseaseHistory: diseaseArr,
            bmi: userInfo.bmi,
            age: userInfo.age,
            weight: userInfo.weight,
            height: userInfo.height
          })
        } catch (_) {}
      }
      
      // 调试日志：检查请求参数
      if (_getConfig().showBackendErrors) {
        console.log('请求推荐数据:', {
          url: '/recommendations/personalized',
          userId: userId,
          params: requestParams
        })
      }
      
      // GET 必须把参数拼到 URL，确保后端收到 mealPeriod（按时段推荐）
      const query = Object.keys(requestParams)
        .filter(k => requestParams[k] != null && requestParams[k] !== '')
        .map(k => encodeURIComponent(k) + '=' + encodeURIComponent(requestParams[k]))
        .join('&')
      const result = await request('/recommendations/personalized' + (query ? '?' + query : ''), 'GET', {})
      
      if (result.success) {
        result.userId = userId
        result.cacheKey = cacheKey
        _recommendationCache = result
        _recommendationCacheTime = Date.now()
      }

      return result
    } catch (error) {
      if (_getConfig().showBackendErrors && error.message !== 'LOCAL_STORAGE_ONLY') {
        console.warn('推荐API请求失败，使用降级方案:', {
          error: error.message,
          userId: userId,
          mealPeriod: mealPeriod || params.mealPeriod,
          willUseMockData: true
        })
      }

      const mockData = await this.getMockRecommendations(mealPeriod || params.mealPeriod)
      const { RecommendationEngine, UserProfile } = require('./userProfile.js')
      const currentUserInfo = _getApp()?.getUserInfo?.() || null
      if (currentUserInfo) {
        mockData.data = (mockData.data || []).map(meal => ({
          ...meal,
          recommendationReason: RecommendationEngine.generateReasonFromUserInfo(meal, currentUserInfo)
        }))
      }
      if (userId) {
        try {
          const profile = UserProfile.load(userId)
          const hasEnoughData = profile && profile.profile && profile.profile.statistics &&
            profile.profile.statistics.preferenceConfidence >= 30
          if (hasEnoughData) {
            const personalizedMeals = RecommendationEngine.personalizeRecommendations(mockData.data, userId)
            if (personalizedMeals && personalizedMeals.length > 0) {
              mockData.data = personalizedMeals.map(meal => ({
                ...meal,
                recommendationReason: currentUserInfo
                  ? RecommendationEngine.generateReasonFromUserInfo(meal, currentUserInfo)
                  : meal.recommendationReason
              }))
              mockData.personalized = true
            }
          }
        } catch (err) {}
      }
      mockData.userId = userId
      mockData.cacheKey = cacheKey
      _recommendationCache = mockData
      _recommendationCacheTime = Date.now()
      return mockData
    }
  },

  // 与 mealImages.js 一致：使用 Unsplash 食物照片，保证图文一致
  getMealImageUrl(mealName) {
    const { getMealImagePath } = require('./mealImages.js')
    return getMealImagePath(mealName || '健康餐食') || ''
  },

  getMockRecommendations(mealPeriod) {
    const period = (mealPeriod || '').toLowerCase()
    const img = (name) => this.getMealImageUrl(name)
    const breakfast = [
      { mealId: 101, mealName: '全麦三明治', imageUrl: img('全麦三明治'), imageColor: '#FF9800', imageGradientColor: '#FFB74D', mealIcon: '◈', ingredients: ['全麦面包', '鸡蛋', '生菜', '番茄'], calories: 320, protein: 18, fat: 10, carbs: 40, fiber: 6, recommendationReason: '营养均衡，适合早餐。全麦提供复合碳水，鸡蛋提供优质蛋白质。' },
      { mealId: 102, mealName: '水果燕麦粥', imageUrl: img('水果燕麦粥'), imageColor: '#F44336', imageGradientColor: '#E57373', mealIcon: '◒', ingredients: ['燕麦', '蓝莓', '香蕉', '坚果'], calories: 280, protein: 10, fat: 8, carbs: 45, fiber: 8, recommendationReason: '高纤维低脂肪，适合早餐，有助于肠道健康。' },
      { mealId: 103, mealName: '水煮蛋配全麦吐司', imageUrl: img('水煮蛋配全麦吐司'), imageColor: '#8D6E63', imageGradientColor: '#A1887F', mealIcon: '◐', ingredients: ['鸡蛋', '全麦吐司', '牛油果', '番茄'], calories: 290, protein: 16, fat: 12, carbs: 32, fiber: 5, recommendationReason: '高蛋白早餐，饱腹感强，适合开启一天。' },
      { mealId: 104, mealName: '紫薯粥配小菜', imageUrl: img('紫薯粥配小菜'), imageColor: '#7B1FA2', imageGradientColor: '#9C27B0', mealIcon: '◑', ingredients: ['紫薯', '大米', '咸菜', '豆腐'], calories: 220, protein: 8, fat: 2, carbs: 45, fiber: 6, recommendationReason: '低脂高纤维，清淡早餐之选。' },
      { mealId: 105, mealName: '希腊酸奶配坚果', imageUrl: img('希腊酸奶配坚果'), imageColor: '#2196F3', imageGradientColor: '#64B5F6', mealIcon: '◉', ingredients: ['希腊酸奶', '杏仁', '核桃', '蜂蜜', '蓝莓'], calories: 320, protein: 20, fat: 15, carbs: 25, fiber: 4, recommendationReason: '高蛋白早餐，营养丰富，适合增肌与维持。' }
    ]
    const lunch = [
      { mealId: 201, mealName: '糙米饭配清蒸鱼', imageUrl: img('糙米饭配清蒸鱼'), imageColor: '#9C27B0', imageGradientColor: '#BA68C8', mealIcon: '◑', ingredients: ['糙米', '鱼肉', '青菜', '蘑菇'], calories: 350, protein: 30, fat: 8, carbs: 42, fiber: 6, recommendationReason: '优质蛋白与复合碳水，适合午餐正餐。' },
      { mealId: 202, mealName: '蒸蛋配蔬菜', imageUrl: img('蒸蛋配蔬菜'), imageColor: '#2196F3', imageGradientColor: '#64B5F6', mealIcon: '◐', ingredients: ['鸡蛋', '西兰花', '胡萝卜', '豆腐'], calories: 250, protein: 20, fat: 8, carbs: 18, fiber: 7, recommendationReason: '高蛋白低脂肪，适合午间轻食。' },
      { mealId: 203, mealName: '轻食沙拉', imageUrl: img('轻食沙拉'), imageColor: '#4CAF50', imageGradientColor: '#66BB6A', mealIcon: '◉', ingredients: ['生菜', '鸡胸肉', '番茄', '黄瓜', '橄榄油'], calories: 280, protein: 25, fat: 12, carbs: 15, fiber: 5, recommendationReason: '低卡高蛋白，适合午餐减脂。' },
      { mealId: 204, mealName: '番茄鸡蛋面', imageUrl: img('番茄鸡蛋面'), imageColor: '#E53935', imageGradientColor: '#EF5350', mealIcon: '◈', ingredients: ['面条', '鸡蛋', '番茄', '青菜', '葱花'], calories: 420, protein: 18, fat: 12, carbs: 58, fiber: 4, recommendationReason: '营养均衡的中式午餐，饱腹又健康。' },
      { mealId: 205, mealName: '鸡胸肉配糙米饭', imageUrl: img('鸡胸肉配糙米饭'), imageColor: '#5D4037', imageGradientColor: '#795548', mealIcon: '◒', ingredients: ['鸡胸肉', '糙米', '西兰花', '胡萝卜'], calories: 380, protein: 35, fat: 8, carbs: 45, fiber: 5, recommendationReason: '高蛋白午餐，适合增肌与健身。' }
    ]
    const dinner = [
      { mealId: 301, mealName: '清蒸鲈鱼配时蔬', imageUrl: img('清蒸鲈鱼配时蔬'), imageColor: '#00695C', imageGradientColor: '#00897B', mealIcon: '◑', ingredients: ['鲈鱼', '青菜', '豆腐', '蘑菇', '姜丝'], calories: 320, protein: 32, fat: 10, carbs: 15, fiber: 4, recommendationReason: '高蛋白低脂，适合晚餐，易消化。' },
      { mealId: 302, mealName: '冬瓜排骨汤', imageUrl: img('冬瓜排骨汤'), imageColor: '#558B2F', imageGradientColor: '#7CB342', mealIcon: '◐', ingredients: ['排骨', '冬瓜', '玉米', '胡萝卜', '姜'], calories: 280, protein: 22, fat: 12, carbs: 18, fiber: 3, recommendationReason: '暖胃汤品，适合晚餐，营养温和。' },
      { mealId: 303, mealName: '蒜蓉西兰花配鸡胸', imageUrl: img('蒜蓉西兰花配鸡胸'), imageColor: '#2E7D32', imageGradientColor: '#43A047', mealIcon: '◉', ingredients: ['鸡胸肉', '西兰花', '大蒜', '胡萝卜'], calories: 290, protein: 32, fat: 8, carbs: 20, fiber: 6, recommendationReason: '高蛋白低卡，适合晚餐减脂。' },
      { mealId: 304, mealName: '麻婆豆腐配米饭', imageUrl: img('麻婆豆腐配米饭'), imageColor: '#C62828', imageGradientColor: '#E53935', mealIcon: '◈', ingredients: ['豆腐', '牛肉末', '豆瓣酱', '米饭', '葱花'], calories: 380, protein: 18, fat: 15, carbs: 42, fiber: 3, recommendationReason: '下饭又营养，适合晚餐适量食用。' },
      { mealId: 305, mealName: '韩式泡菜汤', imageUrl: img('韩式泡菜汤'), imageColor: '#D84315', imageGradientColor: '#FF5722', mealIcon: '◒', ingredients: ['泡菜', '豆腐', '金针菇', '韩式辣酱', '米饭'], calories: 280, protein: 15, fat: 8, carbs: 38, fiber: 5, recommendationReason: '低卡暖胃，适合晚餐。' }
    ]
    let data = period === 'breakfast' ? breakfast : period === 'dinner' ? dinner : lunch
    const mockData = { success: true, data, fromLocal: true }
    _recommendationCache = mockData
    _recommendationCacheTime = Date.now()
    return Promise.resolve(mockData)
  },

  getMealDetail(mealId) {
    return request(`/recommendations/${mealId}`, 'GET')
  }
}

// 识别相关API
const recognitionApi = {
  // 上传图片进行识别
  uploadImage(filePath) {
    // 实际项目中应该上传到服务器进行真实识别
    // 优化：移除延迟，立即返回（实际使用时会调用真实API）
    return new Promise((resolve, reject) => {
      // 使用微任务立即执行，不阻塞UI
      Promise.resolve().then(() => {
        // 随机生成一些餐食名称和成分，让识别结果更丰富
        const mealTemplates = [
          {
            foodName: '轻食沙拉',
            ingredients: ['生菜', '鸡胸肉', '番茄', '黄瓜', '橄榄油'],
            calories: 280,
            protein: 25,
            fat: 12,
            carbs: 15,
            fiber: 5,
            confidence: 0.95,
            healthAdvice: '这是一份营养均衡的轻食沙拉，低卡路里高蛋白，非常适合减脂人群。建议搭配适量主食。'
          },
          {
            foodName: '宫保鸡丁',
            ingredients: ['鸡肉', '花生', '青椒', '胡萝卜', '辣椒'],
            calories: 320,
            protein: 28,
            fat: 15,
            carbs: 20,
            fiber: 3,
            confidence: 0.92,
            healthAdvice: '此菜品营养丰富，蛋白质含量高，但油脂含量较高，建议适量食用，搭配清淡的蔬菜。'
          },
          {
            foodName: '番茄鸡蛋面',
            ingredients: ['面条', '鸡蛋', '番茄', '葱花'],
            calories: 380,
            protein: 18,
            fat: 10,
            carbs: 55,
            fiber: 4,
            confidence: 0.88,
            healthAdvice: '营养搭配合理，富含碳水化合物和蛋白质，适合作为正餐。建议增加蔬菜配菜。'
          },
          {
            foodName: '白切鸡',
            ingredients: ['鸡肉', '生姜', '葱', '香菜'],
            calories: 250,
            protein: 35,
            fat: 8,
            carbs: 5,
            fiber: 1,
            confidence: 0.90,
            healthAdvice: '优质蛋白质来源，脂肪含量低，适合健身和减脂人群。建议搭配蔬菜和主食。'
          },
          {
            foodName: '清蒸鱼',
            ingredients: ['鱼肉', '生姜', '葱', '蒸鱼豉油'],
            calories: 180,
            protein: 30,
            fat: 5,
            carbs: 3,
            fiber: 0,
            confidence: 0.93,
            healthAdvice: '高蛋白低脂肪，富含不饱和脂肪酸，营养价值很高。建议搭配米饭和蔬菜。'
          },
          {
            foodName: '蔬菜炒饭',
            ingredients: ['米饭', '鸡蛋', '胡萝卜', '青豆', '玉米'],
            calories: 420,
            protein: 15,
            fat: 12,
            carbs: 65,
            fiber: 6,
            confidence: 0.85,
            healthAdvice: '碳水化合物含量较高，适合需要补充能量的时段。建议控制分量，搭配蛋白质。'
          }
        ]
        
        // 随机选择一个模板（或者可以根据图片特征返回）
        const randomIndex = Math.floor(Math.random() * mealTemplates.length)
        const template = mealTemplates[randomIndex]
        
        const mockResult = {
          success: true,
          data: {
            recognitionId: Date.now(),
            foodName: template.foodName,
            imageUrl: filePath,
            ingredients: template.ingredients,
            calories: template.calories,
            protein: template.protein,
            fat: template.fat,
            carbs: template.carbs,
            fiber: template.fiber,
            confidence: template.confidence,
            healthAdvice: template.healthAdvice
          }
        }
        
        resolve(mockResult)
      }) // 优化：移除延迟，立即返回
      
      // 注意：如果需要真实上传，可以取消下面的注释，并注释掉上面的模拟代码
      /*
      wx.uploadFile({
        url: _getConfig().apiBaseUrl + '/recognition/upload',
        filePath: filePath,
        name: 'image',
        header: {
          'Authorization': 'Bearer ' + (wx.getStorageSync('token') || '')
        },
        success: (res) => {
          try {
            const result = JSON.parse(res.data)
            resolve(result)
          } catch (e) {
            reject(new Error('解析识别结果失败'))
          }
        },
        fail: reject
      })
      */
    })
  },

  // 获取识别结果
  getRecognitionResult(recognitionId) {
    return request(`/recognition/${recognitionId}`, 'GET')
  }
}

// 记录相关API
const recordApi = {
  // 保存饮食记录
  async saveRecord(record) {
    record.createdAt = record.createdAt || record.recordTime || new Date().toISOString()
    try {
      const result = await request('/records', 'POST', record)
      
      try {
        let records = wx.getStorageSync('dietRecords') || []
        records.unshift(record)
        if (records.length > 100) {
          records = records.slice(0, 100)
        }
        wx.setStorageSync('dietRecords', records)
      } catch (e) {
        console.warn('本地存储备份失败:', e)
      }
      
      return result
    } catch (error) {
      // 降级方案：如果后端失败，保存到本地存储
      if (_getConfig().showBackendErrors && error.message !== 'LOCAL_STORAGE_ONLY') {
        console.warn('后端保存失败，使用本地存储')
      }
      const recordId = Date.now()
      record.recordId = recordId
      record.createdAt = record.createdAt || record.recordTime || new Date().toISOString()
      let records = wx.getStorageSync('dietRecords') || []
      records.unshift(record)
      if (records.length > 100) {
        records = records.slice(0, 100)
      }
      wx.setStorageSync('dietRecords', records)
      
      return { success: true, data: { recordId }, fromLocal: true }
    }
  },

  // 获取历史记录列表
  async getRecords(params = {}) {
    try {
      // 调用后端API获取记录
      const result = await request('/records', 'GET', params)
      
      // 同时更新本地存储作为缓存
      if (result.success && result.data) {
        try {
          wx.setStorageSync('dietRecords', result.data)
        } catch (e) {
          console.warn('本地存储缓存失败:', e)
        }
      }
      
      return result
    } catch (error) {
      // 降级方案：如果后端失败，从本地存储读取
      if (_getConfig().showBackendErrors && error.message !== 'LOCAL_STORAGE_ONLY') {
        // 静默处理，不输出错误
      }
      const records = wx.getStorageSync('dietRecords') || []
      return { success: true, data: records, fromLocal: true }
    }
  },

  // 获取记录详情
  async getRecordDetail(recordId) {
    try {
      // 调用后端API获取记录详情
      return await request(`/records/${recordId}`, 'GET')
    } catch (error) {
      // 降级方案：如果后端失败，从本地存储读取（兼容 UUID 和数字 ID）
      console.warn('后端获取详情失败，使用本地存储:', error)
      const records = wx.getStorageSync('dietRecords') || []
      const idStr = String(recordId)
      const record = records.find(r => String(r.recordId) === idStr)
      
      if (record) {
        return { success: true, data: record, fromLocal: true }
      } else {
        return { success: false, message: '记录不存在', fromLocal: true }
      }
    }
  },

  // 删除记录
  async deleteRecord(recordId) {
    try {
      // 调用后端API删除记录
      const result = await request(`/records/${recordId}`, 'DELETE')
      
      // 同时从本地存储删除（兼容 UUID 与数字 ID）
      try {
        let records = wx.getStorageSync('dietRecords') || []
        const idStr = String(recordId)
        records = records.filter(r => String(r.recordId) !== idStr)
        wx.setStorageSync('dietRecords', records)
      } catch (e) {
        console.warn('本地存储删除失败:', e)
      }
      
      return result
    } catch (error) {
      // 降级方案：如果后端失败，从本地存储删除
      console.warn('后端删除失败，使用本地存储:', error)
      let records = wx.getStorageSync('dietRecords') || []
      const idStr = String(recordId)
      records = records.filter(r => String(r.recordId) !== idStr)
      wx.setStorageSync('dietRecords', records)
      
      return { success: true, fromLocal: true }
    }
  }
}

// 根据本地 dietRecords 计算本周周报（拍照记录实时反映到周报）
function computeWeeklyReportFromLocal(userId) {
  const uid = userId || 'guest'
  const records = wx.getStorageSync('dietRecords') || []
  const today = new Date()
  const weekStart = new Date(today.getFullYear(), today.getMonth(), today.getDate())
  weekStart.setDate(today.getDate() - today.getDay() + 1) // 周一 0:00
  const weekEnd = new Date(weekStart)
  weekEnd.setDate(weekStart.getDate() + 6) // 周日

  const weekRecords = records.filter(r => {
    if (!r.createdAt) return false
    const rid = r.userId != null ? String(r.userId) : 'guest'
    if (rid !== uid) return false
    const recordDate = new Date(String(r.createdAt).split('T')[0])
    return recordDate >= weekStart && recordDate <= weekEnd
  })

  let totalCalories = 0
  let totalProtein = 0
  let totalFat = 0
  let totalCarbs = 0
  let totalFiber = 0
  weekRecords.forEach(r => {
    totalCalories += r.calories || 0
    totalProtein += r.protein || 0
    totalFat += r.fat || 0
    totalCarbs += r.carbs || 0
    totalFiber += r.fiber || 0
  })

  const daysCount = Math.max(1, new Set(weekRecords.map(r => (r.createdAt && r.createdAt.split('T')[0]) || '')).size)
  const avgDailyCalories = Math.round(totalCalories / daysCount)

  const highlights = []
  const concerns = []
  if (weekRecords.length > 0) {
    if (avgDailyCalories >= 1000 && avgDailyCalories <= 2000) highlights.push('本周饮食均衡')
    if (totalProtein / daysCount >= 80) highlights.push('蛋白质摄入充足')
    else concerns.push('蛋白质摄入不足')
    if (totalFat / daysCount > 70) concerns.push('脂肪摄入略高')
    if (totalFiber / daysCount < 20) concerns.push('纤维素摄入不足')
  }

  let nutritionScore = 50
  if (daysCount > 0) {
    const avgCalories = totalCalories / daysCount
    const avgProtein = totalProtein / daysCount
    const avgFat = totalFat / daysCount
    const avgCarbs = totalCarbs / daysCount
    const avgFiber = totalFiber / daysCount
    if (avgCalories >= 1200 && avgCalories <= 2000) nutritionScore += 20
    else if (avgCalories >= 1000 && avgCalories <= 2500) nutritionScore += 10
    if (avgProtein >= 80) nutritionScore += 20
    else if (avgProtein >= 60) nutritionScore += 10
    if (avgFat >= 40 && avgFat <= 70) nutritionScore += 20
    else if (avgFat >= 30 && avgFat <= 80) nutritionScore += 10
    if (avgCarbs >= 150 && avgCarbs <= 300) nutritionScore += 20
    else if (avgCarbs >= 100 && avgCarbs <= 350) nutritionScore += 10
    if (avgFiber >= 25) nutritionScore += 20
    else if (avgFiber >= 15) nutritionScore += 10
    nutritionScore = Math.min(100, nutritionScore)
  }

  return {
    weekStartDate: weekStart.toISOString().split('T')[0],
    totalCalories,
    avgDailyCalories,
    nutritionScore,
    weightChange: 0,
    summary: {
      highlights: highlights.length > 0 ? highlights : (weekRecords.length > 0 ? ['继续保持良好的饮食习惯'] : []),
      concerns: concerns.length > 0 ? concerns : []
    },
    recommendations: []
  }
}

// 周报相关API
const reportApi = {
  // 获取本周周报（优先用本地记录，拍照后实时反映）
  async getWeeklyReport(params = {}) {
    const userInfo = _getApp()?.getUserInfo?.() || null
    const userId = userInfo?.userId || 'guest'

    try {
      const result = await request('/weekly-report', 'GET', { userId, ...params })
      if (result.success && result.data && result.data.totalCalories !== undefined) {
        return result
      }
    } catch (e) {
      if (_getConfig().showBackendErrors && e.message !== 'LOCAL_STORAGE_ONLY') {}
    }
    return {
      success: true,
      data: computeWeeklyReportFromLocal(userId),
      fromLocal: true
    }
  },

  // 获取历史周报
  getWeeklyReportHistory(params = {}) {
    return request('/weekly-report/history', 'GET', params)
  },

  // 计算营养评分
  calculateNutritionScore(totalCalories, totalProtein, totalFat, totalCarbs, totalFiber, daysCount) {
    if (daysCount === 0) return 50
    
    let score = 50 // 基础分
    
    const avgCalories = totalCalories / daysCount
    const avgProtein = totalProtein / daysCount
    const avgFat = totalFat / daysCount
    const avgCarbs = totalCarbs / daysCount
    const avgFiber = totalFiber / daysCount
    
    // 卡路里评分 (20分)
    if (avgCalories >= 1200 && avgCalories <= 2000) {
      score += 20
    } else if (avgCalories >= 1000 && avgCalories <= 2500) {
      score += 10
    }
    
    // 蛋白质评分 (20分)
    if (avgProtein >= 80) {
      score += 20
    } else if (avgProtein >= 60) {
      score += 10
    }
    
    // 脂肪评分 (20分)
    if (avgFat >= 40 && avgFat <= 70) {
      score += 20
    } else if (avgFat >= 30 && avgFat <= 80) {
      score += 10
    }
    
    // 碳水评分 (20分)
    if (avgCarbs >= 150 && avgCarbs <= 300) {
      score += 20
    } else if (avgCarbs >= 100 && avgCarbs <= 350) {
      score += 10
    }
    
    // 纤维素评分 (20分)
    if (avgFiber >= 25) {
      score += 20
    } else if (avgFiber >= 15) {
      score += 10
    }
    
    return Math.min(100, score)
  }
}

// 用户画像相关API
const profileApi = {
  // 获取用户画像
  async getUserProfile(userId) {
    try {
      return await request(`/user/profile/${userId}`, 'GET')
    } catch (error) {
      console.warn('获取用户画像失败:', error)
      return { success: false, message: error.message }
    }
  },

  // 更新用户画像（基于历史记录分析）
  async updateUserProfile(userId, profileData) {
    try {
      return await request(`/user/profile/${userId}`, 'PUT', profileData)
    } catch (error) {
      console.warn('更新用户画像失败:', error)
      return { success: false, message: error.message }
    }
  },

  // 获取用户偏好（喜欢的食材、口味等）
  async getUserPreferences(userId) {
    try {
      return await request(`/user/preferences/${userId}`, 'GET')
    } catch (error) {
      console.warn('获取用户偏好失败:', error)
      return { success: false, message: error.message }
    }
  }
}

// 反馈相关API
const feedbackApi = {
  // 提交餐食反馈（喜欢/不喜欢）
  async submitMealFeedback(userId, mealId, feedback) {
    try {
      return await request('/feedback/meal', 'POST', {
        userId,
        mealId,
        feedback // 'like' 或 'dislike'
      })
    } catch (error) {
      // 静默处理错误（后端未运行时是正常情况）
      // 反馈已保存到本地用户画像，不影响功能
      if (_getConfig().showBackendErrors && error.message !== 'LOCAL_STORAGE_ONLY') {
        // 只在需要调试时显示
      }
      return { success: false, message: error.message, fromLocal: true }
    }
  },

  // 收藏餐食
  async favoriteMeal(userId, mealId) {
    try {
      return await request('/favorites', 'POST', {
        userId,
        mealId
      })
    } catch (error) {
      console.warn('收藏失败:', error)
      return { success: false, message: error.message }
    }
  },

  // 取消收藏
  async unfavoriteMeal(userId, mealId) {
    try {
      return await request(`/favorites/${mealId}`, 'DELETE', {
        userId
      })
    } catch (error) {
      console.warn('取消收藏失败:', error)
      return { success: false, message: error.message }
    }
  },

  // 获取收藏列表
  async getFavorites(userId) {
    try {
      return await request(`/favorites?userId=${userId}`, 'GET')
    } catch (error) {
      console.warn('获取收藏列表失败:', error)
      return { success: false, message: error.message }
    }
  }
}

// 营养统计相关API
const nutritionApi = {
  // 获取每日营养统计
  async getDailyNutrition(userId, date) {
    try {
      return await request(`/nutrition/daily?userId=${userId}&date=${date}`, 'GET')
    } catch (error) {
      console.warn('获取每日营养统计失败:', error)
      return { success: false, message: error.message }
    }
  },

  // 获取营养趋势（用于图表）
  async getNutritionTrend(userId, startDate, endDate) {
    try {
      return await request(`/nutrition/trend?userId=${userId}&startDate=${startDate}&endDate=${endDate}`, 'GET')
    } catch (error) {
      console.warn('获取营养趋势失败:', error)
      return { success: false, message: error.message }
    }
  },

  // 设置营养目标
  async setNutritionGoal(userId, goal) {
    try {
      return await request(`/nutrition/goal/${userId}`, 'PUT', goal)
    } catch (error) {
      console.warn('设置营养目标失败:', error)
      return { success: false, message: error.message }
    }
  }
}

module.exports = {
  userApi,
  recommendationApi,
  recognitionApi,
  recordApi,
  reportApi,
  profileApi,
  feedbackApi,
  nutritionApi
}
