<template>
  <view class="page">
    <view v-if="loading" class="empty-tip">加载中...</view>
    <view v-else-if="!grouped.total" class="empty-tip">
      <text class="empty-icon">🌱</text>
      <text>还没有育苗中的植物</text>
      <text class="hint">在常规植物详情页点击「修剪并扦插」创建</text>
    </view>

    <template v-else>
      <view v-for="stage in stageKeys" :key="stage.key">
        <view v-if="grouped[stage.key].length" class="stage-section">
          <view class="stage-header">
            <text class="stage-icon">{{ stage.icon }}</text>
            <text class="stage-title">{{ stage.label }}</text>
            <text class="stage-count">（{{ grouped[stage.key].length }}）</text>
          </view>
          <view
            v-for="plant in grouped[stage.key]"
            :key="plant.id"
            class="plant-card"
            @click="goDetail(plant.id)"
          >
            <image class="cover" :src="coverSrc(plant.coverImage)" mode="aspectFill" />
            <view class="info">
              <text class="name">{{ plant.nickname }}</text>
              <text v-if="plant.species" class="species">{{ plant.species }}</text>
              <text class="date">创建于 {{ formatDate(plant.createdAt) }}</text>
            </view>
            <text class="arrow">›</text>
          </view>
        </view>
      </view>
    </template>
  </view>
</template>

<script setup>
import { ref, computed } from 'vue';
import { onShow } from '@dcloudio/uni-app';
import { plantApi } from '../../api/index';
import { getImageUrl } from '../../utils/request';
import { STAGE_LABELS, formatDate } from '../../utils/constants';
import { ensureLogin } from '../../utils/auth';

const defaultCover = '/static/default-plant.png';
const loading = ref(true);
const plantList = ref([]);

const stageKeys = [
  { key: 'water_rooting', label: STAGE_LABELS.water_rooting, icon: '💧' },
  { key: 'soil_transplant', label: STAGE_LABELS.soil_transplant, icon: '🪴' },
  { key: 'recovery', label: STAGE_LABELS.recovery, icon: '🌿' },
];

const grouped = computed(() => {
  const result = {
    water_rooting: [],
    soil_transplant: [],
    recovery: [],
    total: plantList.value.length,
  };
  for (const p of plantList.value) {
    if (result[p.propagationStage]) {
      result[p.propagationStage].push(p);
    }
  }
  return result;
});

function coverSrc(coverImage) {
  return coverImage ? getImageUrl(coverImage) : defaultCover;
}

async function loadData() {
  loading.value = true;
  try {
    plantList.value = await plantApi.list('propagation');
  } catch (e) {
    console.error(e);
  } finally {
    loading.value = false;
  }
}

function goDetail(id) {
  uni.navigateTo({ url: `/pages/plant-detail/plant-detail?id=${id}` });
}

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
  padding: 24rpx;
}

.stage-section {
  margin-bottom: 32rpx;
}

.stage-header {
  display: flex;
  align-items: center;
  margin-bottom: 16rpx;
}

.stage-icon {
  margin-right: 8rpx;
  font-size: 32rpx;
}

.stage-title {
  font-size: 30rpx;
  font-weight: 600;
  color: $color-primary-dark;
}

.stage-count {
  font-size: 24rpx;
  color: $color-text-secondary;
  margin-left: 8rpx;
}

.plant-card {
  display: flex;
  align-items: center;
  background: $card-bg;
  border-radius: $radius;
  padding: 20rpx;
  margin-bottom: 16rpx;
  box-shadow: 0 2rpx 12rpx rgba(141, 110, 99, 0.08);
}

.cover {
  width: 100rpx;
  height: 100rpx;
  border-radius: 12rpx;
  background: $color-primary-light;
  flex-shrink: 0;
}

.info {
  flex: 1;
  margin-left: 20rpx;
}

.name {
  font-size: 28rpx;
  font-weight: 600;
  color: $color-text;
  display: block;
}

.species {
  font-size: 24rpx;
  color: $color-wood;
  display: block;
  margin-top: 4rpx;
}

.date {
  font-size: 22rpx;
  color: $color-text-secondary;
  display: block;
  margin-top: 4rpx;
}

.arrow {
  color: $color-text-secondary;
  font-size: 32rpx;
}

.empty-tip {
  text-align: center;
  padding: 120rpx 40rpx;
  color: $color-text-secondary;
  font-size: 28rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16rpx;

  .empty-icon {
    font-size: 80rpx;
  }

  .hint {
    font-size: 24rpx;
    line-height: 1.6;
  }
}
</style>
