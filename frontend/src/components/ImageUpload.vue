<template>
  <div class="upload-container">
    <header class="page-header">
      <h2>📸 验光单识别工具</h2>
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
      {{ isLoading ? '正在处理...' : structuredData ? '重新上传' : '拍照或选择验光单' }}
    </button>

    <p v-if="uploadStatus" class="status-message">{{ uploadStatus }}</p>

    <div v-if="structuredData" class="edit-box">
      <h3>👓 验光数据校对与编辑：</h3>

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
      </div>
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

  <!-- 订单识别工具 -->
  <div class="upload-container">
    <header class="page-header">
      <h2>📸 订单识别工具</h2>
      </header>

    <input
      type="file"
      accept="image/*"
      capture="camera"
      @change="handleOrderFileChange"
      ref="orderFileInput"
      style="display: none;"
    />

    <button @click="triggerOrderFileInput" :disabled="isOrderLoading || !!orderStructuredData">
      {{ isOrderLoading ? '正在处理...' : orderStructuredData ? '重新上传' : '拍照或选择订单' }}
    </button>

    <p v-if="orderUploadStatus" class="status-message">{{ orderUploadStatus }}</p>

    <div v-if="orderStructuredData" class="edit-box">
      <h3>📋 订单数据校对与编辑：</h3>

      <div class="customer-info-section">
        <h4>客户信息 (必填):</h4>

        <div class="input-group">
          <label for="orderCustomerName">客户姓名:</label>
          <input
            id="orderCustomerName"
            type="text"
            v-model="orderCustomerName"
            placeholder="请输入客户姓名 (必填)"
            required
            :disabled="isOrderSaving"
          />
        </div>

        <div class="input-group">
          <label for="orderCustomerPhone">手机号 (可选):</label>
          <input
            id="orderCustomerPhone"
            type="text"
            v-model="orderCustomerPhone"
            placeholder="请输入手机号 (可选)"
            :disabled="isOrderSaving"
          />
        </div>

        <div class="input-group">
          <label for="memberCard">会员卡号 (可选):</label>
          <input
            id="memberCard"
            type="text"
            v-model="orderStructuredData.customer_info.member_card"
            placeholder="请输入会员卡号 (可选)"
            :disabled="isOrderSaving"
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
                  :value="formatNumber(orderStructuredData.prescription.right_eye.sph, true)"
                  @input="orderStructuredData.prescription.right_eye.sph = $event.target.value"
              >
          </label>
          <label>CYL (柱镜):
              <input
                  type="text"
                  :value="formatNumber(orderStructuredData.prescription.right_eye.cyl, true)"
                  @input="orderStructuredData.prescription.right_eye.cyl = $event.target.value"
              >
          </label>
          <label>AXS (轴位):
              <input
                  type="text"
                  :value="formatNumber(orderStructuredData.prescription.right_eye.axs, false)"
                  @input="orderStructuredData.prescription.right_eye.axs = $event.target.value"
              >
          </label>
        </div>

        <div class="eye-section left-eye">
          <h5>左眼 (L)</h5>
          <label>SPH (球镜):
              <input
                  type="text"
                  :value="formatNumber(orderStructuredData.prescription.left_eye.sph, true)"
                  @input="orderStructuredData.prescription.left_eye.sph = $event.target.value"
              >
          </label>
          <label>CYL (柱镜):
              <input
                  type="text"
                  :value="formatNumber(orderStructuredData.prescription.left_eye.cyl, true)"
                  @input="orderStructuredData.prescription.left_eye.cyl = $event.target.value"
              >
          </label>
          <label>AXS (轴位):
              <input
                  type="text"
                  :value="formatNumber(orderStructuredData.prescription.left_eye.axs, false)"
                  @input="orderStructuredData.prescription.left_eye.axs = $event.target.value"
              >
          </label>
        </div>

        <div class="pd-section">
          <h5>PD (瞳距)</h5>
          <label>PD:
              <input
                  type="text"
                  :value="formatNumber(orderStructuredData.prescription.pd, false)"
                  @input="orderStructuredData.prescription.pd = $event.target.value"
              >
          </label>
        </div>
      </div>

      <div class="order-items-section">
        <h4>订单商品</h4>
        <div v-for="(item, index) in orderStructuredData.order_items" :key="index" class="order-item">
          <div class="input-group">
            <label>商品名称:</label>
            <input
              type="text"
              v-model="item.name"
              placeholder="商品名称"
              :disabled="isOrderSaving"
            />
          </div>
          <div class="input-group">
            <label>金额:</label>
            <input
              type="number"
              v-model="item.amount"
              placeholder="金额"
              :disabled="isOrderSaving"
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
            v-model="orderStructuredData.payment.total"
            placeholder="总金额"
            :disabled="isOrderSaving"
          />
        </div>
        <div class="input-group">
          <label>支付状态:</label>
          <select v-model="orderStructuredData.payment.status" :disabled="isOrderSaving">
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
            v-model="orderStructuredData.fitting_time"
            placeholder="配镜时间"
            :disabled="isOrderSaving"
          />
        </div>
      </div>

      <button
          @click="saveOrderEditedData"
          class="save-button"
          :disabled="isOrderSaving || !orderCustomerName"
      >
          {{ isOrderSaving ? '正在保存...' : '保存校对结果' }}
      </button>

      <p v-if="orderCozeFileId" class="coze-id">Coze 文件 ID: {{ orderCozeFileId }}</p>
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

// 🚀 确保添加了 isSaving 和客户信息相关的 ref
const customerName = ref('');
const customerPhone = ref('');
const isSaving = ref(false); // <--- **缺失的行**

// 订单识别相关状态变量
const orderFileInput = ref<HTMLInputElement | null>(null);
const isOrderLoading = ref(false);
const orderUploadStatus = ref('');
const orderStructuredData = ref<any | null>(null);
const orderCozeFileId = ref<string | null>(null);
const orderCustomerName = ref('');
const orderCustomerPhone = ref('');
const isOrderSaving = ref(false);

// 🚨 局域网 API 端点：请替换为你的电脑实际 IPv4 地址
const API_ENDPOINT = 'http://localhost:3000/api/process-optometry';

// 订单 API 端点
const ORDER_API_ENDPOINT = 'http://localhost:3000/api/process-order';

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

    // 🚀 1. 校验必填项：客户姓名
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

    isSaving.value = true; // 开启加载状态

    try {
        uploadStatus.value = '正在发送数据，准备持久化存储...';

        // 🚀 2. 实际应用：发送 POST 请求到后端，携带客户信息
        const response = await axios.post(SAVE_API_ENDPOINT, {
            optometryData: dataToSave,       // 校验和格式化后的数据
            originalFileId: cozeFileId.value,  // 原始 Coze 文件ID (用于关联)
            customerName: customerName.value,  // 🚀 新增：客户姓名
            customerPhone: customerPhone.value // 🚀 新增：客户手机号
        });

        const responseData = response.data;

        if (responseData.success) {
            uploadStatus.value = `✅ 数据校对并保存成功！客户: ${responseData.customerName} ID: ${responseData.savedId}`;

            // 成功保存后，清空表单数据，并跳转
            structuredData.value = null;
            customerName.value = ''; // 🚀 清空客户信息
            customerPhone.value = ''; // 🚀 清空客户信息

            // 🚀 自动导航到历史记录页面
            router.push('/history');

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

/**
 * 触发订单文件输入框点击事件
 */
const triggerOrderFileInput = () => {
  if (orderStructuredData.value) {
    // 重新上传时，清空数据
    orderStructuredData.value = null;
    orderUploadStatus.value = '';
    orderCozeFileId.value = null;
  }
  orderFileInput.value?.click();
};

/**
 * 处理订单文件输入框 change 事件
 */
const handleOrderFileChange = async (event: Event) => {
  const target = event.target as HTMLInputElement;
  const file = target.files?.[0];

  orderStructuredData.value = null;
  orderCozeFileId.value = null;

  if (!file) {
    orderUploadStatus.value = '未选择文件。';
    if (orderFileInput.value) {
      orderFileInput.value.value = '';
    }
    return;
  }

  orderUploadStatus.value = `文件大小: ${(file.size / 1024 / 1024).toFixed(2)} MB. 正在压缩...`;
  isOrderLoading.value = true;

  const options = {
    maxSizeMB: 1,
    maxWidthOrHeight: 1920,
    useWebWorker: true,
    fileType: 'image/jpeg',
  };

  try {

    const compressedFile = await imageCompression(file, options);

    orderUploadStatus.value = `压缩完成，新大小: ${(compressedFile.size / 1024 / 1024).toFixed(2)} MB. 正在上传到后端...`;

    await uploadOrderFileToAPI(compressedFile);

    if (orderFileInput.value) {
      orderFileInput.value.value = '';
    }

  } catch (error) {
    let errorMessage = '未知错误';
    if (error instanceof Error) {
        errorMessage = error.message;
    } else if (typeof error === 'string') {
        errorMessage = error;
    }

    orderUploadStatus.value = `处理失败：${errorMessage}`;
    console.error('Upload Error:', error);

  } finally {
    isOrderLoading.value = false;
  }
};

/**
 * 上传订单文件到API
 */
const uploadOrderFileToAPI = async (file: File | Blob) => {
  const formData = new FormData();
  // 确保 'image' 匹配后端 multer 配置的字段名
  formData.append('image', file, 'order_scan.jpeg');

  try {
    const response = await axios.post(ORDER_API_ENDPOINT, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      onUploadProgress: (progressEvent) => {
        const percent = Math.round((progressEvent.loaded * 100) / (progressEvent.total ?? 1));
        orderUploadStatus.value = `上传中... ${percent}%`;
      },
    });

    const data = response.data;

    if (data.success) {

      // 直接使用后端返回的干净对象
      const finalStructuredData = data.data;
      const parsedResult = finalStructuredData;

      // 数据映射和绑定
      orderStructuredData.value = {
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

      orderCozeFileId.value = data.coze_file_id;
      orderUploadStatus.value = '✅ 识别成功！请校对数据。';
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
 * 保存订单校对后的数据
 */
const saveOrderEditedData = async () => {
    // 保存 API 端点
    const SAVE_API_ENDPOINT = 'http://localhost:3000/api/save-order';

    // 深度克隆当前数据，避免直接修改 Vue 的响应式对象
    const dataToSave = JSON.parse(JSON.stringify(orderStructuredData.value));

    // 1. 校验必填项：客户姓名
    if (!orderCustomerName.value) {
        console.error("客户姓名缺失，无法保存。");
        orderUploadStatus.value = '❌ 错误：请填写客户姓名。';
        return;
    }

    if (!dataToSave) {
        console.error("无数据可保存。");
        orderUploadStatus.value = '❌ 错误：无数据可保存。';
        return;
    }

    isOrderSaving.value = true; // 开启加载状态

    try {
        orderUploadStatus.value = '正在发送数据，准备持久化存储...';

        // 2. 实际应用：发送 POST 请求到后端，携带客户信息
        const response = await axios.post(SAVE_API_ENDPOINT, {
            orderData: dataToSave,       // 校验和格式化后的数据
            originalFileId: orderCozeFileId.value,  // 原始 Coze 文件ID (用于关联)
            customerName: orderCustomerName.value,  // 客户姓名
            customerPhone: orderCustomerPhone.value // 客户手机号
        });

        const responseData = response.data;

        if (responseData.success) {
            orderUploadStatus.value = `✅ 数据校对并保存成功！客户: ${responseData.customerName} ID: ${responseData.savedId}`;

            // 成功保存后，清空表单数据，并跳转
            orderStructuredData.value = null;
            orderCustomerName.value = ''; // 清空客户信息
            orderCustomerPhone.value = ''; // 清空客户信息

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
        orderUploadStatus.value = `❌ 数据保存失败: ${errorMessage}`;
    } finally {
        isOrderSaving.value = false; // 无论成功失败，关闭加载状态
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

/* /frontend/src/components/ImageUpload.vue (样式建议) */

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

.input-group input {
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

/* 订单识别相关样式 */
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

.payment-section {
    margin-bottom: 20px;
}

.payment-section h4 {
    margin-top: 0;
    color: #35495e;
    border-bottom: 1px solid #eee;
    padding-bottom: 5px;
}

.fitting-time-section {
    margin-bottom: 20px;
}

.fitting-time-section h4 {
    margin-top: 0;
    color: #35495e;
    border-bottom: 1px solid #eee;
    padding-bottom: 5px;
}

.prescription-section {
    margin-bottom: 20px;
}

.prescription-section h4 {
    margin-top: 0;
    color: #35495e;
    border-bottom: 1px solid #eee;
    padding-bottom: 5px;
}
</style>
