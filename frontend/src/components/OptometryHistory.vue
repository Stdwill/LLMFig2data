<template>
  <div class="history-container">
    <header class="header">
      <h2>👁️ 历史验光记录</h2>
      <div class="header-buttons">
        <button @click="goToHome" class="home-button">
          首页
        </button>
        <button @click="fetchHistory" :disabled="isLoading" class="refresh-button">
          <span v-if="isLoading">加载中...</span>
          <span v-else>刷新数据</span>
        </button>
      </div>
    </header>

    <div class="search-bar">
      <input
        v-model="searchKey"
        placeholder="输入客户姓名或手机号查询"
        @keyup.enter="fetchHistory"
        class="search-input"
      />
      <button @click="fetchHistory" :disabled="isLoading" class="search-button">
        查询
      </button>
    </div>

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
          <span class="customer-name">
            客户: {{ record.customerId?.name || '未知客户' }}
            <span v-if="record.customerId?.phone" class="customer-phone">
                ({{ record.customerId.phone }})
            </span>
          </span>

          <span class="timestamp">
            <span>
                {{ formatTime(record.timestamp) }}
            </span>
            <span class="pd-badge">
              PD: {{ record.optometryData.pd || 'N/A' }}
            </span>
          </span>
        </div>

        <div class="card-body">
          <div class="eye-summary right-eye">
            <span class="eye-label">R (右眼)</span>
            <span class="sph-value">{{ record.optometryData.right_eye?.far?.sph || '0.00' }}</span>
          </div>
          <div class="eye-summary left-eye">
            <span class="eye-label">L (左眼)</span>
            <span class="sph-value">{{ record.optometryData.left_eye?.far?.sph || '0.00' }}</span>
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
                <td>{{ record.optometryData.right_eye?.far?.sph || 'N/A' }}</td>
                <td>{{ record.optometryData.right_eye?.far?.cyl || 'N/A' }}</td>
                <td>{{ record.optometryData.right_eye?.far?.axs || 'N/A' }}</td>
              </tr>
              <tr>
                <td>左眼 (L)</td>
                <td>{{ record.optometryData.left_eye?.far?.sph || 'N/A' }}</td>
                <td>{{ record.optometryData.left_eye?.far?.cyl || 'N/A' }}</td>
                <td>{{ record.optometryData.left_eye?.far?.axs || 'N/A' }}</td>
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
import { useRouter } from 'vue-router';

const router = useRouter();

const goToHome = () => {
  router.push('/');
};

// 🚀 客户信息接口
interface CustomerInfo {
    _id: string;
    name: string;
    phone?: string;
}

// 验光记录接口
interface OptometryRecord {
    _id: string;
    originalFileId: string;
    customerId: CustomerInfo;
    optometryData: {
        right_eye: { far: { sph: string; cyl: string; axs: string; } };
        left_eye: { far: { sph: string; cyl: string; axs: string; } };
        pd: string;
    };
    timestamp: string;
    rightSph: number;
}

// 🚨 局域网 API 端点：请替换为你的电脑实际 IPv4 地址
const HISTORY_API_ENDPOINT = 'http://localhost:3000/api/history';

// --- 状态变量 ---
const historyRecords = ref<OptometryRecord[]>([]);
const isLoading = ref(false);
const expandedId = ref<string | null>(null);
// 🚀 新增：搜索关键词
const searchKey = ref('');

// --- 方法 ---

/**
 * 格式化 ISO 时间字符串为用户可读格式
 */
const formatTime = (isoString: string): string => {
    if (!isoString) return 'N/A';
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
 * 从后端获取历史记录数据，支持搜索
 */
const fetchHistory = async () => {
    if (isLoading.value) return;
    isLoading.value = true;

    // 🚀 构造查询 URL
    let url = HISTORY_API_ENDPOINT;
    const key = searchKey.value.trim();

    if (key) {
        // 如果有搜索关键词，将其作为 query 参数添加到 URL
        url = `${HISTORY_API_ENDPOINT}?searchKey=${encodeURIComponent(key)}`;
    }

    try {
        const response = await axios.get(url);

        if (response.data.success) {
            historyRecords.value = response.data.data as OptometryRecord[];
            console.log('历史记录加载成功:', historyRecords.value.length, '条');
            if (key && historyRecords.value.length === 0) {
                 alert(`未找到匹配 "${key}" 的客户验光记录。`);
            }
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
    background-color: #f7f7f7;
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

.header-buttons {
    display: flex;
    gap: 10px;
    align-items: center;
}

.home-button {
    padding: 8px 12px;
    font-size: 0.9em;
    background-color: #42b983;
    color: white;
    border: none;
    border-radius: 6px;
    cursor: pointer;
    transition: background-color 0.2s;
}

.home-button:hover {
    background-color: #35495e;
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
/* 🚀 搜索栏样式 */
/* -------------------------------------- */
.search-bar {
    display: flex;
    gap: 10px;
    margin-bottom: 20px;
}

.search-input {
    flex-grow: 1;
    padding: 10px;
    border: 1px solid #ccc;
    border-radius: 6px;
    font-size: 1em;
}

.search-button {
    padding: 10px 15px;
    background-color: #28a745; /* 绿色按钮 */
    color: white;
    border: none;
    border-radius: 6px;
    cursor: pointer;
    transition: background-color 0.2s;
    font-size: 1em;
}

.search-button:disabled {
    background-color: #90ee90;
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
    border-left: 5px solid #42b983;
}

.record-card:active {
    transform: translateY(1px);
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

/* 卡片头部 - 垂直堆叠 */
.card-header {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    font-size: 0.9em;
    color: #666;
    margin-bottom: 10px;
    border-bottom: 1px dashed #eee;
    padding-bottom: 5px;
}

/* 客户姓名样式 */
.customer-name {
    font-weight: bold;
    color: #35495e;
    font-size: 1.1em;
    margin-bottom: 5px;
}

.customer-phone {
    font-weight: normal;
    font-size: 0.9em;
    color: #007bff;
}

/* 时间戳容器：用于水平排列时间和 PD Badge */
.timestamp {
    display: flex;
    justify-content: space-between;
    width: 100%;
    margin-top: 5px;
    color: #999;
}

/* PD badge 样式 */
.pd-badge {
    background-color: #ffc107;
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
    color: #35495e;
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
    overflow-x: auto;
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
