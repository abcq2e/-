// pages/profile/record-detail/record-detail.js
const api = require('../../../utils/api.js')
const format = require('../../../utils/format.js')
const { getMealImagePath } = require('../../../utils/mealImages.js')

const SHOW_IMAGE_DEBUG = false // 设为 true 可在控制台打印图片绑定信息，便于排查图文不匹配

Page({
  data: {
    record: null,
    recordId: null,
    loading: true,
    ingredientsText: '',
    adviceLines: [],
    imageError: false,
    fallbackImageUrl: '',
    displayImageUrl: ''  // 显示图：优先生成照，缺失/失败时用 foodName 绑定的食物图
  },

  onLoad(options) {
    if (options.id) {
      this.setData({ recordId: options.id })
      this.loadRecordDetail(options.id)
    } else {
      wx.showToast({
        title: '记录ID缺失',
        icon: 'none'
      })
      setTimeout(() => wx.navigateBack(), 1200)
    }
  },

  async loadRecordDetail(recordId) {
    this.setData({ loading: true })
    try {
      const result = await api.recordApi.getRecordDetail(recordId)
      if (result && result.success) {
        const record = result.data
        const formattedTime = format.formatTime(record.recordTime)
        const ingredientsText = record.ingredients && Array.isArray(record.ingredients)
          ? record.ingredients.join('、')
          : (record.ingredients || '')
        const adviceLines = (() => {
          const raw = record.healthAdvice
          if (!raw) return []
          if (Array.isArray(raw)) return raw.filter(Boolean)
          const str = String(raw).trim()
          if (!str) return []
          return str.split(/\n+|。+/).map(s => s.trim()).filter(Boolean)
        })()
        const fallbackImageUrl = getMealImagePath(record.foodName) || '/images/餐食.png'
        const displayImageUrl = record.imageUrl || record.imagePath || fallbackImageUrl
        if (SHOW_IMAGE_DEBUG) {
          console.log('[record-detail] 图片绑定:', {
            foodName: record.foodName,
            图片来源: record.imageUrl || record.imagePath ? '用户照片' : '映射表fallback',
            displayImageUrl: displayImageUrl ? displayImageUrl.substring(0, 50) + '...' : '空'
          })
        }
        this.setData({
          record: { ...record, formattedTime },
          ingredientsText,
          adviceLines,
          fallbackImageUrl,
          displayImageUrl,
          loading: false,
          imageError: false
        })
      } else {
        this.setData({ loading: false })
        wx.showModal({
          title: '提示',
          content: result?.message || '记录不存在',
          showCancel: false,
          success: () => wx.navigateBack()
        })
      }
    } catch (error) {
      this.setData({ loading: false })
      wx.showModal({
        title: '加载失败',
        content: error.message || '无法加载记录详情，请重试',
        showCancel: true,
        confirmText: '重试',
        cancelText: '返回',
        success: (res) => {
          if (res.confirm) this.loadRecordDetail(recordId)
          else wx.navigateBack()
        }
      })
    }
  },

  onImageError() {
    const { record, fallbackImageUrl } = this.data
    const fb = fallbackImageUrl || (record ? getMealImagePath(record.foodName) : null) || '/images/餐食.png'
    this.setData({ imageError: true, displayImageUrl: fb })
  },

  onDelete() {
    wx.showModal({
      title: '确认删除',
      content: '确定要删除这条记录吗？',
      success: async (res) => {
        if (res.confirm) {
          try {
            wx.showLoading({ title: '删除中...' })
            const result = await api.recordApi.deleteRecord(this.data.recordId)
            wx.hideLoading()
            
            if (result.success) {
              wx.showToast({
                title: '删除成功',
                icon: 'success'
              })
              // 触发上一页刷新
              const pages = getCurrentPages()
              const prevPage = pages[pages.length - 2]
              if (prevPage && prevPage.loadRecords) {
                prevPage.loadRecords()
              }
      setTimeout(() => wx.navigateBack(), 1200)
            } else {
              wx.showToast({
                title: '删除失败',
                icon: 'none'
              })
            }
          } catch (error) {
            wx.hideLoading()
            wx.showToast({
              title: '删除失败',
              icon: 'none'
            })
          }
        }
      }
    })
  }
})
