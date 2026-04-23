// pages/splash/splash.js - 备用启动页（入口已改为推荐页，推荐页内做自定义启动过渡以消除白屏；本页保留供直接打开或兼容）
const app = getApp()
const api = require('../../utils/api.js')

Page({
  data: {
    exit: false
  },

  onLoad() {
    // splash 期间预拉推荐数据，进入推荐页时直接用，避免白屏
    const userInfo = app.getUserInfo()
    const userId = userInfo ? userInfo.userId : null
    api.recommendationApi.getRecommendations({ userId: userId }).then(result => {
      app.globalData.preloadedRecommendations = result
    }).catch(() => {
      app.globalData.preloadedRecommendations = null
    })

    // logo 动效缩短：0.8s + 停留 0.7s，尽量等预拉完成后再淡出并跳转，减少白屏
    const ANIM_DURATION = 800
    const STAY_DURATION = 700
    const FADE_DURATION = 400
    const WAIT_FOR_PRELOAD_MS = 2200 // 最多等 2.2s（含动效+停留）再淡出，给接口时间

    const startFadeAt = Math.max(ANIM_DURATION + STAY_DURATION, WAIT_FOR_PRELOAD_MS - FADE_DURATION)

    const doFadeAndSwitch = () => {
      this.setData({ exit: true })
      // 提前约 80ms 触发 switchTab，让推荐页在淡出结束前就开始渲染，减少切过去后的几帧白屏
      const switchDelay = Math.max(0, FADE_DURATION - 80)
      this._timer2 = setTimeout(() => {
        wx.switchTab({
          url: '/pages/recommendation/recommendation',
          fail: () => wx.redirectTo({ url: '/pages/recommendation/recommendation' })
        })
      }, switchDelay)
    }

    this._timer = setTimeout(() => {
      if (app.globalData.preloadedRecommendations != null) {
        doFadeAndSwitch()
        return
      }
      const deadline = Date.now() + Math.max(0, startFadeAt - (ANIM_DURATION + STAY_DURATION))
      const check = () => {
        if (app.globalData.preloadedRecommendations != null || Date.now() >= deadline) {
          doFadeAndSwitch()
          return
        }
        this._pollTimer = setTimeout(check, 80)
      }
      check()
    }, startFadeAt)
  },

  onUnload() {
    if (this._timer) clearTimeout(this._timer)
    if (this._timer2) clearTimeout(this._timer2)
    if (this._pollTimer) clearTimeout(this._pollTimer)
  }
})
