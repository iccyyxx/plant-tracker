import { request } from '../utils/request';

export const plantApi = {
  list(type) {
    const query = type ? `?type=${type}` : '';
    return request({ url: `/api/plants${query}` });
  },

  wateringDue() {
    return request({ url: '/api/plants/watering-due' });
  },

  get(id) {
    return request({ url: `/api/plants/${id}` });
  },

  create(data) {
    return request({ url: '/api/plants', method: 'POST', data });
  },

  water(id) {
    return request({ url: `/api/plants/${id}/water`, method: 'POST' });
  },

  logs(id, page = 1) {
    return request({ url: `/api/plants/${id}/logs?page=${page}` });
  },

  checkin(id, data) {
    return request({ url: `/api/plants/${id}/checkin`, method: 'POST', data });
  },

  propagate(id) {
    return request({ url: `/api/plants/${id}/propagate`, method: 'POST' });
  },

  advanceStage(id, graduate = false) {
    return request({ url: `/api/plants/${id}/stage`, method: 'PUT', data: { graduate } });
  },
};
