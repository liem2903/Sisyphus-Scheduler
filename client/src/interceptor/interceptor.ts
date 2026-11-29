import axios from 'axios';

let isRefreshing = false;
let waiters: {
  resolve: (value?: unknown) => void;
  reject: (err?: unknown) => void;
}[] = [];


export const api = axios.create({
    baseURL: '/api',
    withCredentials: true,
});

api.interceptors.response.use(
    (response) => response,
    async (error) => {
        const original_request = error.config;

        // Network errors and timeouts have no response, so guard before reading it.
        if (error.response?.data?.error !== 'Expired token') {
            return Promise.reject(error);
        }

        if (!original_request || original_request._retry) {
            return Promise.reject(error);
        }

        original_request._retry = true;

        if (isRefreshing) {
            return new Promise((resolve, reject) => {
                waiters.push({resolve, reject});
            }).then(() => api(original_request));
        }

        isRefreshing = true;

        try {
            await api.get('/auth/refresh');
            waiters.forEach(w => w.resolve());
            return api(original_request);
        } catch (err) {
            // Refresh failed: fail every queued request too, or they hang forever.
            waiters.forEach(w => w.reject(err));
            return Promise.reject(error);
        } finally {
            waiters = [];
            isRefreshing = false;
        }
    }
)