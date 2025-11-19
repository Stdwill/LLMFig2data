// server.js

import express from 'express';
import multer from 'multer';
import { CozeAPI } from '@coze/api';
import axios from 'axios';
import FormData from 'form-data';
import dotenv from 'dotenv';
import cors from 'cors'; // 🚨 关键修改 1: 导入 CORS

// 加载环境变量 (如 Coze 密钥)
dotenv.config();

const app = express();
const port = 3000;

// 📢 CORS 配置 (用于允许前端访问)
const corsOptions = {
    // 🚨 关键修改 2: 明确指定前端来源
    // 确保这里的端口与你的 Vite 前端端口 (通常是 5173) 一致
    origin: 'http://10.129.30.67:5173',
    methods: ['GET', 'POST', 'OPTIONS'], // 允许的 HTTP 方法
    optionsSuccessStatus: 200
};
// 🚨 关键修改 3: 在路由之前使用 CORS 中间件
app.use(cors(corsOptions));
// app.options('*', cors(corsOptions)); // 显式处理 OPTIONS 预检请求

// 配置 multer 内存存储，方便处理完直接清理
const upload = multer({ storage: multer.memoryStorage() });

// Coze 配置
// 🚨 建议：从 .env 中读取 WORKFLOW_ID
const COZE_API_KEY = process.env.COZE_API_KEY || 'pat_gbUU8nVm25AkfblpD2edI6TBM7fhTebMa341ABzcDfaDMEZPQa1wBGnhLPQYSRtZ';
const WORKFLOW_ID = process.env.WORKFLOW_ID || '7563955816475754547';
const COZE_BASE_URL = 'https://api.coze.cn';

const apiClient = new CozeAPI({
    token: COZE_API_KEY,
    baseURL: COZE_BASE_URL
});

/**
 * 步骤 1: 将文件上传到 Coze 的 /v1/files/upload 接口
 * ... (函数内容不变)
 */
async function uploadToCoze(fileBuffer, originalname) {
    const form = new FormData();
    form.append('file', fileBuffer, {
        filename: originalname,
        contentType: 'image/jpeg' // 🚨 建议：改为 jpeg，因为前端图片压缩设置的是 jpeg
    });

    try {
        const response = await axios.post(`${COZE_BASE_URL}/v1/files/upload`, form, {
            headers: {
                Authorization: `Bearer ${COZE_API_KEY}`,
                ...form.getHeaders(),
            },
            validateStatus: () => true,
        });

        const data = response.data;
        if (data.code === 0 && data.data && data.data.id) {
            console.log('✅ Coze 文件上传成功，ID:', data.data.id);
            return data.data.id;
        } else {
            console.error('❌ Coze 文件上传失败:', data.msg || data.message || '未知错误');
            throw new Error(data.msg || data.message || 'Coze 文件上传失败');
        }
    } catch (error) {
        console.error('❌ Coze 请求异常:', error.response?.data || error.message);
        throw new Error('Coze 文件上传请求异常');
    }
}

// 核心 API 路由：接收前端文件，处理 Coze 逻辑
app.post('/api/process-optometry', upload.single('image'), async (req, res) => {
    // ... (函数内容不变)

    // 检查是否有文件上传
    if (!req.file) {
        return res.status(400).send({ success: false, message: '未接收到文件。请检查前端上传字段是否为 "image"。' });
    }

    const { buffer, originalname } = req.file;

    try {
        // 1. 上传文件到 Coze
        const fileId = await uploadToCoze(buffer, originalname);

        // 2. 触发 Coze 工作流
        console.log(`🚀 正在使用 file_id: ${fileId} 触发工作流...`);
        const workflowResponse = await apiClient.workflows.runs.create({
            workflow_id: WORKFLOW_ID,
            parameters: {
                "input": JSON.stringify({ file_id: fileId })
            },
        });

        // 3. 解析工作流结果
          const rawOutput = JSON.parse(workflowResponse.data); // 第一次解析 (Coze wrapper)

          // 🚨 关键修复：第二次解析，获取最终的结构化数据对象
          // rawOutput 应该包含 { "output": "..." }
          const finalStructuredData = JSON.parse(rawOutput.output);

          console.log('✅ 工作流执行成功，返回数据:', finalStructuredData);

          // 4. 返回最终的结构化数据给前端
          res.json({
              success: true,
              data: finalStructuredData, // 📢 返回的是对象，而不是字符串
              coze_file_id: fileId
          });

    } catch (error) {
        // 统一处理错误
        res.status(500).json({
            success: false,
            message: error.message || '服务器处理文件时发生错误。'
        });
    }
});

// 启动服务器
app.listen(port, () => {
    console.log(`Backend server running at http://localhost:${port}`);
});
