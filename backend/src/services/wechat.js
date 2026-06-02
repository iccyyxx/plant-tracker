/**
 * 微信小程序 code 换取 openid
 * 文档：https://developers.weixin.qq.com/miniprogram/dev/OpenApiDoc/user-login/code2Session.html
 */
async function code2Session(code) {
  const appId = process.env.WX_APPID;
  const secret = process.env.WX_SECRET;

  if (!appId || !secret) {
    console.warn('[auth] 未配置 WX_APPID/WX_SECRET，使用开发模式登录');
    return { openid: 'dev_local_user', sessionKey: null };
  }

  const url = new URL('https://api.weixin.qq.com/sns/jscode2session');
  url.searchParams.set('appid', appId);
  url.searchParams.set('secret', secret);
  url.searchParams.set('js_code', code);
  url.searchParams.set('grant_type', 'authorization_code');

  const res = await fetch(url);
  const data = await res.json();

  if (data.errcode) {
    const err = new Error(data.errmsg || '微信登录失败');
    err.status = 400;
    err.errcode = data.errcode;
    throw err;
  }

  return { openid: data.openid, sessionKey: data.session_key };
}

module.exports = { code2Session };
