import { BASE_URL } from './config';
import { getToken, wxLogin, clearAuth, isUnauthorizedResponse } from './auth';

export { BASE_URL } from './config';

export function getImageUrl(path) {
  if (!path) return '';
  if (path.startsWith('http')) return path;
  return `${BASE_URL}${path}`;
}

function buildHeaders(extra = {}) {
  const headers = { 'Content-Type': 'application/json', ...extra };
  const token = getToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

function handleUnauthorized(options, resolve, reject, retried) {
  clearAuth();
  wxLogin()
    .then(() => request(options, true))
    .then(resolve)
    .catch((e) => {
      uni.showToast({ title: e?.message || '登录失败，请重试', icon: 'none' });
      reject(e);
    });
}

export function request(options, retried = false) {
  return new Promise((resolve, reject) => {
    uni.request({
      url: `${BASE_URL}${options.url}`,
      method: options.method || 'GET',
      data: options.data,
      header: buildHeaders(options.header),
      timeout: 15000,
      success: (res) => {
        if (isUnauthorizedResponse(res) && !retried && !options.skipAuth) {
          handleUnauthorized(options, resolve, reject, retried);
          return;
        }

        if (res.statusCode >= 200 && res.statusCode < 300) {
          if (res.data?.code === 0) {
            resolve(res.data.data);
          } else {
            uni.showToast({ title: res.data?.message || '请求失败', icon: 'none' });
            reject(res.data);
          }
        } else {
          uni.showToast({ title: res.data?.message || '网络错误', icon: 'none' });
          reject(res);
        }
      },
      fail: (err) => {
        const msg = err?.errMsg?.includes('timeout')
          ? '连接超时，请确认后端已启动'
          : '连接服务器失败';
        uni.showToast({ title: msg, icon: 'none' });
        reject(err);
      },
    });
  });
}

export function uploadFile(filePath, retried = false) {
  return new Promise((resolve, reject) => {
    uni.uploadFile({
      url: `${BASE_URL}/api/upload`,
      filePath,
      name: 'file',
      header: {
        Authorization: `Bearer ${getToken()}`,
      },
      success: (res) => {
        let data = {};
        try {
          data = JSON.parse(res.data);
        } catch {
          reject(new Error('上传响应解析失败'));
          return;
        }

        if (Number(res.statusCode) === 401 && !retried) {
          clearAuth();
          wxLogin()
            .then(() => uploadFile(filePath, true))
            .then(resolve)
            .catch(reject);
          return;
        }

        if (data.code === 0) {
          resolve(data.data.url);
        } else {
          uni.showToast({ title: data.message || '上传失败', icon: 'none' });
          reject(data);
        }
      },
      fail: reject,
    });
  });
}
