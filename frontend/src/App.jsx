import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import ProtectedRoute from "./components/common/ProtectedRoute";
import MainLayout from "./layouts/MainLayout";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import DashboardPage from "./pages/DashboardPage";
import EquipmentListPage from "./pages/EquipmentListPage";
import EquipmentDetailPage from "./pages/EquipmentDetailPage";
import ProfilePage from "./pages/ProfilePage";
import StagePlaceholderPage from "./pages/StagePlaceholderPage";

export default function App() {
  return (
    <BrowserRouter>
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
            <Route
              path="/my-bookings"
              element={
                <StagePlaceholderPage
                  stageLabel="Sắp triển khai ở Chặng tiếp theo"
                  heading="Lịch đặt thiết bị của tôi"
                  description="Theo dõi các ca đặt sắp diễn ra, lịch sử sử dụng thiết bị và chủ động hủy lịch trước thời điểm bắt đầu ca."
                />
              }
            />
            <Route path="/profile" element={<ProfilePage />} />

            {/* Phân khu dành riêng cho MANAGER */}
            <Route
              path="/manage/equipments"
              element={
                <ProtectedRoute allowedRoles={["MANAGER"]}>
                  <StagePlaceholderPage
                    stageLabel="Sắp triển khai ở Chặng Quản trị (Quyền MANAGER)"
                    heading="Quản lý danh mục & trạng thái thiết bị"
                    description="Thêm mới, cập nhật thông tin và chuyển đổi trạng thái Sẵn sàng / Ngừng nhận đặt kèm cảnh báo các ca đặt tương lai."
                  />
                </ProtectedRoute>
              }
            />
            <Route
              path="/manage/bookings"
              element={
                <ProtectedRoute allowedRoles={["MANAGER"]}>
                  <StagePlaceholderPage
                    stageLabel="Sắp triển khai ở Chặng Quản trị (Quyền MANAGER)"
                    heading="Quản lý toàn bộ lượt đặt phòng Lab"
                    description="Tra cứu đa tiêu chí theo thiết bị, thành viên, trạng thái, khoảng ngày và hỗ trợ hủy ca bắt buộc kèm lý do."
                  />
                </ProtectedRoute>
              }
            />
            <Route
              path="/manage/cancellations"
              element={
                <ProtectedRoute allowedRoles={["MANAGER"]}>
                  <StagePlaceholderPage
                    stageLabel="Sắp triển khai ở Chặng Quản trị (Quyền MANAGER)"
                    heading="Nhật ký hủy lịch toàn hệ thống"
                    description="Đối soát minh bạch thời điểm hủy, người thực hiện hủy và lý do chi tiết của từng lượt đặt bị hủy."
                  />
                </ProtectedRoute>
              }
            />
            <Route
              path="/manage/users"
              element={
                <ProtectedRoute allowedRoles={["MANAGER"]}>
                  <StagePlaceholderPage
                    stageLabel="Sắp triển khai ở Chặng Quản trị (Quyền MANAGER)"
                    heading="Quản lý thành viên & phân quyền"
                    description="Tạo tài khoản nội bộ, chuyển đổi vai trò MEMBER / MANAGER và quản lý danh sách người dùng phòng Lab."
                  />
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
