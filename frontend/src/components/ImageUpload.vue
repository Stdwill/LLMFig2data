<template>
  <div class="upload-container">
    <h2>📸 验光单数据化助手</h2>

    <input
      type="file"
      accept="image/*"
      capture="camera"
      @change="handleFileChange"
      ref="fileInput"
      style="display: none;"
    />

    <button @click="triggerFileInput" :disabled="isLoading || !!structuredData">
      {{ isLoading ? '正在处理...' : structuredData ? '重新上传' : '拍照或选择验光单' }}
    </button>

    <p v-if="uploadStatus" class="status-message">{{ uploadStatus }}</p>

    <div v-if="structuredData" class="edit-box">
      <h3>👓 验光数据校对与编辑：</h3>

      <div class="eye-section right-eye">
        <h4>右眼 (R) - 远视力</h4>
        <label>SPH (球镜):
            <input
                type="text"
                :value="formatNumber(structuredData.right_eye.far.sph, true)"
                @input="structuredData.right_eye.far.sph = $event.target.value"
            >
        </label>
        <label>CYL (柱镜):
            <input
                type="text"
                :value="formatNumber(structuredData.right_eye.far.cyl, true)"
                @input="structuredData.right_eye.far.cyl = $event.target.value"
            >
        </label>
        <label>AXS (轴位):
            <input
                type="text"
                :value="formatNumber(structuredData.right_eye.far.axs, false)"
                @input="structuredData.right_eye.far.axs = $event.target.value"
            >
        </label>
      </div>

      <div class="eye-section left-eye">
        <h4>左眼 (L) - 远视力</h4>
        <label>SPH (球镜):
            <input
                type="text"
                :value="formatNumber(structuredData.left_eye.far.sph, true)"
                @input="structuredData.left_eye.far.sph = $event.target.value"
            >
        </label>
        <label>CYL (柱镜):
            <input
                type="text"
                :value="formatNumber(structuredData.left_eye.far.cyl, true)"
                @input="structuredData.left_eye.far.cyl = $event.target.value"
            >
        </label>
        <label>AXS (轴位):
            <input
                type="text"
                :value="formatNumber(structuredData.left_eye.far.axs, false)"
                @input="structuredData.left_eye.far.axs = $event.target.value"
            >
        </label>
      </div>

      <div class="pd-section">
        <h4>PD (瞳距)</h4>
        <label>PD:
            <input
                type="text"
                :value="formatNumber(structuredData.pd, false)"
                @input="structuredData.pd = $event.target.value"
            >
        </label>
      </div>

      <button @click="saveEditedData" class="save-button">保存校对结果</button>

      <p v-if="cozeFileId" class="coze-id">Coze 文件 ID: {{ cozeFileId }}</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import axios from 'axios';
import imageCompression from 'browser-image-compression';
import { useRouter } from 'vue-router';
const router = useRouter();

// 定义一个基础结构和类型
interface OptometryData {
    right_eye: { far: { sph: string | number; cyl: string | number; axs: string | number; } };
    left_eye: { far: { sph: string | number; cyl: string | number; axs: string | number; } };
    pd: string | number;
}
const DEFAULT_DATA: OptometryData = {
    right_eye: { far: { sph: '', cyl: '', axs: '' } },
    left_eye: { far: { sph: '', cyl: '', axs: '' } },
    pd: ''
};

// --- 状态变量 ---
const fileInput = ref<HTMLInputElement | null>(null);
const isLoading = ref(false);
const uploadStatus = ref('');
const structuredData = ref<OptometryData | null>(null);
const cozeFileId = ref<string | null>(null);

// 🚨 局域网 API 端点：请替换为你的电脑实际 IPv4 地址
const API_ENDPOINT = 'http://10.129.30.67:3000/api/process-optometry';

/**
 * 格式化数字：如果需要小数，则格式化为两位小数；否则，返回原始值。
 */
const formatNumber = (value: any, isDecimal: boolean = false): string => {
    // 如果值是空字符串或null，直接返回空字符串
    if (value === null || value === '') {
        return '';
    }

    // 如果输入框正在被编辑，我们不需要格式化，以避免光标跳动。
    // 这里使用一个简单的判断，但这并非最严谨的方式，最佳是使用 computed getter/setter
    // 但为简化，我们先用 toFixed(2)

    const num = Number(value);

    if (isNaN(num)) {
        return String(value); // 如果不是数字，返回原值
    }

    if (isDecimal) {
        // SPH 和 CYL 必须显示两位小数
        return num.toFixed(2);
    } else {
        // AXS 和 PD (如果不是小数) 只需要整数或原始数字显示
        return String(value);
    }
};


/**
 * 触发隐藏的文件输入框点击事件
 */
const triggerFileInput = () => {
  if (structuredData.value) {
    // 重新上传时，清空数据
    structuredData.value = null;
    uploadStatus.value = '';
    cozeFileId.value = null;
  }
  fileInput.value?.click();
};

/**
 * 处理文件输入框 change 事件
 */
const handleFileChange = async (event: Event) => {
  const target = event.target as HTMLInputElement;
  const file = target.files?.[0];

  structuredData.value = null;
  cozeFileId.value = null;

  if (!file) {
    uploadStatus.value = '未选择文件。';
    if (fileInput.value) {
      fileInput.value.value = '';
    }
    return;
  }

  uploadStatus.value = `文件大小: ${(file.size / 1024 / 1024).toFixed(2)} MB. 正在压缩...`;
  isLoading.value = true;

  const options = {
    maxSizeMB: 1,
    maxWidthOrHeight: 1920,
    useWebWorker: true,
    fileType: 'image/jpeg',
  };

  try {

    const compressedFile = await imageCompression(file, options);

    uploadStatus.value = `压缩完成，新大小: ${(compressedFile.size / 1024 / 1024).toFixed(2)} MB. 正在上传到后端...`;

    await uploadFileToAPI(compressedFile);

    if (fileInput.value) {
      fileInput.value.value = '';
    }

  } catch (error) {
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
  // 确保 'image' 匹配后端 multer 配置的字段名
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

      // 🚨 核心修复：后端已完成所有解析，data.data 现在直接是结构化对象。
      // 移除 rawCozeOutput 变量和 JSON.parse() 的 try/catch 块。
      const finalStructuredData = data.data; // ⬅️ 直接使用后端返回的干净对象
      const parsedResult = finalStructuredData;

      // 📢 数据映射和绑定
      structuredData.value = {
        right_eye: {
          far: {
            sph: String(parsedResult.right_eye?.far?.sph ?? ''),
            cyl: String(parsedResult.right_eye?.far?.cyl ?? ''),
            axs: String(parsedResult.right_eye?.far?.axs ?? '')
          }
        },
        left_eye: {
          far: {
            sph: String(parsedResult.left_eye?.far?.sph ?? ''),
            cyl: String(parsedResult.left_eye?.far?.cyl ?? ''),
            axs: String(parsedResult.left_eye?.far?.axs ?? '')
          }
        },
        pd: String(parsedResult.pd ?? '')
      };

      cozeFileId.value = data.coze_file_id;
      uploadStatus.value = '✅ 识别成功！请校对数据。';
    } else {
      throw new Error(data.message || '后端处理失败。');
    }

  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      // 提取服务器返回的错误信息
      const errorMessage = error.response.data?.message || `服务器返回错误: ${error.response.status}`;
      throw new Error(errorMessage);
    }
    if (error instanceof Error) {
      throw error;
    } else {
      throw new Error(String(error));
    }
  }
};

/**
 * 保存校对后的数据 (示例)
 */
const saveEditedData = async () => { // 🚨 更改为 async 函数
    // 🚨 局域网 API 端点：请替换为你的电脑实际 IPv4 地址
    const SAVE_API_ENDPOINT = 'http://localhost:3000/api/save-optometry';

    // 深度克隆当前数据，避免直接修改 Vue 的响应式对象
    const dataToSave = JSON.parse(JSON.stringify(structuredData.value));

    if (!dataToSave) {
        console.error("无数据可保存。");
        uploadStatus.value = '❌ 错误：无数据可保存。';
        return;
    }

    // --- 强制格式化 SPH 和 CYL 字段 ---
    // 格式化函数，确保浮点数有两位小数
    const formatDecimal = (val: string | number) => {
        const num = Number(val);
        // 如果值不是有效数字，保持原样（可能是用户输入了非数字字符）
        return isNaN(num) ? String(val) : num.toFixed(2);
    };

    // 右眼
    if (dataToSave.right_eye?.far) {
        dataToSave.right_eye.far.sph = formatDecimal(dataToSave.right_eye.far.sph);
        dataToSave.right_eye.far.cyl = formatDecimal(dataToSave.right_eye.far.cyl);
    }

    // 左眼
    if (dataToSave.left_eye?.far) {
        dataToSave.left_eye.far.sph = formatDecimal(dataToSave.left_eye.far.sph);
        dataToSave.left_eye.far.cyl = formatDecimal(dataToSave.left_eye.far.cyl);
    }
    // --- 格式化结束 ---

    // 打印格式化后的数据到控制台进行调试
    console.log('✅ 准备保存的数据 (格式化后):', dataToSave);

    try {
        uploadStatus.value = '正在发送数据，准备持久化存储...';

        // 实际应用：发送 POST 请求到后端
        const response = await axios.post(SAVE_API_ENDPOINT, {
            optometryData: dataToSave,        // 校验和格式化后的数据
            originalFileId: cozeFileId.value  // 原始 Coze 文件ID (用于关联)
        });

        const responseData = response.data;

        if (responseData.success) {
            uploadStatus.value = `✅ 数据校对并保存成功！数据库ID: ${responseData.savedId}`;
            // 成功保存后，可以清除表单数据让用户重新开始
            // 🚀 自动导航到历史记录页面
            router.push('/history');

            structuredData.value = null;
        } else {
            // 如果后端返回 success: false
            throw new Error(responseData.message || '后端保存操作失败。');
        }

    } catch (error) {
        let errorMessage = '未知错误';
        if (axios.isAxiosError(error) && error.response) {
            // 从服务器响应中提取错误信息
            errorMessage = error.response.data?.message || `服务器返回错误: ${error.response.status}`;
        } else if (error instanceof Error) {
             errorMessage = error.message;
        }

        console.error('保存失败:', error);
        uploadStatus.value = `❌ 数据保存失败: ${errorMessage}`;
    }
};
</script>

<style scoped>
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
  margin: 15px 5px;
  font-size: 16px;
  font-weight: bold;
  cursor: pointer;
  background-color: #42b983; /* Vue 绿色 */
  color: white;
  border: none;
  border-radius: 6px;
  transition: background-color 0.2s;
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

.edit-box {
  margin-top: 25px;
  padding: 15px;
  border: 1px solid #42b983;
  border-radius: 8px;
  text-align: left;
  background-color: #f7fffb;
}

.eye-section {
    border: 1px solid #ccc;
    padding: 10px;
    margin-bottom: 15px;
    border-radius: 6px;
    background-color: #fff;
}

.eye-section h4, .pd-section h4 {
    margin-top: 0;
    color: #35495e;
    border-bottom: 1px solid #eee;
    padding-bottom: 5px;
}

label {
    display: block;
    margin-bottom: 8px;
    font-weight: 500;
    font-size: 0.95em;
}

input[type="text"] {
    width: 60px;
    padding: 4px 8px;
    margin-left: 10px;
    border: 1px solid #ccc;
    border-radius: 4px;
    font-size: 1em;
    text-align: center;
}

.pd-section {
    padding: 10px;
    border: 1px solid #ccc;
    border-radius: 6px;
    background-color: #fff;
}

.save-button {
    background-color: #007bff;
    margin-top: 20px;
    width: 100%;
}

.coze-id {
    font-size: 0.75em;
    color: #666;
    margin-top: 10px;
    word-break: break-all;
}
</style>
