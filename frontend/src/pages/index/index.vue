<template>
  <view class="page">
    <!-- 待浇水提醒 -->
    <view v-if="dueList.length" class="due-section">
      <view class="section-title">
        <text class="title-icon">💧</text>
        <text>今日待浇水</text>
      </view>
      <scroll-view scroll-x class="due-scroll">
        <view
          v-for="item in dueList"
          :key="item.id"
          class="due-chip"
          :class="{ overdue: item.waterOverdue }"
        >
          <text>{{ item.nickname }}</text>
        </view>
      </scroll-view>
    </view>

    <!-- 常规植物列表 -->
    <view class="section">
      <view class="section-title">
        <text class="title-icon">🌿</text>
        <text>我的植物</text>
        <text class="count">（{{ plantList.length }}）</text>
      </view>

      <view v-if="loginError" class="empty-tip">
        <text class="empty-icon">🔐</text>
        <text>登录失败，无法加载数据</text>
        <button class="btn-relogin" size="mini" @click="retryLogin">重新登录</button>
      </view>

      <view v-else-if="loading" class="empty-tip">加载中...</view>
      <view v-else-if="!plantList.length" class="empty-tip">
        <text class="empty-icon">🪴</text>
        <text>还没有植物，点击下方按钮添加第一棵吧</text>
      </view>

      <view v-else class="plant-grid">
        <view
          v-for="plant in plantList"
          :key="plant.id"
          class="plant-card"
          @click="goDetail(plant.id)"
        >
          <image
            class="plant-cover"
            :src="coverSrc(plant.coverImage)"
            mode="aspectFill"
          />
          <view class="plant-info">
            <text class="plant-name">{{ plant.nickname }}</text>
            <text v-if="plant.species" class="plant-species">{{ plant.species }}</text>
            <text v-if="plant.environment" class="plant-env">📍 {{ plant.environment }}</text>
            <view
              class="water-badge"
              :class="{ overdue: plant.waterOverdue, unset: !plant.nextWaterAt }"
            >
              <text>💧 {{ plant.waterCountdown }}</text>
            </view>
          </view>
          <button class="btn-water" size="mini" @click.stop="handleWater(plant)">
            已浇水
          </button>
        </view>
      </view>
    </view>

    <!-- 悬浮添加按钮 -->
    <view class="fab" @click="goAdd">
      <text class="fab-icon">+</text>
    </view>
  </view>
</template>

<script setup>
import { ref } from 'vue';
import { onShow } from '@dcloudio/uni-app';
import { plantApi } from '../../api/index';
import { getImageUrl } from '../../utils/request';
import { ensureLogin } from '../../utils/auth';

const defaultCover = '/static/default-plant.png';

function coverSrc(coverImage) {
  return coverImage ? getImageUrl(coverImage) : defaultCover;
}

const loading = ref(true);
const plantList = ref([]);
const dueList = ref([]);
const loginError = ref(false);

async function loadData() {
  loading.value = true;
  try {
    const [plants, due] = await Promise.all([
      plantApi.list('regular'),
      plantApi.wateringDue(),
    ]);
    plantList.value = plants;
    dueList.value = due;
  } catch (e) {
    console.error(e);
  } finally {
    loading.value = false;
  }
}

async function handleWater(plant) {
  try {
    await plantApi.water(plant.id);
    uni.showToast({ title: '浇水记录成功', icon: 'success' });
    loadData();
  } catch (e) {
    console.error(e);
  }
}

function goAdd() {
  uni.navigateTo({ url: '/pages/plant-add/plant-add' });
}

function goDetail(id) {
  uni.navigateTo({ url: `/pages/plant-detail/plant-detail?id=${id}` });
}

async function retryLogin() {
  loginError.value = false;
  loading.value = true;
  try {
    await ensureLogin(true);
    await loadData();
  } catch (e) {
    console.error(e);
    loginError.value = true;
    loading.value = false;
  }
}

onShow(async () => {
  try {
    loginError.value = false;
    await ensureLogin();
    loadData();
  } catch (e) {
    console.error(e);
    loginError.value = true;
    loading.value = false;
  }
});
</script>

<style lang="scss" scoped>
@import '../../uni.scss';

.page {
  min-height: 100vh;
  padding: 24rpx 24rpx 160rpx;
}

.section-title {
  display: flex;
  align-items: center;
  font-size: 32rpx;
  font-weight: 600;
  color: $color-primary-dark;
  margin-bottom: 20rpx;

  .title-icon {
    margin-right: 8rpx;
  }

  .count {
    font-size: 26rpx;
    font-weight: 400;
    color: $color-text-secondary;
    margin-left: 8rpx;
  }
}

.due-section {
  background: $card-bg;
  border-radius: $radius;
  padding: 24rpx;
  margin-bottom: 24rpx;
  box-shadow: 0 2rpx 12rpx rgba(76, 175, 80, 0.08);
}

.due-scroll {
  white-space: nowrap;
}

.due-chip {
  display: inline-block;
  background: $color-primary-light;
  color: $color-primary-dark;
  padding: 12rpx 24rpx;
  border-radius: 32rpx;
  font-size: 26rpx;
  margin-right: 16rpx;

  &.overdue {
    background: #FFF3E0;
    color: $color-warning;
  }
}

.plant-grid {
  display: flex;
  flex-direction: column;
  gap: 20rpx;
}

.plant-card {
  display: flex;
  align-items: center;
  background: $card-bg;
  border-radius: $radius;
  padding: 20rpx;
  box-shadow: 0 2rpx 12rpx rgba(141, 110, 99, 0.08);
}

.plant-cover {
  width: 120rpx;
  height: 120rpx;
  border-radius: 12rpx;
  background: $color-primary-light;
  flex-shrink: 0;
}

.plant-info {
  flex: 1;
  margin-left: 20rpx;
  display: flex;
  flex-direction: column;
  gap: 6rpx;
  overflow: hidden;
}

.plant-name {
  font-size: 30rpx;
  font-weight: 600;
  color: $color-text;
}

.plant-species {
  font-size: 24rpx;
  color: $color-wood;
}

.plant-env {
  font-size: 22rpx;
  color: $color-text-secondary;
}

.water-badge {
  display: inline-flex;
  align-self: flex-start;
  font-size: 22rpx;
  padding: 4rpx 12rpx;
  border-radius: 8rpx;
  background: $color-primary-light;
  color: $color-primary-dark;
  margin-top: 4rpx;

  &.overdue {
    background: #FFF3E0;
    color: $color-warning;
  }

  &.unset {
    background: #F5F5F5;
    color: $color-text-secondary;
  }
}

.btn-water {
  flex-shrink: 0;
  background: $color-primary !important;
  color: #fff !important;
  border: none;
  border-radius: 32rpx;
  font-size: 24rpx;
  padding: 0 24rpx;
  line-height: 56rpx;
  margin: 0;
}

.empty-tip {
  text-align: center;
  padding: 80rpx 40rpx;
  color: $color-text-secondary;
  font-size: 28rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16rpx;

  .empty-icon {
    font-size: 80rpx;
  }
}

.btn-relogin {
  margin-top: 24rpx;
  background: $color-primary !important;
  color: #fff !important;
  border: none;
  border-radius: 32rpx;
  padding: 0 40rpx;
}

.fab {
  position: fixed;
  right: 40rpx;
  bottom: 80rpx;
  width: 100rpx;
  height: 100rpx;
  border-radius: 50%;
  background: $color-primary;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 8rpx 24rpx rgba(76, 175, 80, 0.4);
  z-index: 100;

  .fab-icon {
    color: #fff;
    font-size: 56rpx;
    line-height: 1;
    font-weight: 300;
  }
}
</style>
