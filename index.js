// Our official coze sdk for JavaScript [coze-js](https://github.com/coze-dev/coze-js)
import { CozeAPI } from '@coze/api';
import axios from 'axios';
import FormData from 'form-data';
import fs from 'fs';
import path from 'path';

async function uploadFile() {
  // 1️⃣ 生成文件路径
  const filePath = path.resolve('C:/Users/stdMB/Desktop/2025-10-20_205513_144.png');

  // 2️⃣ 检查文件是否存在
  if (!fs.existsSync(filePath)) {
    console.error('❌ 文件不存在:', filePath);
    return;
  }

  // 3️⃣ 构造 multipart 表单
  const form = new FormData();
  form.append('file', fs.createReadStream(filePath));

  try {
    // 4️⃣ 发送 POST 请求
    const response = await axios.post('https://api.coze.cn/v1/files/upload', form, {
      headers: {
        Authorization: 'Bearer pat_gbUU8nVm25AkfblpD2edI6TBM7fhTebMa341ABzcDfaDMEZPQa1wBGnhLPQYSRtZ',
        ...form.getHeaders(),
      },
    });

    // 5️⃣ 检查返回状态码
    const data = response.data;
    if (data.code === 0 && data.data && data.data.id) {
      console.log('✅ 上传成功');
      console.log('文件 ID (file_id):', data.data.id);
      console.log(typeof data.data.id);
      console.log('文件信息:', data.data);
    } else {
      console.error('❌ 上传失败:', data.msg || '未知错误');
    }
  } catch (error) {
    console.error('❌ 请求异常:', error.response?.data || error.message);
  }
}



uploadFile();
const apiClient = new CozeAPI({
  token: 'pat_gbUU8nVm25AkfblpD2edI6TBM7fhTebMa341ABzcDfaDMEZPQa1wBGnhLPQYSRtZ',
  baseURL: 'https://api.coze.cn'
});
const inputStr = JSON.stringify(data.data.id);
const res = await apiClient.workflows.runs.create({
  workflow_id: '7563955816475754547',
  parameters: {
    // "input":"{\"file_id\":\"7563968388075110438\"}"
    "input":"{\"file_id\":data.data.id}"
},
});
const parsedOutput = JSON.parse(res.data);
console.log(parsedOutput)

