/**
 * 测试后端连接的工具函数
 * 用于诊断小程序是否能连接到后端服务
 */

const app = getApp()

/**
 * 测试后端连接
 * @returns {Promise<Object>} 测试结果
 */
function testBackendConnection() {
  return new Promise((resolve) => {
    const apiBaseUrl = (app && app.globalData && app.globalData.apiBaseUrl) || 'http://127.0.0.1:5000/api'
    const testUrl = apiBaseUrl.replace('/api', '') + '/api/health'
    
    console.log('🔍 开始测试后端连接...')
    console.log('📍 测试URL:', testUrl)
    
    wx.request({
      url: testUrl,
      method: 'GET',
      timeout: 5000,
      success: (res) => {
        console.log('✅ 后端连接成功！')
        console.log('📊 响应状态码:', res.statusCode)
        console.log('📦 响应数据:', res.data)
        
        resolve({
          success: true,
          statusCode: res.statusCode,
          data: res.data,
          message: '后端连接正常'
        })
      },
      fail: (err) => {
        console.error('❌ 后端连接失败！')
        console.error('🔴 错误信息:', err)
        
        let errorMsg = '未知错误'
        if (err.errMsg) {
          if (err.errMsg.includes('fail') || err.errMsg.includes('connect')) {
            errorMsg = '无法连接到后端服务，请确认后端服务已启动（http://127.0.0.1:5000）'
          } else if (err.errMsg.includes('timeout')) {
            errorMsg = '连接超时，请检查网络或后端服务状态'
          } else {
            errorMsg = err.errMsg
          }
        }
        
        resolve({
          success: false,
          error: err,
          message: errorMsg
        })
      }
    })
  })
}

/**
 * 测试识别接口连接（不上传图片，只测试连接）
 * @returns {Promise<Object>} 测试结果
 */
function testRecognitionConnection() {
  return new Promise((resolve) => {
    const apiBaseUrl = (app && app.globalData && app.globalData.apiBaseUrl) || 'http://127.0.0.1:5000/api'
    const testUrl = apiBaseUrl + '/recognition/ai-analyze'
    
    console.log('🔍 开始测试识别接口连接...')
    console.log('📍 测试URL:', testUrl)
    
    // 创建一个空的请求来测试连接（会失败，但可以看到错误类型）
    wx.request({
      url: testUrl,
      method: 'POST',
      timeout: 5000,
      success: (res) => {
        console.log('✅ 识别接口可访问')
        console.log('📊 响应状态码:', res.statusCode)
        
        resolve({
          success: true,
          statusCode: res.statusCode,
          message: '识别接口可访问（但需要上传图片才能正常识别）'
        })
      },
      fail: (err) => {
        console.error('❌ 识别接口连接失败！')
        console.error('🔴 错误信息:', err)
        
        let errorMsg = '未知错误'
        if (err.errMsg) {
          if (err.errMsg.includes('fail') || err.errMsg.includes('connect')) {
            errorMsg = '无法连接到识别接口，请确认后端服务已启动'
          } else if (err.errMsg.includes('timeout')) {
            errorMsg = '连接超时'
          } else {
            errorMsg = err.errMsg
          }
        }
        
        resolve({
          success: false,
          error: err,
          message: errorMsg
        })
      }
    })
  })
}

module.exports = {
  testBackendConnection,
  testRecognitionConnection
}
