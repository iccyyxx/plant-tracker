const express = require('express');
const router = express.Router();
const upload = require('../middleware/upload');
const { requireAuth } = require('../middleware/auth');

router.use(requireAuth);

/** POST /api/upload - 单张图片上传 */
router.post('/', upload.single('file'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ code: 400, message: '请选择图片文件' });
  }
  const url = `/uploads/${req.file.filename}`;
  res.json({ code: 0, data: { url } });
});

module.exports = router;
