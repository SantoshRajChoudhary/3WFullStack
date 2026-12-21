import axios from 'axios';

const API_BASE_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace(/\/$/, '');

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 20000,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('tp_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    if (config.data instanceof FormData) {
      delete config.headers['Content-Type'];
    }
    return config;
  },
  (error) => Promise.reject(error)
);

apiClient.interceptors.response.use(
  (response) => {
    const payload = response.data;
    if (payload && typeof payload === 'object' && 'success' in payload && 'data' in payload) {
      return payload.data;
    }
    return payload;
  },
  (error) => {
    if (!error.response) {
      return Promise.reject(
        new Error('Unable to reach the server. Please verify the backend is running.')
      );
    }

    const message =
      error.response.data?.message ||
      `Request failed (${error.response.status}). Please try again.`;

    const normalized = new Error(message);
    normalized.status = error.response.status;
    return Promise.reject(normalized);
  }
);

export const authService = {
  signup(payload) {
    return apiClient.post('/auth/signup', payload);
  },

  login(payload) {
    return apiClient.post('/auth/login', payload);
  },

  getCurrentUser() {
    return apiClient.get('/auth/me');
  },

  updateProfile(payload) {
    return apiClient.patch('/auth/profile', payload);
  },
};

export const postService = {
  getPosts({
    page = 1,
    limit = 10,
    sort = 'latest',
    search = '',
    author = '',
    onlyImages = false,
  } = {}) {
    const params = { page, limit, sort };
    if (search.trim()) params.search = search.trim();
    if (author.trim()) params.author = author.trim();
    if (onlyImages) params.onlyImages = 'true';

    return apiClient.get('/posts', { params });
  },

  getHighlights() {
    return apiClient.get('/posts/highlights');
  },

  getPostById(postId) {
    return apiClient.get(`/posts/${postId}`);
  },

  createPost(payload) {
    return apiClient.post('/posts', payload);
  },

  updatePost(postId, text) {
    return apiClient.patch(`/posts/${postId}`, { text });
  },

  toggleLikePost(postId) {
    return apiClient.post(`/posts/${postId}/like`);
  },

  addComment(postId, text) {
    return apiClient.post(`/posts/${postId}/comments`, { text });
  },

  getComments(postId) {
    return apiClient.get(`/posts/${postId}/comments`);
  },

  deleteComment(postId, commentId) {
    return apiClient.delete(`/posts/${postId}/comments/${commentId}`);
  },

  deletePost(postId) {
    return apiClient.delete(`/posts/${postId}`);
  },
};

export default apiClient;
