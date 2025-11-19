// /frontend/vite.config.js

import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    vue(),
    vueDevTools(),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    },
  },

  // 🚨 新增配置：允许局域网（手机）访问
  server: {
    // 监听所有网络接口，允许外部设备通过 IP 地址访问
    host: '0.0.0.0',
    port: 5173,      // 保持前端端口不变
  }
})
