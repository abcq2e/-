// utils/aiService.js
// 大模型API服务封装

const config = require('./config.js')

/**
 * 调用大模型API进行餐食识别和健康分析
 * @param {string} imagePath - 图片路径（本地临时路径）
 * @param {Object} userInfo - 用户基本信息
 * @returns {Promise<Object>} 识别结果和健康建议
 */
// 上传前强力压缩，减小体积以加快上传和识别
function compressImageForRecognition(imagePath) {
  return new Promise((resolve) => {
    wx.compressImage({
      src: imagePath,
      quality: 55,
      success: (res) => resolve(res.tempFilePath),
      fail: () => resolve(imagePath)
    })
  })
}

async function analyzeMealWithAI(imagePath, userInfo) {
  if (!imagePath || typeof imagePath !== 'string') {
    throw new Error('请先拍照或从相册选择图片')
  }
  if (imagePath.startsWith('data:')) {
    throw new Error('请使用本地图片路径上传，不要传 Base64')
  }
  const pathToUpload = await compressImageForRecognition(imagePath)

  return new Promise((resolve, reject) => {
    const app = getApp()
    const apiBaseUrl = app.globalData.apiBaseUrl || 'http://localhost:5000/api'
    wx.uploadFile({
      url: apiBaseUrl + '/recognition/ai-analyze',
      filePath: pathToUpload,
      name: 'image',
      formData: {
        userId: userInfo?.userId || '',
        bmi: userInfo?.bmi || 0,
        healthGoal: JSON.stringify(userInfo?.healthGoal || []),
        diseaseHistory: JSON.stringify(userInfo?.diseaseHistory || []),
        // 传递用户画像信息（用于个性化建议）
        userProfile: JSON.stringify(userInfo?.profile || {})
      },
      header: {
        'Authorization': 'Bearer ' + (wx.getStorageSync('token') || '')
      },
      timeout: 50000, // 50秒超时（AI识别可能需要更长时间，与后端45秒匹配）
      success: (res) => {
        try {
          console.log('[AI服务] 收到后端响应')
          console.log('[AI服务] 响应状态码:', res.statusCode)
          console.log('[AI服务] 响应数据类型:', typeof res.data)
          const rawPreview = typeof res.data === 'string' ? res.data.substring(0, 200) : JSON.stringify(res.data).substring(0, 200)
          console.log('[AI服务] 响应数据前200字符:', rawPreview)

          const result = typeof res.data === 'string' ? JSON.parse(res.data) : res.data
          console.log('[AI服务] 解析后 result.success:', result.success)
          console.log('[AI服务] 解析后 result.data 的键:', result.data ? Object.keys(result.data) : [])

          let payload = null

          if (result.success && result.data) {
            const data = result.data
            // 格式1：后端已规范化的结构 { foodName, ingredients, calories, ... }
            if (data.foodName && data.foodName !== '未知餐食') {
              payload = data
            }
            // 格式2：后端透传的 AI 原始结构 { text, choices }
            if (!payload && data.choices && Array.isArray(data.choices) && data.choices.length > 0) {
              try {
                const choice = data.choices[0]
                const msg = choice.message || choice
                let content = msg.content ?? msg.text
                if (Array.isArray(content)) {
                  const textPart = content.find(p => (p && p.type === 'text') || typeof p === 'string')
                  content = textPart && (typeof textPart === 'string' ? textPart : textPart.text) ? (typeof textPart === 'string' ? textPart : textPart.text) : ''
                }
                if (typeof content === 'string' && (content.includes('foodName') || content.includes('food_name'))) {
                  let jsonStr = content.trim()
                  if (jsonStr.startsWith('```json')) jsonStr = jsonStr.slice(7).trim()
                  if (jsonStr.startsWith('```')) jsonStr = jsonStr.slice(3).trim()
                  if (jsonStr.endsWith('```')) jsonStr = jsonStr.slice(0, -3).trim()
                  const start = jsonStr.indexOf('{')
                  const end = jsonStr.lastIndexOf('}') + 1
                  if (start >= 0 && end > start) jsonStr = jsonStr.slice(start, end)
                  const parsed = JSON.parse(jsonStr)
                  const nutrition = parsed.nutrition || parsed.nutrition_facts || {}
                  const healthAdvice = parsed.healthAdvice ?? parsed.health_advice
                  payload = {
                    foodName: parsed.foodName ?? parsed.food_name ?? '未知餐食',
                    ingredients: parsed.ingredients ?? parsed.ingredient_list ?? [],
                    calories: Number(nutrition.calories ?? nutrition.energy ?? 0) || 0,
                    protein: Number(nutrition.protein ?? 0) || 0,
                    fat: Number(nutrition.fat ?? 0) || 0,
                    carbs: Number(nutrition.carbs ?? nutrition.carbohydrates ?? 0) || 0,
                    fiber: Number(nutrition.fiber ?? nutrition.fibre ?? 0) || 0,
                    healthAdvice: Array.isArray(healthAdvice) ? healthAdvice.join('\n') : (healthAdvice || '暂无建议'),
                    healthScore: Number(parsed.healthScore ?? parsed.health_score ?? 3) || 3,
                    confidence: 0.9
                  }
                  console.log('[AI服务] 已从 choices[0].message.content 解析出餐食:', payload.foodName, payload.calories)
                }
              } catch (innerErr) {
                console.warn('[AI服务] 从 choices 解析内层 JSON 失败:', innerErr)
              }
            }
            // 格式1 但 foodName 为“未知餐食”：仍使用 data，避免覆盖
            if (!payload && data.foodName !== undefined) {
              payload = data
            }
          }

          if (payload) {
            if (payload.healthAdvice && Array.isArray(payload.healthAdvice)) {
              payload.healthAdvice = payload.healthAdvice.join('\n')
            }
            console.log('[AI服务] ✅ 返回识别结果:', {
              foodName: payload.foodName,
              ingredients: payload.ingredients,
              calories: payload.calories
            })
            resolve(payload)
          } else {
            console.error('[AI服务] ❌ 识别失败或无有效数据:', result.message || result.data)
            reject(new Error(result.message || result.data?.message || '识别失败'))
          }
        } catch (e) {
          console.error('[AI服务] ❌ 解析响应失败:', e)
          console.error('[AI服务] 原始响应数据:', res.data)
          reject(new Error('解析响应失败: ' + (e && e.message ? e.message : String(e))))
        }
      },
      fail: (err) => {
        let errorMsg = '网络请求失败'
        if (err.errMsg) {
          if (err.errMsg.includes('fail') || err.errMsg.includes('connect')) {
            errorMsg = '无法连接到后端服务，请确认后端服务已启动（http://localhost:5000）'
          } else if (err.errMsg.includes('timeout')) {
            errorMsg = '请求超时，请检查网络连接或重试'
          } else {
            errorMsg = err.errMsg
          }
        }
        reject(new Error(errorMsg))
      }
    })
  })
}

/**
 * 调用大模型API生成个性化健康建议
 * @param {Object} mealData - 餐食数据
 * @param {Object} userProfile - 用户画像
 * @returns {Promise<string>} 健康建议文本
 */
async function generateHealthAdvice(mealData, userProfile) {
  // 这个功能可以在后端实现，前端只需要调用
  return new Promise((resolve, reject) => {
    const app = getApp()
    const apiBaseUrl = app.globalData.apiBaseUrl || 'http://localhost:5000/api'
    
    wx.request({
      url: apiBaseUrl + '/recognition/generate-advice',
      method: 'POST',
      data: {
        mealData: mealData,
        userProfile: userProfile
      },
      header: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + (wx.getStorageSync('token') || '')
      },
      success: (res) => {
        if (res.data.success) {
          resolve(res.data.advice)
        } else {
          reject(new Error(res.data.message || '生成建议失败'))
        }
      },
      fail: reject
    })
  })
}

/**
 * 生成个性化推荐理由（基于AI）
 * @param {Object} meal - 餐食信息
 * @param {Object} userProfile - 用户画像
 * @returns {Promise<Object>} 包含推荐理由的对象
 */
async function generatePersonalizedRecommendationReason(meal, userProfile) {
  return new Promise((resolve, reject) => {
    const app = getApp()
    const apiBaseUrl = app.globalData.apiBaseUrl || 'http://localhost:5000/api'
    
    wx.request({
      url: apiBaseUrl + '/recommendations/personalized-reason',
      method: 'POST',
      data: {
        mealId: meal.mealId,
        mealName: meal.mealName,
        ingredients: meal.ingredients,
        calories: meal.calories,
        protein: meal.protein,
        fat: meal.fat,
        carbs: meal.carbs,
        userProfile: userProfile
      },
      header: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + (wx.getStorageSync('token') || '')
      },
      success: (res) => {
        if (res.statusCode === 200 && res.data.success) {
          resolve({ reason: res.data.data.reason })
        } else {
          reject(new Error(res.data?.message || '生成推荐理由失败'))
        }
      },
      fail: (err) => {
        reject(new Error('请求失败'))
      }
    })
  })
}

/**
 * 获取个性化推荐理由（基于AI生成）
 * @param {Object} meal - 餐食信息
 * @param {Object} userProfile - 用户画像
 * @returns {Promise<string>} 推荐理由
 */
async function getPersonalizedReason(meal, userProfile) {
  return new Promise((resolve, reject) => {
    const app = getApp()
    const apiBaseUrl = app.globalData.apiBaseUrl || 'http://localhost:5000/api'
    
    wx.request({
      url: apiBaseUrl + '/recommendations/personalized-reason',
      method: 'POST',
      data: {
        mealId: meal.mealId,
        userProfile: userProfile
      },
      header: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + (wx.getStorageSync('token') || '')
      },
      success: (res) => {
        if (res.data.success) {
          resolve(res.data.reason)
        } else {
          // 降级方案：使用基础推荐理由
          resolve(meal.recommendationReason || '为您精心推荐的健康餐食')
        }
      },
      fail: () => {
        // 降级方案
        resolve(meal.recommendationReason || '为您精心推荐的健康餐食')
      }
    })
  })
}

module.exports = {
  analyzeMealWithAI,
  generateHealthAdvice,
  generatePersonalizedRecommendationReason,
  getPersonalizedReason
}
