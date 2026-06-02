export const ACTION_OPTIONS = [
  { value: 'water', label: '浇水', icon: '💧' },
  { value: 'fertilize', label: '施肥', icon: '🌱' },
  { value: 'prune', label: '修剪', icon: '✂️' },
  { value: 'repot', label: '换盆', icon: '🪴' },
  { value: 'pesticide', label: '打药', icon: '🧪' },
];

export const STAGE_LABELS = {
  water_rooting: '水培诱根期',
  soil_transplant: '已定植土培',
  recovery: '缓苗中',
};

export const STAGE_ORDER = ['water_rooting', 'soil_transplant', 'recovery'];

export function formatDateTime(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function formatDate(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
