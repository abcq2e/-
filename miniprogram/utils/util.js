// utils/util.js

/**
 * 格式化日期
 */
const formatTime = date => {
  const year = date.getFullYear()
  const month = date.getMonth() + 1
  const day = date.getDate()
  const hour = date.getHours()
  const minute = date.getMinutes()
  const second = date.getSeconds()

  return `${[year, month, day].map(formatNumber).join('-')} ${[hour, minute, second].map(formatNumber).join(':')}`
}

const formatNumber = n => {
  n = n.toString()
  return n[1] ? n : `0${n}`
}

/**
 * 格式化日期（仅日期部分）
 */
const formatDate = date => {
  const year = date.getFullYear()
  const month = date.getMonth() + 1
  const day = date.getDate()

  return `${[year, month, day].map(formatNumber).join('-')}`
}

/**
 * 计算BMI
 */
const calculateBMI = (height, weight) => {
  const heightInMeters = height / 100
  return weight / (heightInMeters * heightInMeters)
}

/**
 * 计算BMR（基础代谢率）
 */
const calculateBMR = (age, height, weight, gender) => {
  if (gender === '男') {
    return 88.362 + (13.397 * weight) + (4.799 * height) - (5.677 * age)
  } else {
    return 447.593 + (9.247 * weight) + (3.098 * height) - (4.330 * age)
  }
}

/**
 * 获取BMI分类
 */
const getBMICategory = (bmi) => {
  if (bmi < 18.5) return { category: '偏瘦', color: '#4CAF50' }
  if (bmi < 24) return { category: '正常', color: '#4CAF50' }
  if (bmi < 28) return { category: '偏胖', color: '#FF9800' }
  return { category: '肥胖', color: '#ff4444' }
}

module.exports = {
  formatTime,
  formatDate,
  calculateBMI,
  calculateBMR,
  getBMICategory
}
