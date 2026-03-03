<template>
  <div class="upload-container">
    <header class="page-header">
      <h2>📸 订单识别工具</h2>
    </header>

    <input
      type="file"
      accept="image/*"
      capture="camera"
      @change="handleFileChange"
      ref="fileInput"
      style="display: none;"
    />

    <button @click="triggerFileInput" :disabled="isLoading || !!structuredData">
      {{ isLoading ? '正在处理...' : structuredData ? '重新上传' : '拍照或选择订单' }}
    </button>

    <p v-if="uploadStatus" class="status-message">{{ uploadStatus }}</p>

    <div v-if="structuredData" class="edit-box">
      <h3>📋 订单数据校对与编辑：</h3>

      <div class="customer-info-section">
        <h4>客户信息 (必填):</h4>

        <div class="input-group">
          <label for="customerName">客户姓名:</label>
          <input
            id="customerName"
            type="text"
            v-model="customerName"
            placeholder="请输入客户姓名 (必填)"
            required
            :disabled="isSaving"
          />
        </div>

        <div class="input-group">
          <label for="customerPhone">手机号 (可选):</label>
          <input
            id="customerPhone"
            type="text"
            v-model="customerPhone"
            placeholder="请输入手机号 (可选)"
            :disabled="isSaving"
          />
        </div>

        <div class="input-group">
          <label for="memberCard">会员卡号 (可选):</label>
          <input
            id="memberCard"
            type="text"
            v-model="structuredData.customer_info.member_card"
            placeholder="请输入会员卡号 (可选)"
            :disabled="isSaving"
          />
        </div>
      </div>

      <div class="prescription-section">
        <h4>验光数据</h4>
        <div class="eye-section right-eye">
          <h5>右眼 (R)</h5>
          <label>SPH (球镜):
              <input
                  type="text"
                  :value="formatNumber(structuredData.prescription.right_eye.sph, true)"
                  @input="structuredData.prescription.right_eye.sph = $event.target.value"
              >
          </label>
          <label>CYL (柱镜):
              <input
                  type="text"
                  :value="formatNumber(structuredData.prescription.right_eye.cyl, true)"
                  @input="structuredData.prescription.right_eye.cyl = $event.target.value"
              >
          </label>
          <label>AXS (轴位):
              <input
                  type="text"
                  :value="formatNumber(structuredData.prescription.right_eye.axs, false)"
                  @input="structuredData.prescription.right_eye.axs = $event.target.value"
              >
          </label>
        </div>

        <div class="eye-section left-eye">
          <h5>左眼 (L)</h5>
          <label>SPH (球镜):
              <input
                  type="text"
                  :value="formatNumber(structuredData.prescription.left_eye.sph, true)"
                  @input="structuredData.prescription.left_eye.sph = $event.target.value"
              >
          </label>
          <label>CYL (柱镜):
              <input
                  type="text"
                  :value="formatNumber(structuredData.prescription.left_eye.cyl, true)"
                  @input="structuredData.prescription.left_eye.cyl = $event.target.value"
              >
          </label>
          <label>AXS (轴位):
              <input
                  type="text"
                  :value="formatNumber(structuredData.prescription.left_eye.axs, false)"
                  @input="structuredData.prescription.left_eye.axs = $event.target.value"
              >
          </label>
        </div>

        <div class="pd-section">
          <h5>PD (瞳距)</h5>
          <label>PD:
              <input
                  type="text"
                  :value="formatNumber(structuredData.prescription.pd, false)"
                  @input="structuredData.prescription.pd = $event.target.value"
              >
          </label>
        </div>
      </div>

      <div class="order-items-section">
        <h4>订单商品</h4>
        <div v-for="(item, index) in structuredData.order_items" :key="index" class="order-item">
          <div class="input-group">
            <label>商品名称:</label>
            <input
              type="text"
              v-model="item.name"
              placeholder="商品名称"
              :disabled="isSaving"
            />
          </div>
          <div class="input-group">
            <label>金额:</label>
            <input
              type="number"
              v-model="item.amount"
              placeholder="金额"
              :disabled="isSaving"
            />
          </div>
        </div>
      </div>

      <div class="payment-section">
        <h4>支付信息</h4>
        <div class="input-group">
          <label>总金额:</label>
          <input
            type="number"
            v-model="structuredData.payment.total"
            placeholder="总金额"
            :disabled="isSaving"
          />
        </div>
        <div class="input-group">
          <label>支付状态:</label>
          <select v-model="structuredData.payment.status" :disabled="isSaving">
            <option value="1">未支付</option>
            <option value="2">部分支付</option>
            <option value="3">已支付</option>
          </select>
        </div>
      </div>

      <div class="fitting-time-section">
        <h4>配镜时间</h4>
        <div class="input-group">
          <label>配镜时间:</label>
          <input
            type="text"
            v-model="structuredData.fitting_time"
            placeholder="配镜时间"
            :disabled="isSaving"
          />
        </div>
      </div>

      <button
          @click="saveEditedData"
          class="save-button"
          :disabled="isSaving || !customerName"
      >
          {{ isSaving ? '正在保存...' : '保存校对结果' }}
      </button>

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

// 定义订单数据结构
interface OrderData {
    customer_info: {
        name: string;
        phone: string;
        member_card: string;
    };
    prescription: {
        right_eye: {
            sph: string | number;
            cyl: string | number;
            axs: string | number;
        };
        left_eye: {
            sph: string | number;
            cyl: string | number;
            axs: string | number;
        };
        pd: string | number;
    };
    order_items: {
        name: string;
        amount: number;
    }[];
    payment: {
        total: number;
        status: number;
    };
    goods_status: any;
    fitting_time: string;
}

const DEFAULT_DATA: OrderData = {
    customer_info: {
        name: '',
        phone: '',
        member_card: ''
    },
    prescription: {
        right_eye: { sph: '', cyl: '', axs: '' },
        left_eye: { sph: '', cyl: '', axs: '' },
        pd: ''
    },
    order_items: [],
    payment: {
        total: 0,
        status: 1
    },
    goods_status: null,
    fitting_time: ''
};

// --- 状态变量 ---
const fileInput = ref<HTMLInputElement | null>(null);
const isLoading = ref(false);
const uploadStatus = ref('');
const structuredData = ref<OrderData | null>(null);
const cozeFileId = ref<string | null>(null);

// 客户信息
const customerName = ref('');
const customerPhone = ref('');
const isSaving = ref(false);

// API 端点：使用 localhost 连接后端服务器
const API_ENDPOINT = 'http://localhost:3000/api/process-order';

/**
 * 格式化数字：如果需要小数，则格式化为两位小数；否则，返回原始值。
 */
const formatNumber = (value: any, isDecimal: boolean = false): string => {
    // 如果值是空字符串或null，直接返回空字符串
    if (value === null || value === '') {
        return '';
    }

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
  console.log('triggerFileInput called');
  if (structuredData.value) {
    // 重新上传时，清空数据
    structuredData.value = null;
    uploadStatus.value = '';
    cozeFileId.value = null;
  }
  console.log('fileInput.value:', fileInput.value);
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
  formData.append('image', file, 'order_scan.jpeg');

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

      // 直接使用后端返回的干净对象
      const finalStructuredData = data.data;
      const parsedResult = finalStructuredData;

      // 数据映射和绑定
      structuredData.value = {
        customer_info: {
            name: String(parsedResult.customer_info?.name ?? ''),
            phone: String(parsedResult.customer_info?.phone ?? ''),
            member_card: String(parsedResult.customer_info?.member_card ?? '')
        },
        prescription: {
            right_eye: {
                sph: String(parsedResult.prescription?.right_eye?.sph ?? ''),
                cyl: String(parsedResult.prescription?.right_eye?.cyl ?? ''),
                axs: String(parsedResult.prescription?.right_eye?.axs ?? '')
            },
            left_eye: {
                sph: String(parsedResult.prescription?.left_eye?.sph ?? ''),
                cyl: String(parsedResult.prescription?.left_eye?.cyl ?? ''),
                axs: String(parsedResult.prescription?.left_eye?.axs ?? '')
            },
            pd: String(parsedResult.prescription?.pd ?? '')
        },
        order_items: parsedResult.order_items || [],
        payment: {
            total: Number(parsedResult.payment?.total ?? 0),
            status: Number(parsedResult.payment?.status ?? 1)
        },
        goods_status: parsedResult.goods_status,
        fitting_time: String(parsedResult.fitting_time ?? '')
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
 * 保存校对后的数据
 */
const saveEditedData = async () => {
    // 保存 API 端点
    const SAVE_API_ENDPOINT = 'http://localhost:3000/api/save-order';

    // 深度克隆当前数据，避免直接修改 Vue 的响应式对象
    const dataToSave = JSON.parse(JSON.stringify(structuredData.value));

    // 1. 校验必填项：客户姓名
    if (!customerName.value) {
        console.error("客户姓名缺失，无法保存。");
        uploadStatus.value = '❌ 错误：请填写客户姓名。';
        return;
    }

    if (!dataToSave) {
        console.error("无数据可保存。");
        uploadStatus.value = '❌ 错误：无数据可保存。';
        return;
    }

    isSaving.value = true; // 开启加载状态

    try {
        uploadStatus.value = '正在发送数据，准备持久化存储...';

        // 2. 实际应用：发送 POST 请求到后端，携带客户信息
        const response = await axios.post(SAVE_API_ENDPOINT, {
            orderData: dataToSave,       // 校验和格式化后的数据
            originalFileId: cozeFileId.value,  // 原始 Coze 文件ID (用于关联)
            customerName: customerName.value,  // 客户姓名
            customerPhone: customerPhone.value // 客户手机号
        });

        const responseData = response.data;

        if (responseData.success) {
            uploadStatus.value = `✅ 数据校对并保存成功！客户: ${responseData.customerName} ID: ${responseData.savedId}`;

            // 成功保存后，清空表单数据，并跳转
            structuredData.value = null;
            customerName.value = ''; // 清空客户信息
            customerPhone.value = ''; // 清空客户信息

            // 自动导航到订单历史记录页面
            router.push('/order-history');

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
    } finally {
        isSaving.value = false; // 无论成功失败，关闭加载状态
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

.tool-nav {
  display: flex;
  justify-content: center;
  gap: 10px;
  margin: 15px 0;
}

.tool-link {
  text-decoration: none;
  padding: 8px 16px;
  border-radius: 6px;
  background-color: #f0f0f0;
  color: #333;
  font-weight: 500;
  transition: all 0.2s ease;
}

.tool-link:hover {
  background-color: #e0e0e0;
}

.tool-link.active {
  background-color: #42b983;
  color: white;
}

/* 客户信息部分 */
.customer-info-section {
    border: 1px solid #ddd;
    border-radius: 8px;
    padding: 10px;
    margin-bottom: 20px;
    background-color: #f9f9f9;
}

.customer-info-section h4 {
    margin-top: 0;
    color: #007bff; /* 强调客户信息的重要性 */
}

.input-group {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 10px;
}

.input-group label {
    font-weight: bold;
    color: #333;
    flex: 1;
    text-align: left;
    padding-right: 15px;
}

.input-group input,
.input-group select {
    flex: 2;
    padding: 8px;
    border: 1px solid #ccc;
    border-radius: 4px;
    font-size: 1em;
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

/* 验光数据部分 */
.prescription-section {
    margin-bottom: 20px;
}

.eye-section {
    border: 1px solid #ccc;
    padding: 10px;
    margin-bottom: 15px;
    border-radius: 6px;
    background-color: #fff;
}

.eye-section h4, .eye-section h5, .pd-section h4, .pd-section h5 {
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

input[type="text"],
input[type="number"] {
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

/* 订单商品部分 */
.order-items-section {
    margin-bottom: 20px;
}

.order-items-section h4 {
    margin-top: 0;
    color: #35495e;
    border-bottom: 1px solid #eee;
    padding-bottom: 5px;
}

.order-item {
    border: 1px solid #eee;
    padding: 10px;
    margin-bottom: 10px;
    border-radius: 6px;
}

/* 支付信息部分 */
.payment-section {
    margin-bottom: 20px;
}

.payment-section h4 {
    margin-top: 0;
    color: #35495e;
    border-bottom: 1px solid #eee;
    padding-bottom: 5px;
}

/* 配镜时间部分 */
.fitting-time-section {
    margin-bottom: 20px;
}

.fitting-time-section h4 {
    margin-top: 0;
    color: #35495e;
    border-bottom: 1px solid #eee;
    padding-bottom: 5px;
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