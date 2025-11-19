<template>
  <div class="upload-container">
    <h2>📸 验光单识别工具</h2>

    <input
      type="file"
      accept="image/*"
      capture="camera"  @change="handleFileChange"
      ref="fileInput"
      style="display: none;"
    />

    <button @click="triggerFileInput" :disabled="isLoading">
      {{ isLoading ? '正在处理...' : '拍照或选择验光单' }}
    </button>

    <p v-if="uploadStatus" class="status-message">{{ uploadStatus }}</p>

    <div v-if="structuredData" class="result-box">
      <h3>👓 解析结果：</h3>
      <pre>{{ JSON.stringify(structuredData, null, 2) }}</pre>

      <p v-if="cozeFileId">Coze 文件 ID: {{ cozeFileId }}</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import axios from 'axios';
import imageCompression from 'browser-image-compression';

// --- 状态变量 ---
const fileInput = ref<HTMLInputElement | null>(null);
const isLoading = ref(false);
const uploadStatus = ref('');
const structuredData = ref<any>(null);
const cozeFileId = ref<string | null>(null);

// 📢 API 端点，指向您的 Node.js 后端服务
const API_ENDPOINT = 'http://10.129.30.67:3000/api/process-optometry';

/**
 * 触发隐藏的文件输入框点击事件
 */
const triggerFileInput = () => {
  fileInput.value?.click();
};

/**
 * 处理文件输入框 change 事件
 */
const handleFileChange = async (event: Event) => {
  const target = event.target as HTMLInputElement;
  const file = target.files?.[0];

  // 清空之前的状态和数据
  structuredData.value = null;
  cozeFileId.value = null;

  if (!file) {
    uploadStatus.value = '未选择文件。';
    if (fileInput.value) {
      fileInput.value.value = '';
    }
    return;
  }

  // 🚨 修复 2 & 3: 补充初始状态设置和 options 变量定义
  uploadStatus.value = `文件大小: ${(file.size / 1024 / 1024).toFixed(2)} MB. 正在压缩...`;
  isLoading.value = true;

  const options = {
    maxSizeMB: 1, // 压缩后最大文件大小为 1MB
    maxWidthOrHeight: 1920, // 最大宽度或高度
    useWebWorker: true,
    fileType: 'image/jpeg',
  };

  try {

    // 执行压缩
    const compressedFile = await imageCompression(file, options);

    // 🚨 修复 4: 补充状态更新
    uploadStatus.value = `压缩完成，新大小: ${(compressedFile.size / 1024 / 1024).toFixed(2)} MB. 正在上传到后端...`;

    // 2. 上传到后端 API
    await uploadFileToAPI(compressedFile);

    // 📢 成功后才重置 input value
    if (fileInput.value) {
      fileInput.value.value = '';
    }

  } catch (error) {
    // 🚨 修复 5: 补充类型安全的错误处理逻辑
    let errorMessage = '未知错误';
    if (error instanceof Error) {
        errorMessage = error.message;
    } else if (typeof error === 'string') {
        errorMessage = error;
    }

    uploadStatus.value = `处理失败：${errorMessage}`;
    console.error('Upload Error:', error);

  } finally {
    isLoading.value = false;
  }
};

/**
 * 使用 axios 上传文件到您的后端服务
 */
const uploadFileToAPI = async (file: File | Blob) => {
  const formData = new FormData();
  // 后端配置 (server.js) 要求字段名必须是 'image'
  formData.append('image', file, 'optometry_scan.jpeg');

  try {
    const response = await axios.post(API_ENDPOINT, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      onUploadProgress: (progressEvent) => {
        const percent = Math.round((progressEvent.loaded * 100) / (progressEvent.total ?? 1));
        uploadStatus.value = `上传中... ${percent}%`;
      },
    });

    const data = response.data;

    if (data.success) {
      structuredData.value = data.data;
      cozeFileId.value = data.coze_file_id;
      uploadStatus.value = '✅ 识别成功！';
    } else {
      // 后端返回 success: false 的情况
      throw new Error(data.message || '后端处理失败。');
    }

  } catch (error) {
    // 📢 使用 Axios 类型保护
    if (axios.isAxiosError(error) && error.response) {
      const errorMessage = error.response.data?.message || `服务器返回错误: ${error.response.status}`;
      // 🚨 修复 6: 确保抛出的是标准的 Error 对象，方便外层 catch 捕获 message
      throw new Error(errorMessage);
    }
    // 确保其他类型错误也作为 Error 抛出
    if (error instanceof Error) {
        throw error;
    } else {
        throw new Error(String(error));
    }
  }
};
</script>

<style scoped>
/* (样式代码保持不变) */
.upload-container {
  max-width: 400px;
  margin: 20px auto;
  padding: 20px;
  text-align: center;
  border: 1px solid #e0e0e0;
  border-radius: 12px;
  background: #ffffff;
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.05);
}

button {
  padding: 12px 25px;
  margin: 15px 0;
  font-size: 16px;
  font-weight: bold;
  cursor: pointer;
  background-color: #42b983; /* Vue 绿色 */
  color: white;
  border: none;
  border-radius: 6px;
}

button:disabled {
  background-color: #a0a0a0;
  cursor: not-allowed;
}

.status-message {
    color: #007bff;
    font-size: 0.9em;
    min-height: 1.2em;
}

.result-box {
  margin-top: 25px;
  padding: 15px;
  border: 1px solid #42b983;
  border-radius: 8px;
  text-align: left;
  background-color: #f7fffb;
  overflow-x: auto;
}

pre {
  white-space: pre-wrap;
  word-wrap: break-word;
  font-size: 0.85em;
  color: #333;
  background: #eee;
  padding: 10px;
  border-radius: 4px;
}
</style>
