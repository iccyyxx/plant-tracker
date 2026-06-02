/**
 * 根据浇水周期计算下次推荐浇水时间
 * @param {Date|string|null} lastWateredAt - 最后浇水时间
 * @param {number} cycleDays - 浇水周期（天）
 * @returns {{ lastWateredAt: Date|null, nextWaterAt: Date|null }}
 */
function calcWateringSchedule(lastWateredAt, cycleDays) {
  if (!lastWateredAt) {
    return { lastWateredAt: null, nextWaterAt: null };
  }
  const last = new Date(lastWateredAt);
  const next = new Date(last);
  next.setDate(next.getDate() + cycleDays);
  return { lastWateredAt: last, nextWaterAt: next };
}

/**
 * 快捷浇水：记录当前时间并更新下次浇水时间
 */
function markWatered(cycleDays) {
  const now = new Date();
  const next = new Date(now);
  next.setDate(next.getDate() + cycleDays);
  return { lastWateredAt: now, nextWaterAt: next };
}

/**
 * 计算距下次浇水的倒计时描述
 */
function getWaterCountdown(nextWaterAt) {
  if (!nextWaterAt) return { text: '未设置', overdue: false, daysLeft: null };

  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const next = new Date(nextWaterAt);
  next.setHours(0, 0, 0, 0);
  const diffMs = next - now;
  const daysLeft = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

  if (daysLeft < 0) {
    return { text: `已超期 ${Math.abs(daysLeft)} 天`, overdue: true, daysLeft };
  }
  if (daysLeft === 0) {
    return { text: '今天该浇水', overdue: true, daysLeft: 0 };
  }
  return { text: `${daysLeft} 天后`, overdue: false, daysLeft };
}

module.exports = { calcWateringSchedule, markWatered, getWaterCountdown };
