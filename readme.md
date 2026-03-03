## 启动项目

前端启动，

```
# 步骤 1: 确保你当前位于 frontend 目录
cd frontend 

# 步骤 2: 运行 Vite 开发命令
npm run dev
```

后端启动，

```
# 步骤 1: 确保你当前位于 backend 目录
cd backend 

# 步骤 2: 运行服务器文件 (假设服务器文件名为 server.js)
node server.js
```

## 扣子令牌

service identity

```
sat_e3GDI9IRyVLBUWaCwxx1ARu99gMUXIPdNDtT7BftUItaWSPDEH6aAj4IL7q58EUO
```

api管理网址：[服务身份及凭证 - 扣子](https://www.coze.cn/open/oauth/sats)

## 服务器IP

```
124.223.184.192:5173
```

## 域名

```
const allowedOrigins = [
    'http://localhost:5173', // 本地开发
    'http://124.223.184.192:5173', // 公共IP + Vite端口 (你现在遇到的情况)
    'http://188669.xyz:5173', // 域名 + Vite端口 (未来可能的情况)
    'http://188669.xyz' // 域名 + 默认HTTP端口 (80)
];
```

## 访问地址

```
http://www.188669.xyz:3000/
124.223.184.192:3000
```



## 存储

db数据库密码

```
db.createUser(
  {
    user: "std",                     // <--- 新的用户名
    pwd: "simple123@",             // <--- 必须替换为你自己的安全密码
    roles: [
      { role: "readWrite", db: "llmfig" }    // 授予 llmfig 数据库的读写权限
    ]
  }
)
```

查询数据库

```
mongosh

db.optometryrecords.find().limit(10)
db.optometryrecords.countDocuments({})

db.customers.find().limit(10)

```

删除数据库

```
db.optometryrecords.deleteMany({})
```

数据结构

```
[
  {
    _id: ObjectId('692b30b90294994266d9a741'),
    originalFileId: '7578202229769863168',
    optometryData: {
      right_eye: { far: { sph: '-2.50', cyl: '-0.50', axs: '180' } },
      left_eye: { far: { sph: '-2.50', cyl: '-0.75', axs: '170' } },
      pd: ''
    },
    rightSph: -2.5,
    timestamp: ISODate('2025-11-29T17:43:21.735Z'),
    __v: 0
  }
]
```

## 推送代码

```
# 1. 暂存所有更改
git add .

# 2. 提交更改并添加描述信息
git commit -m "Fix: 修复了首页的显示bug"

# 3. 推送到 GitHub
git push origin master
```

