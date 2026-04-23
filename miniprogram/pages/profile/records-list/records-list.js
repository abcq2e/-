// pages/profile/records-list/records-list.js
const api = require('../../../utils/api.js')
const format = require('../../../utils/format.js')
const { getMealImagePath } = require('../../../utils/mealImages.js')
const app = getApp()

Page({
  data: {
    records: [],
    loading: false
  },

  onLoad() {
    this.loadRecords()
  },

  onShow() {
    if (!this.data.records || this.data.records.length === 0) {
      this.loadRecords()
    }
  },

  async loadRecords() {
    this.setData({ loading: true })
    try {
      const userId = app.getUserInfo()?.userId || 'guest'
      const result = await api.recordApi.getRecords({ userId })
      if (result.success) {
        const records = result.data.map(record => {
          const nameForImage = record.foodName || record.mealName || ''
          const imageUrl = record.imageUrl || getMealImagePath(nameForImage)
          return {
            ...record,
            imageUrl,
            formattedTime: format.formatTime(record.recordTime)
          }
        })
        this.setData({ records, loading: false })
      } else {
        this.setData({ loading: false })
      }
    } catch (_) {
      this.setData({ loading: false })
    }
  },

  viewRecordDetail(e) {
    const recordId = e.currentTarget.dataset.id
    if (!recordId) return
    wx.navigateTo({
      url: `/pages/profile/record-detail/record-detail?id=${recordId}`
    })
  },

})
