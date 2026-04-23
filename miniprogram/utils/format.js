// utils/format.js
// 通用格式化工具函数

/**
 * 格式化时间显示
 * @param {string} timeStr - ISO时间字符串
 * @returns {string} 格式化后的时间字符串 (MM-DD HH:mm)
 */
function formatTime(timeStr) {
  if (!timeStr) return ''
  try {
    const date = new Date(timeStr)
    const month = (date.getMonth() + 1).toString().padStart(2, '0')
    const day = date.getDate().toString().padStart(2, '0')
    const hours = date.getHours().toString().padStart(2, '0')
    const minutes = date.getMinutes().toString().padStart(2, '0')
    return `${month}-${day} ${hours}:${minutes}`
  } catch (_) {
    return timeStr
  }
}

module.exports = {
  formatTime
}
