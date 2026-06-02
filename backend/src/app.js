require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');

const plantsRouter = require('./routes/plants');
const uploadRouter = require('./routes/upload');
const authRouter = require('./routes/auth');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 静态文件：图片访问
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

app.get('/api/health', (_req, res) => {
  res.json({ code: 0, message: 'ok' });
});

app.use('/api/auth', authRouter);
app.use('/api/plants', plantsRouter);
app.use('/api/upload', uploadRouter);

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ code: 500, message: err.message || '服务器错误' });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`🌱 Plant Tracker API running at http://0.0.0.0:${PORT}`);
});
