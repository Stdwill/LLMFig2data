import { createApp } from 'vue'

import App from './App.vue'
import { createRouter, createWebHistory } from 'vue-router'

// 导入你的组件，它们现在都在 components 目录下
import ImageUpload from './components/ImageUpload.vue'
import OptometryHistory from './components/OptometryHistory.vue'
import OrderUpload from './components/OrderUpload.vue'
import OrderHistory from './components/OrderHistory.vue'

// 1. 定义路由映射
const routes = [
  {
    path: '/',
    name: 'Upload',
    component: ImageUpload // 确保路径是 '/'
  },
  {
    path: '/history',
    name: 'History',
    component: OptometryHistory
  },
  {
    path: '/order',
    name: 'OrderUpload',
    component: OrderUpload
  },
  {
    path: '/order-history',
    name: 'OrderHistory',
    component: OrderHistory
  },
]

// 2. 创建路由实例
const router = createRouter({
  // 使用 HTML5 History 模式
  history: createWebHistory(),
  routes,
})

// 3. 创建应用并挂载路由
const app = createApp(App)
app.use(router) // 注册路由
app.mount('#app')
