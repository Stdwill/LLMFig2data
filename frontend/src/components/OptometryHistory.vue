<template>
  <div class="history-container">
    <header class="header">
      <h2>👁️ 历史验光记录</h2>
      <button @click="fetchHistory" :disabled="isLoading" class="refresh-button">
        <span v-if="isLoading">加载中...</span>
        <span v-else>刷新数据</span>
      </button>
    </header>

    <p v-if="isLoading && historyRecords.length === 0" class="loading-status">
      正在从服务器加载数据...
    </p>

    <div v-if="historyRecords.length > 0" class="record-list">
      <div
        v-for="record in historyRecords"
        :key="record._id"
        class="record-card"
        @click="toggleDetails(record._id)"
      >
        <div class="card-header">
          <span class="timestamp">
            {{ formatTime(record.timestamp) }}
          </span>
          <span class="pd-badge">
            PD: {{ record.optometryData.pd || 'N/A' }}
          </span>
        </div>

        <div class="card-body">
          <div class="eye-summary right-eye">
            <span class="eye-label">R (右眼)</span>
            <span class="sph-value">{{ record.optometryData.right_eye.far.sph || '0.00' }}</span>
          </div>
          <div class="eye-summary left-eye">
            <span class="eye-label">L (左眼)</span>
            <span class="sph-value">{{ record.optometryData.left_eye.far.sph || '0.00' }}</span>
          </div>
        </div>

        <div v-if="expandedId === record._id" class="details-section">
          <h4>详细数据:</h4>
          <table class="details-table">
            <thead>
              <tr>
                <th>眼别</th>
                <th>SPH (球镜)</th>
                <th>CYL (柱镜)</th>
                <th>AXS (轴位)</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>右眼 (R)</td>
                <td>{{ record.optometryData.right_eye.far.sph }}</td>
                <td>{{ record.optometryData.right_eye.far.cyl }}</td>
                <td>{{ record.optometryData.right_eye.far.axs }}</td>
              </tr>
              <tr>
                <td>左眼 (L)</td>
                <td>{{ record.optometryData.left_eye.far.sph }}</td>
                <td>{{ record.optometryData.left_eye.far.cyl }}</td>
                <td>{{ record.optometryData.left_eye.far.axs }}</td>
              </tr>
            </tbody>
          </table>
          <p class="file-id-info">Coze ID: {{ record.originalFileId }}</p>
        </div>
        <div class="expand-indicator">
            {{ expandedId === record._id ? '收起 ▲' : '展开 ▼' }}
        </div>
      </div>
    </div>

    <p v-else-if="!isLoading" class="empty-status">
      暂无历史验光记录。请上传数据。
    </p>

  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import axios from 'axios';

// 定义数据类型 (简化版，包含关键字段)
interface OptometryRecord {
    _id: string;
    originalFileId: string;
    optometryData: {
        right_eye: { far: { sph: string; cyl: string; axs: string; } };
        left_eye: { far: { sph: string; cyl: string; axs: string; } };
        pd: string;
    };
    timestamp: string;
    rightSph: number; // 数据库中提取的字段
}

// 🚨 局域网 API 端点：请替换为你的电脑实际 IPv4 地址
const HISTORY_API_ENDPOINT = 'http://localhost:3000/api/history';

// --- 状态变量 ---
const historyRecords = ref<OptometryRecord[]>([]);
const isLoading = ref(false);
const expandedId = ref<string | null>(null); // 用于控制卡片展开/收起

// --- 方法 ---

/**
 * 格式化 ISO 时间字符串为用户可读格式
 */
const formatTime = (isoString: string): string => {
    if (!isoString) return 'N/A';
    // 使用 JS Date 对象格式化，更健壮
    const date = new Date(isoString);
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    const h = String(date.getHours()).padStart(2, '0');
    const min = String(date.getMinutes()).padStart(2, '0');

    return `${y}-${m}-${d} ${h}:${min}`;
};

/**
 * 切换卡片的详细信息展开状态
 */
const toggleDetails = (id: string) => {
    if (expandedId.value === id) {
        expandedId.value = null;
    } else {
        expandedId.value = id;
    }
};

/**
 * 从后端获取历史记录数据
 */
const fetchHistory = async () => {
    if (isLoading.value) return;
    isLoading.value = true;

    try {
        const response = await axios.get(HISTORY_API_ENDPOINT);

        if (response.data.success) {
            // 确保数据类型正确
            historyRecords.value = response.data.data as OptometryRecord[];
            console.log('历史记录加载成功:', historyRecords.value.length, '条');
        } else {
            console.error('获取历史记录失败:', response.data.message);
        }
    } catch (e) {
        console.error("获取历史记录时发生网络错误或异常:", e);
    } finally {
        isLoading.value = false;
    }
};

// --- 生命周期 ---
onMounted(fetchHistory);

</script>

<style scoped>
/* -------------------------------------- */
/* 整体布局和头部 */
/* -------------------------------------- */
.history-container {
    max-width: 600px;
    margin: 0 auto;
    padding: 15px;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
    background-color: #f7f7f7; /* 浅灰色背景，适合手机端 */
}

.header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 20px;
}

.header h2 {
    font-size: 1.5em;
    color: #333;
    margin: 0;
}

.refresh-button {
    padding: 8px 12px;
    font-size: 0.9em;
    background-color: #007bff;
    color: white;
    border: none;
    border-radius: 6px;
    cursor: pointer;
    transition: background-color 0.2s;
}

.refresh-button:disabled {
    background-color: #a0c4ff;
}

.loading-status, .empty-status {
    text-align: center;
    color: #666;
    margin-top: 30px;
}

/* -------------------------------------- */
/* 卡片列表 */
/* -------------------------------------- */
.record-card {
    background: white;
    border-radius: 12px;
    box-shadow: 0 4px 10px rgba(0, 0, 0, 0.08);
    margin-bottom: 15px;
    padding: 15px;
    transition: transform 0.2s, box-shadow 0.2s;
    cursor: pointer;
    border-left: 5px solid #42b983; /* 强调色 */
}

.record-card:active {
    transform: translateY(1px);
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

/* 卡片头部 */
.card-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 0.9em;
    color: #666;
    margin-bottom: 10px;
    border-bottom: 1px dashed #eee;
    padding-bottom: 5px;
}

.pd-badge {
    background-color: #ffc107; /* 醒目的黄色 */
    color: #333;
    padding: 3px 8px;
    border-radius: 4px;
    font-weight: bold;
}

/* 卡片主体：摘要数据 */
.card-body {
    display: flex;
    justify-content: space-around;
    align-items: center;
}

.eye-summary {
    text-align: center;
    padding: 10px 0;
    width: 45%;
    border-right: 1px solid #f0f0f0;
}

.eye-summary:last-child {
    border-right: none;
}

.eye-label {
    display: block;
    font-size: 0.8em;
    color: #888;
    margin-bottom: 3px;
}

.sph-value {
    font-size: 1.8em;
    font-weight: 700;
    color: #35495e; /* Vue 颜色 */
}

/* 展开指示器 */
.expand-indicator {
    text-align: center;
    font-size: 0.8em;
    color: #007bff;
    padding-top: 5px;
}

/* -------------------------------------- */
/* 详细信息表格 */
/* -------------------------------------- */
.details-section {
    margin-top: 10px;
    padding-top: 10px;
    border-top: 1px solid #eee;
    overflow-x: auto; /* 防止表格溢出手机屏幕 */
}

.details-section h4 {
    font-size: 1em;
    color: #333;
    margin: 5px 0 10px 0;
}

.details-table {
    width: 100%;
    border-collapse: collapse;
    font-size: 0.9em;
}

.details-table th, .details-table td {
    padding: 8px 5px;
    text-align: center;
    border-bottom: 1px solid #f0f0f0;
}

.details-table th {
    background-color: #f8f8f8;
    color: #555;
    font-weight: 600;
}

.file-id-info {
    font-size: 0.7em;
    color: #999;
    margin-top: 10px;
    word-break: break-all;
}
</style>
