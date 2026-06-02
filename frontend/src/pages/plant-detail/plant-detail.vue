<template>
  <view class="page">
    <view v-if="loading" class="loading-tip">加载中...</view>
    <template v-else-if="plant">
      <!-- 档案头部 -->
      <view class="profile-card">
        <image class="cover" :src="coverSrc(plant.coverImage)" mode="aspectFill" />
        <view class="profile-info">
          <text class="name">{{ plant.nickname }}</text>
          <text v-if="plant.species" class="species">{{ plant.species }}</text>
          <text v-if="plant.environment" class="env">📍 {{ plant.environment }}</text>
          <view v-if="plant.plantType === 'propagation'" class="stage-badge">
            {{ plant.propagationStageLabel || '育苗中' }}
          </view>
          <view
            v-if="plant.plantType === 'regular'"
            class="water-badge"
            :class="{ overdue: plant.waterOverdue }"
          >
            💧 {{ plant.waterCountdown }}
          </view>
        </view>
      </view>

      <!-- 家族关系 -->
      <view v-if="plant.parent || plant.children.length" class="family-card">
        <text class="card-title">🌳 家族关系</text>
        <view v-if="plant.parent" class="family-row" @click="goDetail(plant.parent.id)">
          <text class="family-label">来自母本</text>
          <text class="family-name">{{ plant.parent.nickname }}</text>
          <text class="arrow">›</text>
        </view>
        <view v-if="plant.children.length" class="children-list">
          <text class="family-label">扦插分身（{{ plant.children.length }}）</text>
          <view
            v-for="child in plant.children"
            :key="child.id"
            class="family-row"
            @click="goDetail(child.id)"
          >
            <text class="family-name">{{ child.nickname }}</text>
            <text class="arrow">›</text>
          </view>
        </view>
      </view>

      <!-- 操作按钮 -->
      <view class="action-bar">
        <button
          v-if="plant.plantType === 'regular'"
          class="btn-action primary"
          @click="handleWater"
        >
          💧 已浇水
        </button>
        <button class="btn-action" @click="goCheckin">📝 日常打卡</button>
        <button
          v-if="plant.plantType === 'regular'"
          class="btn-action"
          @click="handlePropagate"
        >
          ✂️ 修剪并扦插
        </button>
        <button
          v-if="plant.plantType === 'propagation' && plant.propagationStage !== 'recovery'"
          class="btn-action"
          @click="handleNextStage"
        >
          ⏭ 推进阶段
        </button>
        <button
          v-if="plant.plantType === 'propagation' && plant.propagationStage === 'recovery'"
          class="btn-action graduate"
          @click="handleGraduate"
        >
          🎓 毕业转常规
        </button>
      </view>

      <!-- 时间轴 -->
      <view class="timeline-section">
        <text class="section-title">📅 时光轨迹</text>
        <view v-if="!logs.length" class="empty-tip">还没有记录，去打卡吧</view>
        <view v-else class="timeline">
          <view v-for="log in logs" :key="log.id" class="timeline-item">
            <view class="timeline-dot" />
            <view class="timeline-card">
              <text class="log-time">{{ formatDateTime(log.createdAt) }}</text>
              <view v-if="log.actionLabels.length" class="tags">
                <text v-for="tag in log.actionLabels" :key="tag" class="tag">{{ tag }}</text>
              </view>
              <text v-if="log.content" class="log-content">{{ log.content }}</text>
              <view v-if="log.photos.length" class="photo-row">
                <image
                  v-for="(photo, idx) in log.photos"
                  :key="idx"
                  class="log-photo"
                  :src="getImageUrl(photo)"
                  mode="aspectFill"
                  @click="previewPhoto(log.photos, idx)"
                />
              </view>
            </view>
          </view>
        </view>
      </view>
    </template>
  </view>
</template>

<script setup>
import { ref } from 'vue';
import { onLoad, onShow } from '@dcloudio/uni-app';
import { plantApi } from '../../api/index';
import { getImageUrl } from '../../utils/request';
import { formatDateTime, STAGE_LABELS } from '../../utils/constants';
import { ensureLogin } from '../../utils/auth';

const defaultCover = '/static/default-plant.png';
const plantId = ref(null);
const plant = ref(null);
const logs = ref([]);
const loading = ref(true);

function coverSrc(coverImage) {
  return coverImage ? getImageUrl(coverImage) : defaultCover;
}

async function loadData() {
  if (!plantId.value) return;
  loading.value = true;
  try {
    const [detail, logData] = await Promise.all([
      plantApi.get(plantId.value),
      plantApi.logs(plantId.value),
    ]);
    plant.value = detail;
    logs.value = logData.list;
    uni.setNavigationBarTitle({ title: detail.nickname });
  } catch (e) {
    console.error(e);
  } finally {
    loading.value = false;
  }
}

async function handleWater() {
  try {
    await plantApi.water(plantId.value);
    uni.showToast({ title: '浇水成功', icon: 'success' });
    loadData();
  } catch (e) {
    console.error(e);
  }
}

async function handlePropagate() {
  uni.showModal({
    title: '修剪并扦插',
    content: `确定从「${plant.value.nickname}」创建一棵扦插苗吗？`,
    success: async (res) => {
      if (!res.confirm) return;
      try {
        const child = await plantApi.propagate(plantId.value);
        uni.showToast({ title: '扦插苗已创建', icon: 'success' });
        setTimeout(() => {
          uni.navigateTo({ url: `/pages/plant-detail/plant-detail?id=${child.id}` });
        }, 800);
      } catch (e) {
        console.error(e);
      }
    },
  });
}

async function handleNextStage() {
  const current = plant.value.propagationStage;
  const nextKey = { water_rooting: 'soil_transplant', soil_transplant: 'recovery' }[current];
  uni.showModal({
    title: '推进阶段',
    content: `确认进入「${STAGE_LABELS[nextKey]}」？`,
    success: async (res) => {
      if (!res.confirm) return;
      try {
        await plantApi.advanceStage(plantId.value, false);
        uni.showToast({ title: '阶段已更新', icon: 'success' });
        loadData();
      } catch (e) {
        console.error(e);
      }
    },
  });
}

async function handleGraduate() {
  uni.showModal({
    title: '毕业啦',
    content: '确认将这棵扦插苗转为常规植物？',
    success: async (res) => {
      if (!res.confirm) return;
      try {
        await plantApi.advanceStage(plantId.value, true);
        uni.showToast({ title: '已转为常规植物', icon: 'success' });
        loadData();
      } catch (e) {
        console.error(e);
      }
    },
  });
}

function goCheckin() {
  uni.navigateTo({ url: `/pages/checkin/checkin?id=${plantId.value}` });
}

function goDetail(id) {
  uni.navigateTo({ url: `/pages/plant-detail/plant-detail?id=${id}` });
}

function previewPhoto(photos, index) {
  uni.previewImage({
    current: getImageUrl(photos[index]),
    urls: photos.map(getImageUrl),
  });
}

onLoad((options) => {
  plantId.value = options.id;
});

onShow(async () => {
  try {
    await ensureLogin();
    loadData();
  } catch (e) {
    console.error(e);
    loading.value = false;
  }
});
</script>

<style lang="scss" scoped>
@import '../../uni.scss';

.page {
  min-height: 100vh;
  padding: 24rpx 24rpx 60rpx;
}

.loading-tip {
  text-align: center;
  padding: 100rpx;
  color: $color-text-secondary;
}

.profile-card {
  display: flex;
  background: $card-bg;
  border-radius: $radius;
  padding: 24rpx;
  box-shadow: 0 2rpx 12rpx rgba(141, 110, 99, 0.08);
  margin-bottom: 20rpx;
}

.cover {
  width: 160rpx;
  height: 160rpx;
  border-radius: 12rpx;
  background: $color-primary-light;
  flex-shrink: 0;
}

.profile-info {
  flex: 1;
  margin-left: 24rpx;
  display: flex;
  flex-direction: column;
  gap: 8rpx;
}

.name {
  font-size: 36rpx;
  font-weight: 600;
  color: $color-text;
}

.species {
  font-size: 26rpx;
  color: $color-wood;
}

.env {
  font-size: 24rpx;
  color: $color-text-secondary;
}

.stage-badge {
  display: inline-flex;
  align-self: flex-start;
  background: #FFF3E0;
  color: $color-warning;
  font-size: 22rpx;
  padding: 6rpx 16rpx;
  border-radius: 8rpx;
  margin-top: 4rpx;
}

.water-badge {
  display: inline-flex;
  align-self: flex-start;
  background: $color-primary-light;
  color: $color-primary-dark;
  font-size: 22rpx;
  padding: 6rpx 16rpx;
  border-radius: 8rpx;
  margin-top: 4rpx;

  &.overdue {
    background: #FFF3E0;
    color: $color-warning;
  }
}

.family-card {
  background: $card-bg;
  border-radius: $radius;
  padding: 24rpx;
  margin-bottom: 20rpx;
}

.card-title {
  font-size: 28rpx;
  font-weight: 600;
  color: $color-primary-dark;
  display: block;
  margin-bottom: 16rpx;
}

.family-label {
  font-size: 24rpx;
  color: $color-text-secondary;
  display: block;
  margin-bottom: 8rpx;
}

.family-row {
  display: flex;
  align-items: center;
  padding: 16rpx 0;
  border-bottom: 1rpx solid $color-border;

  &:last-child {
    border-bottom: none;
  }
}

.family-name {
  flex: 1;
  font-size: 28rpx;
  color: $color-text;
}

.arrow {
  color: $color-text-secondary;
  font-size: 32rpx;
}

.action-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 16rpx;
  margin-bottom: 24rpx;
}

.btn-action {
  flex: 1;
  min-width: 200rpx;
  font-size: 26rpx;
  background: $card-bg;
  color: $color-text;
  border: 2rpx solid $color-border;
  border-radius: 32rpx;
  line-height: 72rpx;
  margin: 0;

  &.primary {
    background: $color-primary;
    color: #fff;
    border-color: $color-primary;
  }

  &.graduate {
    background: $color-primary-light;
    color: $color-primary-dark;
    border-color: $color-primary;
  }
}

.section-title {
  font-size: 30rpx;
  font-weight: 600;
  color: $color-primary-dark;
  display: block;
  margin-bottom: 20rpx;
}

.timeline-item {
  display: flex;
  padding-bottom: 24rpx;
}

.timeline-dot {
  width: 16rpx;
  height: 16rpx;
  border-radius: 50%;
  background: $color-primary;
  margin-top: 12rpx;
  margin-right: 20rpx;
  flex-shrink: 0;
}

.timeline-card {
  flex: 1;
  background: $card-bg;
  border-radius: $radius;
  padding: 20rpx;
}

.log-time {
  font-size: 22rpx;
  color: $color-text-secondary;
  display: block;
  margin-bottom: 8rpx;
}

.tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8rpx;
  margin-bottom: 8rpx;
}

.tag {
  font-size: 22rpx;
  background: $color-primary-light;
  color: $color-primary-dark;
  padding: 4rpx 12rpx;
  border-radius: 8rpx;
}

.log-content {
  font-size: 28rpx;
  color: $color-text;
  line-height: 1.6;
  display: block;
}

.photo-row {
  display: flex;
  flex-wrap: wrap;
  gap: 12rpx;
  margin-top: 12rpx;
}

.log-photo {
  width: 160rpx;
  height: 160rpx;
  border-radius: 8rpx;
}

.empty-tip {
  text-align: center;
  padding: 60rpx;
  color: $color-text-secondary;
  font-size: 28rpx;
}
</style>
