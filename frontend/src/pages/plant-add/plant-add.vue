<template>
  <view class="page">
    <view class="form-card">
      <!-- 封面图 -->
      <view class="form-item">
        <text class="label">植物照片</text>
        <view class="photo-picker" @click="choosePhoto">
          <image
            v-if="form.coverImage"
            class="preview"
            :src="getImageUrl(form.coverImage)"
            mode="aspectFill"
          />
          <view v-else class="placeholder">
            <text class="placeholder-icon">📷</text>
            <text>点击上传照片</text>
          </view>
        </view>
      </view>

      <!-- 昵称 -->
      <view class="form-item">
        <text class="label required">植物昵称</text>
        <input
          v-model="form.nickname"
          class="input"
          placeholder="如：小绿、客厅龟背竹"
          maxlength="32"
        />
      </view>

      <!-- 品种 -->
      <view class="form-item">
        <text class="label">品种</text>
        <input
          v-model="form.species"
          class="input"
          placeholder="如：龟背竹、绿萝"
          maxlength="64"
        />
      </view>

      <!-- 养护环境 -->
      <view class="form-item">
        <text class="label">养护环境</text>
        <input
          v-model="form.environment"
          class="input"
          placeholder="如：南阳台、客厅窗边"
          maxlength="64"
        />
      </view>

      <!-- 浇水周期 -->
      <view class="form-item">
        <text class="label">浇水周期（天）</text>
        <view class="cycle-row">
          <view
            v-for="day in cycleOptions"
            :key="day"
            class="cycle-chip"
            :class="{ active: form.wateringCycleDays === day }"
            @click="form.wateringCycleDays = day"
          >
            {{ day }}天
          </view>
        </view>
        <input
          v-model.number="form.wateringCycleDays"
          class="input cycle-input"
          type="number"
          placeholder="自定义天数"
        />
      </view>

      <!-- 是否今天已浇水 -->
      <view class="form-item row">
        <text class="label">今天已浇过水</text>
        <switch
          :checked="form.wateredToday"
          color="#4CAF50"
          @change="form.wateredToday = $event.detail.value"
        />
      </view>
      <view v-if="form.wateredToday" class="hint">
        将自动记录今天为最后浇水日，并计算下次浇水时间
      </view>
    </view>

    <button class="btn-submit" :loading="submitting" @click="handleSubmit">
      保存植物档案
    </button>
  </view>
</template>

<script setup>
import { reactive, ref } from 'vue';
import { plantApi } from '../../api/index';
import { getImageUrl, uploadFile } from '../../utils/request';

const cycleOptions = [3, 5, 7, 10, 14];
const submitting = ref(false);

const form = reactive({
  nickname: '',
  species: '',
  environment: '',
  coverImage: '',
  wateringCycleDays: 7,
  wateredToday: false,
});

async function choosePhoto() {
  try {
    const res = await new Promise((resolve, reject) => {
      uni.chooseImage({
        count: 1,
        sizeType: ['compressed'],
        sourceType: ['album', 'camera'],
        success: resolve,
        fail: reject,
      });
    });
    uni.showLoading({ title: '上传中...' });
    const url = await uploadFile(res.tempFilePaths[0]);
    form.coverImage = url;
    uni.hideLoading();
  } catch (e) {
    uni.hideLoading();
    console.error(e);
  }
}

async function handleSubmit() {
  if (!form.nickname.trim()) {
    uni.showToast({ title: '请填写植物昵称', icon: 'none' });
    return;
  }

  submitting.value = true;
  try {
    const payload = {
      nickname: form.nickname.trim(),
      species: form.species.trim() || undefined,
      environment: form.environment.trim() || undefined,
      coverImage: form.coverImage || undefined,
      wateringCycleDays: form.wateringCycleDays || 7,
      plantType: 'regular',
    };

    if (form.wateredToday) {
      payload.lastWateredAt = new Date().toISOString();
    }

    await plantApi.create(payload);
    uni.showToast({ title: '添加成功', icon: 'success' });
    setTimeout(() => uni.navigateBack(), 800);
  } catch (e) {
    console.error(e);
  } finally {
    submitting.value = false;
  }
}
</script>

<style lang="scss" scoped>
@import '../../uni.scss';

.page {
  min-height: 100vh;
  padding: 24rpx 24rpx 60rpx;
}

.form-card {
  background: $card-bg;
  border-radius: $radius;
  padding: 32rpx;
  box-shadow: 0 2rpx 12rpx rgba(141, 110, 99, 0.08);
}

.form-item {
  margin-bottom: 32rpx;

  &.row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 16rpx;
  }
}

.label {
  display: block;
  font-size: 28rpx;
  color: $color-text;
  margin-bottom: 12rpx;
  font-weight: 500;

  &.required::before {
    content: '*';
    color: $color-danger;
    margin-right: 4rpx;
  }
}

.input {
  width: 100%;
  height: 80rpx;
  background: $color-wood-light;
  border-radius: 12rpx;
  padding: 0 24rpx;
  font-size: 28rpx;
  box-sizing: border-box;
}

.photo-picker {
  width: 200rpx;
  height: 200rpx;
  border-radius: 12rpx;
  overflow: hidden;
  background: $color-wood-light;
  border: 2rpx dashed $color-border;
}

.preview {
  width: 100%;
  height: 100%;
}

.placeholder {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: $color-text-secondary;
  font-size: 24rpx;
  gap: 8rpx;

  .placeholder-icon {
    font-size: 48rpx;
  }
}

.cycle-row {
  display: flex;
  flex-wrap: wrap;
  gap: 16rpx;
  margin-bottom: 16rpx;
}

.cycle-chip {
  padding: 12rpx 28rpx;
  border-radius: 32rpx;
  font-size: 26rpx;
  background: $color-wood-light;
  color: $color-text-secondary;
  border: 2rpx solid transparent;

  &.active {
    background: $color-primary-light;
    color: $color-primary-dark;
    border-color: $color-primary;
  }
}

.cycle-input {
  margin-top: 8rpx;
}

.hint {
  font-size: 24rpx;
  color: $color-text-secondary;
  padding: 0 0 16rpx;
  line-height: 1.5;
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
