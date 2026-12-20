import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import ProtectedRoute from "./components/common/ProtectedRoute";
import ScrollbarAutohide from "./components/common/ScrollbarAutohide";
import MainLayout from "./layouts/MainLayout";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import DashboardPage from "./pages/DashboardPage";
import EquipmentListPage from "./pages/EquipmentListPage";
import EquipmentDetailPage from "./pages/EquipmentDetailPage";
import MyBookingsPage from "./pages/MyBookingsPage";
import ProfilePage from "./pages/ProfilePage";
import ManageEquipmentsPage from "./pages/ManageEquipmentsPage";
import ManageBookingsPage from "./pages/ManageBookingsPage";
import ManageCancellationsPage from "./pages/ManageCancellationsPage";
import ManageUsersPage from "./pages/ManageUsersPage";

export default function App() {
  return (
    <BrowserRouter>
      <ScrollbarAutohide />
      <AuthProvider>
        <Routes>
          {/* Nhóm route xác thực công khai */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          {/* Nhóm route bên trong khung ứng dụng Dark Sidebar */}
          <Route
            element={
              <ProtectedRoute>
                <MainLayout />
              </ProtectedRoute>
            }
          >
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/equipments" element={<EquipmentListPage />} />
            <Route
              path="/equipments/:equipmentId"
              element={<EquipmentDetailPage />}
            />
            <Route path="/my-bookings" element={<MyBookingsPage />} />
            <Route path="/profile" element={<ProfilePage />} />

            {/* Phân khu dành riêng cho MANAGER */}
            <Route
              path="/manage/equipments"
              element={
                <ProtectedRoute allowedRoles={["MANAGER"]}>
                  <ManageEquipmentsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/manage/bookings"
              element={
                <ProtectedRoute allowedRoles={["MANAGER"]}>
                  <ManageBookingsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/manage/cancellations"
              element={
                <ProtectedRoute allowedRoles={["MANAGER"]}>
                  <ManageCancellationsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/manage/users"
              element={
                <ProtectedRoute allowedRoles={["MANAGER"]}>
                  <ManageUsersPage />
                </ProtectedRoute>
              }
            />
          </Route>

          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
