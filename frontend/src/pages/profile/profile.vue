<template>
  <view class="page">
    <view class="profile-card">
      <button class="avatar-btn" open-type="chooseAvatar" @chooseavatar="onChooseAvatar">
        <image
          class="avatar"
          :src="avatarDisplay"
          mode="aspectFill"
        />
        <text class="avatar-tip">点击换头像</text>
      </button>

      <view class="info-section">
        <text class="label">昵称</text>
        <input
          v-model="nickname"
          class="nickname-input"
          type="nickname"
          placeholder="点击输入昵称"
          maxlength="32"
        />
      </view>

      <button class="btn-save" :loading="saving" @click="handleSave">
        保存资料
      </button>
    </view>

    <view class="stats-card">
      <text class="card-title">账号信息</text>
      <view class="stat-row">
        <text class="stat-label">用户 ID</text>
        <text class="stat-value">{{ user?.id || '-' }}</text>
      </view>
      <view class="stat-row">
        <text class="stat-label">登录状态</text>
        <text class="stat-value ok">已登录</text>
      </view>
    </view>

    <view class="hint-card">
      <text class="hint-title">💡 登录说明</text>
      <text class="hint-text">小程序启动时会自动完成微信登录，你的植物数据已与账号绑定，换设备登录后数据同步可见。</text>
      <text class="hint-text">生产环境请在 backend/.env 中配置 WX_APPID 和 WX_SECRET。</text>
    </view>
  </view>
</template>

<script setup>
import { ref, computed } from 'vue';
import { onShow } from '@dcloudio/uni-app';
import { authApi } from '../../api/auth';
import { getUser, setAuth, getToken, ensureLogin } from '../../utils/auth';
import { getImageUrl, uploadFile } from '../../utils/request';

const defaultAvatar = '/static/default-avatar.png';
const user = ref(null);
const nickname = ref('');
const avatarUrl = ref('');
const saving = ref(false);

const avatarDisplay = computed(() => {
  if (avatarUrl.value) {
    return avatarUrl.value.startsWith('http') || avatarUrl.value.startsWith('wxfile')
      ? avatarUrl.value
      : getImageUrl(avatarUrl.value);
  }
  return defaultAvatar;
});

async function loadUser() {
  try {
    await ensureLogin();
    const data = await authApi.me();
    user.value = data;
    nickname.value = data.nickname || '';
    avatarUrl.value = data.avatarUrl || '';
    setAuth(getToken(), data);
  } catch (e) {
    console.error(e);
  }
}

async function onChooseAvatar(e) {
  const tempPath = e.detail.avatarUrl;
  if (!tempPath) return;
  try {
    uni.showLoading({ title: '上传中...' });
    const url = await uploadFile(tempPath);
    avatarUrl.value = url;
    uni.hideLoading();
  } catch (err) {
    uni.hideLoading();
    console.error(err);
  }
}

async function handleSave() {
  if (!nickname.value.trim()) {
    uni.showToast({ title: '请填写昵称', icon: 'none' });
    return;
  }

  saving.value = true;
  try {
    const payload = { nickname: nickname.value.trim() };
    if (avatarUrl.value && !avatarUrl.value.startsWith('wxfile')) {
      payload.avatarUrl = avatarUrl.value;
    }
    const data = await authApi.updateProfile(payload);
    user.value = data;
    setAuth(getToken(), data);
    uni.showToast({ title: '保存成功', icon: 'success' });
  } catch (e) {
    console.error(e);
  } finally {
    saving.value = false;
  }
}

onShow(() => {
  const cached = getUser();
  if (cached) {
    user.value = cached;
    nickname.value = cached.nickname || '';
    avatarUrl.value = cached.avatarUrl || '';
  }
  loadUser();
});
</script>

<style lang="scss" scoped>
@import '../../uni.scss';

.page {
  min-height: 100vh;
  padding: 24rpx;
}

.profile-card {
  background: $card-bg;
  border-radius: $radius;
  padding: 40rpx 32rpx;
  box-shadow: 0 2rpx 12rpx rgba(141, 110, 99, 0.08);
  margin-bottom: 24rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.avatar-btn {
  background: transparent;
  border: none;
  padding: 0;
  margin: 0 0 32rpx;
  line-height: 1;
  display: flex;
  flex-direction: column;
  align-items: center;

  &::after {
    border: none;
  }
}

.avatar {
  width: 160rpx;
  height: 160rpx;
  border-radius: 50%;
  background: $color-primary-light;
  border: 4rpx solid $color-primary-light;
}

.avatar-tip {
  font-size: 22rpx;
  color: $color-text-secondary;
  margin-top: 12rpx;
}

.info-section {
  width: 100%;
  margin-bottom: 32rpx;
}

.label {
  font-size: 26rpx;
  color: $color-text-secondary;
  display: block;
  margin-bottom: 12rpx;
}

.nickname-input {
  width: 100%;
  height: 80rpx;
  background: $color-wood-light;
  border-radius: 12rpx;
  padding: 0 24rpx;
  font-size: 30rpx;
  box-sizing: border-box;
  text-align: center;
}

.btn-save {
  width: 100%;
  background: $color-primary;
  color: #fff;
  border-radius: 48rpx;
  font-size: 30rpx;
  height: 80rpx;
  line-height: 80rpx;
  border: none;
}

.stats-card,
.hint-card {
  background: $card-bg;
  border-radius: $radius;
  padding: 28rpx;
  margin-bottom: 24rpx;
  box-shadow: 0 2rpx 12rpx rgba(141, 110, 99, 0.08);
}

.card-title {
  font-size: 28rpx;
  font-weight: 600;
  color: $color-primary-dark;
  display: block;
  margin-bottom: 16rpx;
}

.stat-row {
  display: flex;
  justify-content: space-between;
  padding: 12rpx 0;
  border-bottom: 1rpx solid $color-border;

  &:last-child {
    border-bottom: none;
  }
}

.stat-label {
  font-size: 26rpx;
  color: $color-text-secondary;
}

.stat-value {
  font-size: 26rpx;
  color: $color-text;

  &.ok {
    color: $color-primary-dark;
  }
}

.hint-title {
  font-size: 26rpx;
  font-weight: 600;
  display: block;
  margin-bottom: 12rpx;
}

.hint-text {
  font-size: 24rpx;
  color: $color-text-secondary;
  line-height: 1.7;
  display: block;
  margin-bottom: 8rpx;
}
</style>
