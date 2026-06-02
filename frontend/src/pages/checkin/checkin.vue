<template>
  <view class="page">
    <view class="plant-bar">
      <text class="plant-name">{{ plantName || '打卡' }}</text>
    </view>

    <view class="form-card">
      <!-- 动作多选 -->
      <view class="form-item">
        <text class="label">今日动作</text>
        <view class="action-grid">
          <view
            v-for="item in ACTION_OPTIONS"
            :key="item.value"
            class="action-chip"
            :class="{ active: selectedActions.includes(item.value) }"
            @click="toggleAction(item.value)"
          >
            <text class="action-icon">{{ item.icon }}</text>
            <text>{{ item.label }}</text>
          </view>
        </view>
      </view>

      <!-- 照片 -->
      <view class="form-item">
        <text class="label">现场照片</text>
        <view class="photo-grid">
          <view
            v-for="(photo, idx) in photos"
            :key="idx"
            class="photo-item"
          >
            <image class="photo" :src="getImageUrl(photo)" mode="aspectFill" />
            <text class="photo-del" @click="removePhoto(idx)">×</text>
          </view>
          <view v-if="photos.length < 9" class="photo-add" @click="choosePhotos">
            <text class="add-icon">+</text>
          </view>
        </view>
      </view>

      <!-- 心得 -->
      <view class="form-item">
        <text class="label">养护心得</text>
        <textarea
          v-model="content"
          class="textarea"
          placeholder="今天长新叶子了..."
          maxlength="500"
        />
      </view>
    </view>

    <button class="btn-submit" :loading="submitting" @click="handleSubmit">
      提交打卡
    </button>
  </view>
</template>

<script setup>
import { ref } from 'vue';
import { onLoad } from '@dcloudio/uni-app';
import { plantApi } from '../../api/index';
import { getImageUrl, uploadFile } from '../../utils/request';
import { ACTION_OPTIONS } from '../../utils/constants';
import { ensureLogin } from '../../utils/auth';

const plantId = ref(null);
const plantName = ref('');
const selectedActions = ref([]);
const photos = ref([]);
const content = ref('');
const submitting = ref(false);

function toggleAction(value) {
  const idx = selectedActions.value.indexOf(value);
  if (idx >= 0) {
    selectedActions.value.splice(idx, 1);
  } else {
    selectedActions.value.push(value);
  }
}

async function choosePhotos() {
  try {
    const res = await new Promise((resolve, reject) => {
      uni.chooseImage({
        count: 9 - photos.value.length,
        sizeType: ['compressed'],
        sourceType: ['album', 'camera'],
        success: resolve,
        fail: reject,
      });
    });
    uni.showLoading({ title: '上传中...' });
    for (const path of res.tempFilePaths) {
      const url = await uploadFile(path);
      photos.value.push(url);
    }
    uni.hideLoading();
  } catch (e) {
    uni.hideLoading();
    console.error(e);
  }
}

function removePhoto(idx) {
  photos.value.splice(idx, 1);
}

async function handleSubmit() {
  if (!selectedActions.value.length && !content.value.trim() && !photos.value.length) {
    uni.showToast({ title: '请至少填写一项', icon: 'none' });
    return;
  }

  submitting.value = true;
  try {
    await plantApi.checkin(plantId.value, {
      actions: selectedActions.value,
      content: content.value.trim() || undefined,
      photos: photos.value,
    });
    uni.showToast({ title: '打卡成功', icon: 'success' });
    setTimeout(() => uni.navigateBack(), 800);
  } catch (e) {
    console.error(e);
  } finally {
    submitting.value = false;
  }
}

onLoad(async (options) => {
  plantId.value = options.id;
  try {
    await ensureLogin();
    const plant = await plantApi.get(options.id);
    plantName.value = plant.nickname;
  } catch (e) {
    console.error(e);
  }
});
</script>

<style lang="scss" scoped>
@import '../../uni.scss';

.page {
  min-height: 100vh;
  padding: 24rpx 24rpx 60rpx;
}

.plant-bar {
  background: $color-primary-light;
  border-radius: $radius;
  padding: 20rpx 24rpx;
  margin-bottom: 20rpx;
}

.plant-name {
  font-size: 28rpx;
  color: $color-primary-dark;
  font-weight: 500;
}

.form-card {
  background: $card-bg;
  border-radius: $radius;
  padding: 32rpx;
  box-shadow: 0 2rpx 12rpx rgba(141, 110, 99, 0.08);
}

.form-item {
  margin-bottom: 32rpx;
}

.label {
  display: block;
  font-size: 28rpx;
  font-weight: 500;
  margin-bottom: 16rpx;
}

.action-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 16rpx;
}

.action-chip {
  display: flex;
  align-items: center;
  gap: 8rpx;
  padding: 16rpx 24rpx;
  border-radius: 32rpx;
  background: $color-wood-light;
  font-size: 26rpx;
  color: $color-text-secondary;
  border: 2rpx solid transparent;

  &.active {
    background: $color-primary-light;
    color: $color-primary-dark;
    border-color: $color-primary;
  }
}

.action-icon {
  font-size: 28rpx;
}

.photo-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 16rpx;
}

.photo-item {
  position: relative;
  width: 160rpx;
  height: 160rpx;
}

.photo {
  width: 100%;
  height: 100%;
  border-radius: 12rpx;
}

.photo-del {
  position: absolute;
  top: -8rpx;
  right: -8rpx;
  width: 36rpx;
  height: 36rpx;
  background: rgba(0, 0, 0, 0.6);
  color: #fff;
  border-radius: 50%;
  text-align: center;
  line-height: 36rpx;
  font-size: 24rpx;
}

.photo-add {
  width: 160rpx;
  height: 160rpx;
  border-radius: 12rpx;
  border: 2rpx dashed $color-border;
  display: flex;
  align-items: center;
  justify-content: center;
  background: $color-wood-light;
}

.add-icon {
  font-size: 48rpx;
  color: $color-text-secondary;
}

.textarea {
  width: 100%;
  min-height: 200rpx;
  background: $color-wood-light;
  border-radius: 12rpx;
  padding: 20rpx 24rpx;
  font-size: 28rpx;
  box-sizing: border-box;
}

.btn-submit {
  margin-top: 40rpx;
  background: $color-primary;
  color: #fff;
  border-radius: 48rpx;
  font-size: 32rpx;
  height: 88rpx;
  line-height: 88rpx;
  border: none;
}
</style>
