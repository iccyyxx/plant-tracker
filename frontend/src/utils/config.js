// 真机预览用的局域网 IP（你的电脑 IP 不变时可固定写死）
const LAN_BASE_URL = 'http://192.168.138.171:3000';
const LOCAL_BASE_URL = 'http://localhost:3000';

/** 开发者工具模拟器走 localhost，真机走局域网 IP */
function detectBaseUrl() {
  try {
    if (typeof uni !== 'undefined') {
      const { platform } = uni.getSystemInfoSync();
      if (platform === 'devtools') {
        return LOCAL_BASE_URL;
      }
    }
  } catch {
    // ignore
  }
  return LAN_BASE_URL;
}

export const BASE_URL = detectBaseUrl();

// 开发模式：true = 跳过 uni.login，直接走后端 /api/auth/dev-login
export const USE_DEV_LOGIN = true;
