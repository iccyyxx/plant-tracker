import { request } from '../utils/request';

export const authApi = {
  me() {
    return request({ url: '/api/auth/me' });
  },

  updateProfile(data) {
    return request({ url: '/api/auth/profile', method: 'PUT', data });
  },
};
