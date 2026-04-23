// custom-tab-bar/index.js
const app = getApp()

Component({
  data: {
    selected: 0,
    tabBarHidden: false,
    color: "#7A7E83",
    selectedColor: "#4CAF50",
    list: [
      {
        pagePath: "pages/recommendation/recommendation",
        text: "餐食推荐",
        iconPath: "/images/餐食.png",
        selectedIconPath: "/images/餐食.png"
      },
      {
        pagePath: "pages/camera/camera",
        text: "拍照",
        iconPath: "/images/拍照 (1).png",
        selectedIconPath: "/images/拍照 (1).png"
      },
      {
        pagePath: "pages/profile/profile",
        text: "我的",
        iconPath: "/images/我的.png",
        selectedIconPath: "/images/我的.png"
      }
    ]
  },
  attached() {
    // 初始化时更新选中状态
    this.updateSelected()
  },
  pageLifetimes: {
    show() {
      // 页面显示时更新选中状态
      this.updateSelected()
    }
  },
  methods: {
    updateSelected() {
      const pages = getCurrentPages()
      if (pages.length === 0) return
      
      const currentPage = pages[pages.length - 1]
      const route = currentPage.route
      
      // 根据路径找到对应的索引
      const index = this.data.list.findIndex(item => item.pagePath === route)
      
      if (index !== -1 && index !== this.data.selected) {
        this.setData({ selected: index })
        // 同步到全局状态
        if (!app.globalData) app.globalData = {}
        app.globalData.tabBarSelected = index
      }
    },
    switchTab(e) {
      const index = parseInt(e.currentTarget.dataset.index)
      
      if (isNaN(index) || index < 0 || index >= this.data.list.length) {
        return
      }
      
      const url = '/' + this.data.list[index].pagePath
      
      // 立即更新选中状态
      this.setData({ selected: index })
      if (!app.globalData) app.globalData = {}
      app.globalData.tabBarSelected = index
      
      wx.switchTab({ 
        url,
        success: () => {
          // 确保状态正确
          this.setData({ selected: index })
          app.globalData.tabBarSelected = index
        },
        fail: () => {
          // 恢复选中状态
          this.updateSelected()
        }
      })
    }
  }
})
