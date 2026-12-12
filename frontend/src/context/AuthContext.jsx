import { createContext, useContext, useEffect, useState } from "react";
import { TOKEN_STORAGE_KEY } from "../services/api";
import {
  getMyProfileApi,
  loginApi,
  logoutApi,
  registerApi,
} from "../services/authService";
import { updateMyProfileApi } from "../services/userService";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Khi vừa mở web hoặc bấm F5: nếu có token trong localStorage -> gọi /users/my-profile khôi phục phiên
  useEffect(() => {
    const restoreSession = async () => {
      const token = localStorage.getItem(TOKEN_STORAGE_KEY);
      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const profile = await getMyProfileApi();
        setUser(profile);
      } catch {
        localStorage.removeItem(TOKEN_STORAGE_KEY);
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    restoreSession();
  }, []);

  const login = async (username, password) => {
    const authResult = await loginApi({ username, password });
    const token = authResult?.token;

    if (!token) {
      throw new Error("Không nhận được token xác thực từ máy chủ");
    }

    localStorage.setItem(TOKEN_STORAGE_KEY, token);

    try {
      const profile = await getMyProfileApi();
      setUser(profile);
      return profile;
    } catch (err) {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      setUser(null);
      throw err;
    }
  };

  const register = async ({ username, password, fullName }) => {
    return await registerApi({ username, password, fullName });
  };

  const updateProfile = async ({ fullName }) => {
    const updatedUser = await updateMyProfileApi({ fullName });
    setUser(updatedUser);
    return updatedUser;
  };

  const logout = async () => {
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    try {
      if (token) {
        await logoutApi(token);
      }
    } catch {
      // Bỏ qua lỗi mạng khi đăng xuất để luôn dọn sạch phiên ở máy khách
    } finally {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      setUser(null);
    }
  };

  const value = {
    user,
    loading,
    login,
    register,
    updateProfile,
    logout,
    isAuthenticated: Boolean(user),
    isManager: user?.role === "MANAGER",
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth phải được gọi bên trong AuthProvider");
  }
  return context;
}
