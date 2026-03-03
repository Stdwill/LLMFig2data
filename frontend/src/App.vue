<script setup lang="ts">
import { useRoute } from 'vue-router'; // 🚀 关键：导入 useRoute 钩子

const route = useRoute(); // 获取当前的路由对象
</script>

<template>
  <div id="app">

    <header class="global-header">
      <h1>👓 验光单数据化助手</h1>

      <div class="nav-links">
        <router-link to="/history" class="history-nav-link" :class="{ active: route.path === '/history' }">
          验光历史
        </router-link>
        <router-link to="/order-history" class="history-nav-link" :class="{ active: route.path === '/order-history' }">
          订单历史
        </router-link>
      </div>
    </header>

    <router-view />
  </div>
</template>

<style>
/* 🚨 注意：样式与之前保持一致，确保链接可见 */
#app {
  font-family: Avenir, Helvetica, Arial, sans-serif;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  text-align: center;
  color: #2c3e50;
  padding-top: 20px;
}

.global-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    max-width: 800px;
    margin: 0 auto 25px auto;
    padding: 0 15px;
}

h1 {
  margin: 0;
  font-size: 1.5em;
}

.nav-links {
    display: flex;
    gap: 10px;
    align-items: center;
}

.history-nav-link {
    text-decoration: none;
    padding: 8px 12px;
    font-size: 0.9em;
    background-color: #007bff;
    color: white;
    border-radius: 6px;
    transition: background-color 0.2s;
    white-space: nowrap;
}

.history-nav-link:hover {
    background-color: #0056b3;
}

.history-nav-link.active {
    background-color: #0056b3;
    font-weight: bold;
}
</style>
