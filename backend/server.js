// server.js (修正版本)

import express from 'express';
import multer from 'multer';
import { CozeAPI } from '@coze/api';
import axios from 'axios';
import FormData from 'form-data';
import cors from 'cors';
import * as dotenv from 'dotenv';
import mongoose from 'mongoose';

// ----------------------------------------------------
// 1. 初始化和配置
// ----------------------------------------------------
dotenv.config();
const MONGO_URI = process.env.MONGO_URI;
const COZE_API_KEY = process.env.COZE_API_KEY || 'sat_e3GDI9IRyVLBUWaCwxx1ARu99gMUXIPdNDtT7BftUItaWSPDEH6aAj4IL7q58EUO';
const WORKFLOW_ID = process.env.WORKFLOW_ID || '7563955816475754547';
const COZE_BASE_URL = 'https://api.coze.cn';

const app = express();
const port = 3000;

// ----------------------------------------------------
// 2. 数据库配置
// ----------------------------------------------------
// --- 数据库连接 ---
if (MONGO_URI) {
    mongoose.connect(MONGO_URI)
        .then(() => console.log('✅ MongoDB 连接成功!'))
        .catch(err => console.error('❌ MongoDB 连接失败:', err));
} else {
    console.warn('⚠️ 环境变量中未找到 MONGO_URI，跳过数据库连接。');
}

// --- 验光数据 Schema 定义 ---
const OptometrySchema = new mongoose.Schema({
    timestamp: { type: Date, default: Date.now },
    originalFileId: String,
    optometryData: Object,
    rightSph: Number
});
const OptometryModel = mongoose.model('OptometryRecord', OptometrySchema);


// ----------------------------------------------------
// 3. 中间件配置 (必须在所有路由之前)
// ----------------------------------------------------
// 📢 CORS 配置 (用于允许前端访问)
const corsOptions = {
    // 🚨 注意：如果你使用手机访问，这里必须是你的前端实际 IP，而不是 localhost
    origin: 'http://localhost:5173',
    methods: ['GET', 'POST', 'OPTIONS'],
    optionsSuccessStatus: 200
};
app.use(cors(corsOptions)); // 启用 CORS
app.use(express.json());    // 🚨 启用 JSON Body 解析 (用于保存路由)

// 配置 multer 内存存储 (用于文件上传路由)
const upload = multer({ storage: multer.memoryStorage() });

const apiClient = new CozeAPI({
    token: COZE_API_KEY,
    baseURL: COZE_BASE_URL
});


// ----------------------------------------------------
// 4. 函数定义 (uploadToCoze 保持不变)
// ----------------------------------------------------
async function uploadToCoze(fileBuffer, originalname) {
    const form = new FormData();
    form.append('file', fileBuffer, {
        filename: originalname,
        contentType: 'image/jpeg'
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


// ----------------------------------------------------
// 5. 路由定义
// ----------------------------------------------------

// 核心 API 路由：接收前端文件，处理 Coze 逻辑
app.post('/api/process-optometry', upload.single('image'), async (req, res) => {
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
        const rawOutput = JSON.parse(workflowResponse.data);
        const finalStructuredData = JSON.parse(rawOutput.output);

        console.log('✅ 工作流执行成功，返回数据:', finalStructuredData);

        // 4. 返回最终的结构化数据给前端
        res.json({
            success: true,
            data: finalStructuredData,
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


// 🚨 保存校对后的数据路由
app.post('/api/save-optometry', async (req, res) => {
    // 1. 获取前端发送的数据 (依赖 app.use(express.json()) 的正确启用)
    const { optometryData, originalFileId } = req.body;

    if (!optometryData || !optometryData.right_eye || !optometryData.left_eye) {
        return res.status(400).json({ success: false, message: '数据结构不完整，无法保存' });
    }

    try {
        // 2. 创建 Mongoose 文档
        const newRecord = new OptometryModel({
            optometryData: optometryData,
            originalFileId: originalFileId,
            rightSph: Number(optometryData.right_eye?.far?.sph)
        });

        // 3. 写入数据库
        const savedRecord = await newRecord.save();

        // 4. 返回成功信息和新的数据库 ID
        res.json({ success: true, savedId: savedRecord._id });

    } catch (error) {
        console.error('数据库保存错误:', error);
        res.status(500).json({ success: false, message: '服务器存储数据失败' });
    }
});

// /backend/server.js (新增 GET 路由)

app.get('/api/history', async (req, res) => {
    try {
        // 查找所有记录，并按 timestamp 降序排列 (从近到远)
        const records = await OptometryModel.find({})
            .sort({ timestamp: -1 }) // -1 表示降序 (新的在前)
            .exec();

        res.json({ success: true, data: records });

    } catch (error) {
        console.error('获取历史记录失败:', error);
        res.status(500).json({ success: false, message: '服务器获取历史数据失败' });
    }
});

// 启动服务器
app.listen(port, () => {
    console.log(`Backend server running at http://localhost:${port}`);
});
