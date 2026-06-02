# 🌱 植物生长轨迹记录器

个人专属植物养护与扦插记录微信小程序。

## 技术栈

| 层级 | 技术 |
|------|------|
| 前端 | uni-app + Vue3（微信小程序） |
| 后端 | Node.js + Express |
| 数据库 | MySQL 8.x |
| 图片存储 | 后端 `uploads/` 静态目录 |

## 目录结构

```
plant-tracker/
├── docs/             # 技术文档
│   └── 技术方案设计文档.md
├── backend/          # Node.js 后端服务
├── frontend/         # uni-app 微信小程序前端
└── README.md
```

## 技术文档

详细架构、数据库、API 规范与开发进度追踪见：[docs/技术方案设计文档.md](./docs/技术方案设计文档.md)

## 快速启动

### 1. 初始化数据库

```bash
mysql -u root -p < backend/database/init.sql
```

### 2. 启动后端

```bash
cd backend
cp .env.example .env   # 修改数据库连接信息
npm install
npm run dev
```

后端默认运行在 `http://localhost:3000`

### 3. 启动前端

使用 HBuilderX 打开 `frontend/` 目录，或使用 CLI：

```bash
cd frontend
npm install
npm run dev:mp-weixin
```

在微信开发者工具中导入 `frontend/dist/dev/mp-weixin` 目录。

> 前端源码位于 `frontend/src/`（uni-app Vue3 标准结构）。

### 4. 开发注意

- 小程序请求域名：本地开发勾选「不校验合法域名」。
- 修改 `frontend/src/utils/config.js` 中的 `BASE_URL`（当前：`http://192.168.138.171:3000`）。
- **游客模式报错**：若控制台出现 `webapi_getwxaasyncsecinfo:fail`，点击右上角 **「游客模式」切换为测试号/AppID**。当前 `USE_DEV_LOGIN = true` 已完全跳过微信 SDK，仅用 HTTP 开发登录。
- 生产微信登录：配置 AppID 后将 `USE_DEV_LOGIN` 改为 `false`，并在 `backend/.env` 填写 `WX_APPID` / `WX_SECRET`。
