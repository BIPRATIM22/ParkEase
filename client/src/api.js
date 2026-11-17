import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  timeout: 10000
});

api.interceptors.response.use(
  response => response,
  error => {
    const message =
      error.response?.data?.message || error.message || 'Request failed';

    return Promise.reject(new Error(message));
  }
);

// Payment API
export const payParkingRecord = (recordId) => {
  return api.post(`/parking/${recordId}/payment`);
};

export default api;