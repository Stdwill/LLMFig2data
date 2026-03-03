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
const COZE_API_KEY = process.env.COZE_API_KEY || 'pat_4wVuCyeJ8FWlSFiXnXiwNYIbfDZsdij502XTlXqTEJBgKCsxAZ1rt0zGGjAVF0EM';
const WORKFLOW_ID = process.env.WORKFLOW_ID || '7563955816475754547';
const ORDER_WORKFLOW_ID = process.env.ORDER_WORKFLOW_ID || '7612690778309771307';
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
    // 🚀 新增关联字段：指向 Customer 集合的 ID
    customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true },

    timestamp: { type: Date, default: Date.now },
    originalFileId: String,
    optometryData: Object,
    rightSph: Number
});
const OptometryModel = mongoose.model('OptometryRecord', OptometrySchema);

// --- 新增客户数据 Schema 定义 ---
const CustomerSchema = new mongoose.Schema({
    name: { type: String, required: true, trim: true }, // 客户姓名 (必填)
    phone: { type: String, trim: true, unique: true, sparse: true }, // 手机号 (可选，但唯一)
    birthdate: Date, // 生日 (可选)
    createdAt: { type: Date, default: Date.now }
});

const CustomerModel = mongoose.model('Customer', CustomerSchema);

// --- 订单数据 Schema 定义 ---
const OrderSchema = new mongoose.Schema({
    // 关联客户 ID
    customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true },
    timestamp: { type: Date, default: Date.now },
    originalFileId: String,
    orderData: Object, // 完整的订单数据
    totalAmount: Number // 订单总金额
});
const OrderModel = mongoose.model('Order', OrderSchema);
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

// 订单处理 API 路由：接收前端订单照片，处理 Coze 逻辑
app.post('/api/process-order', upload.single('image'), async (req, res) => {
    // 检查是否有文件上传
    if (!req.file) {
        return res.status(400).send({ success: false, message: '未接收到文件。请检查前端上传字段是否为 "image"。' });
    }

    const { buffer, originalname } = req.file;

    try {
        // 1. 上传文件到 Coze
        const fileId = await uploadToCoze(buffer, originalname);

        // 2. 触发 Coze 订单工作流
        console.log(`🚀 正在使用 file_id: ${fileId} 触发订单工作流...`);
        const workflowResponse = await apiClient.workflows.runs.create({
            workflow_id: ORDER_WORKFLOW_ID,
            parameters: {
                "input": JSON.stringify({ file_id: fileId })
            },
        });

        // 3. 解析工作流结果
        const rawOutput = JSON.parse(workflowResponse.data);
        const finalStructuredData = JSON.parse(rawOutput.output);

        console.log('✅ 订单工作流执行成功，返回数据:', finalStructuredData);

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
            message: error.message || '服务器处理订单文件时发生错误。'
        });
    }
});



// 🚨 保存校对后的数据路由
app.post('/api/save-optometry', async (req, res) => {
    // 1. 获取前端发送的数据
    const {
        optometryData,
        originalFileId,
        customerName, // 🚀 新增：客户姓名
        customerPhone // 🚀 新增：客户手机号
    } = req.body;

    if (!optometryData || !customerName) {
        return res.status(400).json({ success: false, message: '数据结构不完整或客户姓名缺失，无法保存' });
    }

    try {
        // --- 查找或创建客户 ---
        let customer;

        // 尝试用手机号查找现有客户 (如果手机号存在)
        if (customerPhone) {
            customer = await CustomerModel.findOne({ phone: customerPhone });
        }

        // 如果客户不存在，或者没有提供手机号，则通过姓名查找，如果还找不到就创建
        if (!customer) {
            customer = await CustomerModel.findOneAndUpdate(
                { name: customerName }, // 查找条件
                { $set: {
                    name: customerName,
                    // 如果有手机号，尝试更新或设置
                    ...(customerPhone && { phone: customerPhone })
                }},
                { upsert: true, new: true, setDefaultsOnInsert: true } // 关键：不存在则创建 (upsert)
            );
        }

        // --- 保存验光记录 ---
        const newRecord = new OptometryModel({
            customerId: customer._id, // 🚀 关联客户 ID
            optometryData: optometryData,
            originalFileId: originalFileId,
            rightSph: Number(optometryData.right_eye?.far?.sph)
        });

        const savedRecord = await newRecord.save();

        // 🚀 新增：存储成功日志
        console.log(`✅ 验光记录保存成功! 客户: ${customer.name} (ID: ${customer._id}), 记录ID: ${savedRecord._id}`);

        res.json({
            success: true,
            savedId: savedRecord._id,
            customerId: customer._id,
            customerName: customer.name // 返回客户姓名，方便前端确认
        });

    } catch (error) {
        console.error('数据库保存错误:', error);
        res.status(500).json({ success: false, message: '服务器存储数据失败' });
    }
});

// 🚨 保存订单数据路由
app.post('/api/save-order', async (req, res) => {
    // 1. 获取前端发送的数据
    const {
        orderData,
        originalFileId,
        customerName, // 客户姓名
        customerPhone // 客户手机号
    } = req.body;

    if (!orderData || !customerName) {
        return res.status(400).json({ success: false, message: '数据结构不完整或客户姓名缺失，无法保存' });
    }

    try {
        // --- 查找或创建客户 ---
        let customer;

        // 尝试用手机号查找现有客户 (如果手机号存在)
        if (customerPhone) {
            customer = await CustomerModel.findOne({ phone: customerPhone });
        }

        // 如果客户不存在，或者没有提供手机号，则通过姓名查找，如果还找不到就创建
        if (!customer) {
            customer = await CustomerModel.findOneAndUpdate(
                { name: customerName }, // 查找条件
                { $set: {
                    name: customerName,
                    // 如果有手机号，尝试更新或设置
                    ...(customerPhone && { phone: customerPhone })
                }},
                { upsert: true, new: true, setDefaultsOnInsert: true } // 关键：不存在则创建 (upsert)
            );
        }

        // --- 保存订单记录 ---
        const newOrder = new OrderModel({
            customerId: customer._id, // 关联客户 ID
            orderData: orderData,
            originalFileId: originalFileId,
            totalAmount: orderData.payment?.total || 0 // 订单总金额
        });

        const savedOrder = await newOrder.save();

        // 新增：存储成功日志
        console.log(`✅ 订单记录保存成功! 客户: ${customer.name} (ID: ${customer._id}), 订单ID: ${savedOrder._id}, 总金额: ${savedOrder.totalAmount}`);

        res.json({
            success: true,
            savedId: savedOrder._id,
            customerId: customer._id,
            customerName: customer.name // 返回客户姓名，方便前端确认
        });

    } catch (error) {
        console.error('订单数据库保存错误:', error);
        res.status(500).json({ success: false, message: '服务器存储订单数据失败' });
    }
});

// /backend/server.js (新增 GET 路由)

// 🚨 历史记录查询路由，现在支持通过 query 参数进行过滤
app.get('/api/history', async (req, res) => {
    // 🚀 1. 获取查询参数
    const searchKey = req.query.searchKey;

    let customerFilter = {};
    let recordFilter = {};

    try {
        if (searchKey) {
            // 🚀 2. 如果存在搜索关键词，首先在 Customer 集合中查找匹配的客户 ID

            // 构建客户查询条件：模糊匹配姓名 或 精确匹配手机号
            const searchCondition = {
                $or: [
                    // 模糊匹配姓名 (使用正则表达式，'i' 表示不区分大小写)
                    { name: { $regex: searchKey, $options: 'i' } },
                    // 精确匹配手机号
                    { phone: searchKey }
                ]
            };

            // 查找所有匹配的客户，并只返回他们的 _id
            const matchingCustomers = await CustomerModel.find(searchCondition).select('_id');

            // 如果找到了匹配的客户
            if (matchingCustomers.length > 0) {
                // 提取所有匹配的客户 ID
                const customerIds = matchingCustomers.map(c => c._id);

                // 3. 构建验光记录过滤条件：只查询这些客户 ID 对应的记录
                recordFilter = { customerId: { $in: customerIds } };

            } else {
                // 如果没有找到匹配的客户，返回空数组，避免查询所有记录
                return res.json({ success: true, data: [] });
            }
        }

        // 4. 查询验光记录，并按时间倒序排序 (最新在前)
        const history = await OptometryModel.find(recordFilter) // 使用 recordFilter
            .sort({ timestamp: -1 })
            .populate('customerId', 'name phone') // 关联客户信息
            .exec();

        // 5. 返回结果
        console.log(`[DEBUG] Returning ${history.length} optometry records.`);
        res.json({ success: true, data: history });

    } catch (error) {
        console.error('获取历史记录时发生数据库错误:', error);
        res.status(500).json({ success: false, message: '服务器查询历史记录失败' });
    }
});

// 🚨 订单历史记录查询路由，支持通过 query 参数进行过滤
app.get('/api/order-history', async (req, res) => {
    // 1. 获取查询参数
    const searchKey = req.query.searchKey;

    let recordFilter = {};

    try {
        if (searchKey) {
            // 2. 如果存在搜索关键词，首先在 Customer 集合中查找匹配的客户 ID

            // 构建客户查询条件：模糊匹配姓名 或 精确匹配手机号
            const searchCondition = {
                $or: [
                    // 模糊匹配姓名 (使用正则表达式，'i' 表示不区分大小写)
                    { name: { $regex: searchKey, $options: 'i' } },
                    // 精确匹配手机号
                    { phone: searchKey }
                ]
            };

            // 查找所有匹配的客户，并只返回他们的 _id
            const matchingCustomers = await CustomerModel.find(searchCondition).select('_id');

            // 如果找到了匹配的客户
            if (matchingCustomers.length > 0) {
                // 提取所有匹配的客户 ID
                const customerIds = matchingCustomers.map(c => c._id);

                // 3. 构建订单记录过滤条件：只查询这些客户 ID 对应的记录
                recordFilter = { customerId: { $in: customerIds } };

            } else {
                // 如果没有找到匹配的客户，返回空数组，避免查询所有记录
                return res.json({ success: true, data: [] });
            }
        }

        // 4. 查询订单记录，并按时间倒序排序 (最新在前)
        const orderHistory = await OrderModel.find(recordFilter) // 使用 recordFilter
            .sort({ timestamp: -1 })
            .populate('customerId', 'name phone') // 关联客户信息
            .exec();

        // 5. 返回结果
        console.log(`[DEBUG] Returning ${orderHistory.length} order records.`);
        res.json({ success: true, data: orderHistory });

    } catch (error) {
        console.error('获取订单历史记录时发生数据库错误:', error);
        res.status(500).json({ success: false, message: '服务器查询订单历史记录失败' });
    }
});

// 启动服务器
app.listen(port, () => {
    console.log(`Backend server running at http://localhost:${port}`);
});
