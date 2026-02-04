import axios from 'axios';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const api = axios.create({
  baseURL: API,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const auth = {
  createSession: (sessionId) => api.post('/auth/session', { session_id: sessionId }),
  getMe: () => api.get('/auth/me'),
  logout: () => api.post('/auth/logout'),
};

export const categories = {
  getAll: () => api.get('/categories'),
  create: (data) => api.post('/admin/categories', data),
};

export const products = {
  getAll: (params) => api.get('/products', { params }),
  getById: (id) => api.get(`/products/${id}`),
  create: (data) => api.post('/admin/products', data),
  update: (id, data) => api.put(`/admin/products/${id}`, data),
  delete: (id) => api.delete(`/admin/products/${id}`),
};

export const cart = {
  get: () => api.get('/cart'),
  add: (item) => api.post('/cart/add', item),
  update: (item) => api.put('/cart/update', item),
  remove: (productId, size, color) => api.delete('/cart/remove', { params: { product_id: productId, size, color } }),
};

export const wishlist = {
  get: () => api.get('/wishlist'),
  toggle: (productId) => api.post('/wishlist/toggle', null, { params: { product_id: productId } }),
};

export const addresses = {
  getAll: () => api.get('/addresses'),
  create: (data) => api.post('/addresses', data),
  update: (id, data) => api.put(`/addresses/${id}`, data),
  delete: (id) => api.delete(`/addresses/${id}`),
};

export const orders = {
  getAll: () => api.get('/orders'),
  getById: (id) => api.get(`/orders/${id}`),
  create: (data) => api.post('/orders/create', data),
  verify: (data) => api.post('/orders/verify', data),
};

export const admin = {
  getDashboardStats: () => api.get('/admin/dashboard/stats'),
  getAllOrders: () => api.get('/admin/orders'),
  updateOrderStatus: (id, status) => api.put(`/admin/orders/${id}/status`, { status }),
  getCloudinarySignature: (resourceType, folder) => api.get('/cloudinary/signature', { params: { resource_type: resourceType, folder } }),
};

export const uploadToCloudinary = async (file, signature) => {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('api_key', signature.api_key);
  formData.append('timestamp', signature.timestamp);
  formData.append('signature', signature.signature);
  formData.append('folder', signature.folder);
  
  const response = await axios.post(
    `https://api.cloudinary.com/v1_1/${signature.cloud_name}/${signature.resource_type}/upload`,
    formData
  );
  
  return response.data;
};

export default api;