const ACTION_LABELS = {
  water: '浇水',
  fertilize: '施肥',
  prune: '修剪',
  repot: '换盆',
  pesticide: '打药',
};

const STAGE_LABELS = {
  water_rooting: '水培诱根期',
  soil_transplant: '已定植土培',
  recovery: '缓苗中',
};

const STAGE_ORDER = ['water_rooting', 'soil_transplant', 'recovery'];

const LOG_TYPE_LABELS = {
  checkin: '日常打卡',
  water: '快捷浇水',
  propagation: '扦插繁育',
  stage_change: '阶段变更',
  system: '系统记录',
};

function formatLog(row) {
  const actions = row.actions ? (typeof row.actions === 'string' ? JSON.parse(row.actions) : row.actions) : [];
  const photos = row.photos ? (typeof row.photos === 'string' ? JSON.parse(row.photos) : row.photos) : [];
  return {
    id: row.id,
    plantId: row.plant_id,
    logType: row.log_type,
    logTypeLabel: LOG_TYPE_LABELS[row.log_type] || row.log_type,
    actions,
    actionLabels: actions.map((a) => ACTION_LABELS[a] || a),
    content: row.content,
    photos,
    createdAt: row.created_at,
  };
}

module.exports = {
  ACTION_LABELS,
  STAGE_LABELS,
  STAGE_ORDER,
  LOG_TYPE_LABELS,
  formatLog,
};
