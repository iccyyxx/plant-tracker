const TOKEN_KEY = 'token';
const USER_KEY = 'user';
import { BASE_URL, USE_DEV_LOGIN } from './config';

let loginPromise = null;

export function getToken() {
  return uni.getStorageSync(TOKEN_KEY) || '';
}

export function getUser() {
  return uni.getStorageSync(USER_KEY) || null;
}

export function setAuth(token, user) {
  uni.setStorageSync(TOKEN_KEY, token);
  if (user) {
    uni.setStorageSync(USER_KEY, user);
  }
}

export function clearAuth() {
  uni.removeStorageSync(TOKEN_KEY);
  uni.removeStorageSync(USER_KEY);
}

function tryParseJson(str) {
  try {
    return JSON.parse(str);
  } catch {
    return null;
  }
}

function isUnauthorizedResponse(res) {
  const status = Number(res.statusCode);
  const data = typeof res.data === 'string' ? tryParseJson(res.data) : res.data;
  return status === 401 || data?.code === 401;
}

function postLogin(url, body = {}) {
  return new Promise((resolve, reject) => {
    uni.request({
      url: `${BASE_URL}${url}`,
      method: 'POST',
      data: body,
      header: { 'Content-Type': 'application/json' },
      timeout: 15000,
      success: (r) => {
        const resBody = typeof r.data === 'string' ? tryParseJson(r.data) : r.data;
        if (r.statusCode >= 200 && r.statusCode < 300 && resBody?.code === 0) {
          resolve(resBody.data);
        } else {
          reject(resBody || r);
        }
      },
      fail: reject,
    });
  });
}

/** 开发兜底登录：纯 HTTP，不调用任何微信 SDK */
async function devLogin() {
  const res = await postLogin('/api/auth/dev-login');
  if (!res?.token) throw new Error('开发登录未返回 token');
  setAuth(res.token, res.user);
  return res;
}

/** 微信 code 登录（需真实 AppID） */
async function wxCodeLogin() {
  const loginRes = await new Promise((resolve, reject) => {
    uni.login({ provider: 'weixin', success: resolve, fail: reject });
  });
  if (!loginRes?.code) throw new Error('获取微信 code 失败');

  const res = await postLogin('/api/auth/login', { code: loginRes.code });
  if (!res?.token) throw new Error('微信登录未返回 token');
  setAuth(res.token, res.user);
  return res;
}

export async function wxLogin() {
  if (loginPromise) return loginPromise;

  loginPromise = (async () => {
    if (USE_DEV_LOGIN) {
      return devLogin();
    }
    try {
      return await wxCodeLogin();
    } catch (e) {
      console.warn('[auth] 微信登录失败，降级开发登录', e);
      return devLogin();
    }
  })();

  try {
    return await loginPromise;
  } finally {
    loginPromise = null;
  }
}

/** 页面请求前调用，保证 token 就绪 */
export async function ensureLogin(force = false) {
  if (force) {
    clearAuth();
  }

  if (!getToken() || force) {
    await wxLogin();
  }

  if (!getToken()) {
    throw new Error('登录失败，请重试');
  }

  return getUser();
}

export { isUnauthorizedResponse };
