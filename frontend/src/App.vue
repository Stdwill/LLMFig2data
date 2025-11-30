<script setup lang="ts">
import { computed } from 'vue';
import { useRoute } from 'vue-router'; // 🚀 关键：导入 useRoute 钩子

const route = useRoute(); // 获取当前的路由对象

// 1. 动态计算链接的目标路径
const navToPath = computed(() => {
    // 如果当前路径是 /history，则链接目标是根路径 '/'
    // 否则，链接目标是 /history
    return route.path === '/history' ? '/' : '/history';
});

// 2. 动态计算链接的文本
const navLinkText = computed(() => {
    // 如果当前路径是 /history，则显示 '去上传'
    // 否则，显示 '历史记录'
    return route.path === '/history' ? '去上传' : '历史记录';
});
</script>

<template>
  <div id="app">

    <header class="global-header">
      <h1>👓 验光单数据化助手</h1>

      <router-link :to="navToPath" class="history-nav-link">
        {{ navLinkText }}
      </router-link>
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
    max-width: 600px;
    margin: 0 auto 25px auto;
    padding: 0 15px;
}

h1 {
  margin: 0;
  font-size: 1.5em;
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
</style>
