import axios from "axios";

export const TOKEN_STORAGE_KEY = "access_token";

const BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8080/api/v1";

// Các endpoint auth công khai không nên kích hoạt tự động refresh token khi trả 401
const AUTH_SKIP_REFRESH_PATHS = [
  "/auth/login",
  "/auth/register",
  "/auth/refresh-token",
  "/auth/logout",
];

const api = axios.create({
  baseURL: BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 15000,
});

// Giữ 1 Promise duy nhất nếu nhiều API cùng lúc nhận 401 -> chỉ gọi /auth/refresh-token ĐÚNG 1 LẦN
let refreshTokenPromise = null;

const clearTokenAndRedirectToLogin = () => {
  localStorage.removeItem(TOKEN_STORAGE_KEY);
  if (
    window.location.pathname !== "/login" &&
    window.location.pathname !== "/register"
  ) {
    window.location.href = "/login";
  }
};

// tự động gắn JWT Bearer Token vào mọi API gọi lên Backend
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// tự động thử Refresh Token khi gặp 401, thất bại mới đăng xuất
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const status = error.response?.status;
    const requestUrl = originalRequest?.url || "";

    const isAuthEndpoint = AUTH_SKIP_REFRESH_PATHS.some((path) =>
      requestUrl.includes(path)
    );

    if (
      status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !isAuthEndpoint
    ) {
      const oldToken = localStorage.getItem(TOKEN_STORAGE_KEY);
      if (!oldToken) {
        clearTokenAndRedirectToLogin();
        return Promise.reject(error);
      }

      originalRequest._retry = true;

      try {
        if (!refreshTokenPromise) {
          // Dùng axios trực tiếp (không dùng instance api) để tránh lặp vô tận vào interceptor
          refreshTokenPromise = axios
            // gọi post ở chiều đi rồi gán result vào res
            .post(`${BASE_URL}/auth/refresh-token`, { token: oldToken })
            .then((res) => {
              const newToken = res.data?.result?.token;
              if (!newToken) {
                throw new Error("Không nhận được token mới từ máy chủ");
              }
              localStorage.setItem(TOKEN_STORAGE_KEY, newToken);
              return newToken;
            })
            .finally(() => {
              refreshTokenPromise = null;
            });
        }
        // khi axios gọi api từ backend thì phải đợi backend xử lý xong (gọi xong lần đầu thì phải chờ )
        // lúc này thì phải dùng await để chờ, với đối tượng promise nằm trong heap 
        // Promise chạy 4 giai đoạn: pending, fullfilled, rejected
        // xong giai đoạn fullfilled thì trả kết quả cho await
        const newToken = await refreshTokenPromise;
        originalRequest.headers.Authorization = `Bearer ${newToken}`;
        return api(originalRequest);
      } catch (refreshError) {
        clearTokenAndRedirectToLogin();
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

export default api;
