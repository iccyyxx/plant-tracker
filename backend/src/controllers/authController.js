const pool = require('../config/db');
const { code2Session } = require('../services/wechat');
const { signToken } = require('../utils/jwt');

function formatUser(row) {
  return {
    id: row.id,
    openid: row.openid,
    nickname: row.nickname,
    avatarUrl: row.avatar_url,
    createdAt: row.created_at,
  };
}

async function findOrCreateUser(openid) {
  let [rows] = await pool.query('SELECT * FROM users WHERE openid = ?', [openid]);
  if (rows.length) return rows[0];

  if (openid === 'dev_local_user') {
    [rows] = await pool.query(
      "SELECT * FROM users WHERE openid = 'default_user' OR id = 1 LIMIT 1"
    );
    if (rows.length) {
      await pool.query('UPDATE users SET openid = ? WHERE id = ?', [openid, rows[0].id]);
      return { ...rows[0], openid };
    }
  }

  const [result] = await pool.query(
    'INSERT INTO users (openid, nickname) VALUES (?, ?)',
    [openid, '植物爱好者']
  );
  [rows] = await pool.query('SELECT * FROM users WHERE id = ?', [result.insertId]);
  return rows[0];
}

function sendLoginSuccess(res, user) {
  const token = signToken({ userId: user.id, openid: user.openid });
  res.json({
    code: 0,
    data: { token, user: formatUser(user) },
  });
}

/** POST /api/auth/login - 微信 code 登录 */
async function login(req, res) {
  try {
    const { code } = req.body;
    if (!code) {
      return res.status(400).json({ code: 400, message: '缺少登录 code' });
    }

    const { openid } = await code2Session(code);
    const user = await findOrCreateUser(openid);
    sendLoginSuccess(res, user);
  } catch (err) {
    console.error(err);
    res.status(err.status || 500).json({
      code: err.status || 500,
      message: err.message || '登录失败',
    });
  }
}

/** POST /api/auth/dev-login - 开发环境免 code 登录（未配置 WX_APPID 时可用） */
async function devLogin(req, res) {
  if (process.env.WX_APPID && process.env.WX_SECRET) {
    return res.status(403).json({ code: 403, message: '生产环境不可用' });
  }

  try {
    const user = await findOrCreateUser('dev_local_user');
    sendLoginSuccess(res, user);
  } catch (err) {
    console.error(err);
    res.status(500).json({ code: 500, message: '开发登录失败' });
  }
}

/** GET /api/auth/me */
async function me(req, res) {
  try {
    const [rows] = await pool.query('SELECT * FROM users WHERE id = ?', [req.userId]);
    if (!rows.length) {
      return res.status(404).json({ code: 404, message: '用户不存在' });
    }
    res.json({ code: 0, data: formatUser(rows[0]) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ code: 500, message: '获取用户信息失败' });
  }
}

/** PUT /api/auth/profile */
async function updateProfile(req, res) {
  try {
    const { nickname, avatarUrl } = req.body;
    const updates = [];
    const params = [];

    if (nickname?.trim()) {
      updates.push('nickname = ?');
      params.push(nickname.trim());
    }
    if (avatarUrl) {
      updates.push('avatar_url = ?');
      params.push(avatarUrl);
    }

    if (!updates.length) {
      return res.status(400).json({ code: 400, message: '没有可更新的内容' });
    }

    params.push(req.userId);
    await pool.query(`UPDATE users SET ${updates.join(', ')} WHERE id = ?`, params);

    const [rows] = await pool.query('SELECT * FROM users WHERE id = ?', [req.userId]);
    res.json({ code: 0, data: formatUser(rows[0]) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ code: 500, message: '更新资料失败' });
  }
}

module.exports = { login, devLogin, me, updateProfile };
