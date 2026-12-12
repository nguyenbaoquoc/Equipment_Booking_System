import BrandLogo from "../common/BrandLogo";

const LAB_RULES = [
  {
    code: "01",
    title: "Tối đa 04 giờ mỗi lượt đặt",
    description:
      "Đảm bảo luân phiên quyền sử dụng máy móc và thiết bị đo kiểm chung giữa các thành viên phòng Lab.",
  },
  {
    code: "02",
    title: "Đặt lịch trước tối đa 14 ngày",
    description:
      "Chủ động tra cứu khung giờ trống theo thời gian thực để lên kế hoạch thực hành và nghiên cứu.",
  },
  {
    code: "03",
    title: "Khóa lịch tức thì & hủy linh hoạt",
    description:
      "Tự động kiểm tra chống trùng lịch ngay khi xác nhận và cho phép hủy ca trước thời điểm bắt đầu.",
  },
];

export default function AuthSplitLayout({ title, subtitle, children }) {
  return (
    <div className="min-h-screen grid bg-surface lg:grid-cols-2">
      {/* Cột trái: Khu vực biểu mẫu xác thực */}
      <div className="flex flex-col justify-center px-4 py-10 sm:px-8 lg:px-12">
        <div className="mx-auto w-full max-w-md">
          <div className="mb-8">
            <BrandLogo size="lg" />
            <h1 className="mt-6 text-2xl font-semibold text-foreground text-balance">
              {title}
            </h1>
            {subtitle && (
              <p className="mt-1.5 text-sm text-muted text-pretty">
                {subtitle}
              </p>
            )}
          </div>

          {children}
        </div>
      </div>

      {/* Cột phải: Bảng quy định vận hành phòng thí nghiệm (ẩn ở màn hẹp) */}
      <aside className="hidden lg:flex lg:flex-col lg:justify-between force-dark bg-surface px-12 py-12 text-foreground">
        <div className="max-w-lg">
          <span className="inline-flex items-center rounded-lg bg-primary-light px-3 py-1 text-xs font-medium text-primary">
            Quy chuẩn vận hành phòng thí nghiệm
          </span>
          <h2 className="mt-4 text-2xl font-semibold leading-snug text-foreground text-balance">
            Hệ thống đặt lịch và điều phối thiết bị phòng Lab tập trung
          </h2>
          <p className="mt-2 text-sm text-muted text-pretty">
            Tra cứu thiết bị sẵn sàng, theo dõi trực quan các khung giờ bận và
            quản lý lịch sử sử dụng minh bạch cho Thành viên lẫn Quản lý.
          </p>

          <div className="mt-8 divide-y divide-border-strong border-y border-border-strong">
            {LAB_RULES.map((rule) => (
              <div key={rule.code} className="flex items-start gap-4 py-5">
                <span className="font-mono text-xs font-semibold text-primary tabular-nums mt-0.5">
                  {rule.code}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-foreground">
                    {rule.title}
                  </p>
                  <p className="mt-1 text-sm text-muted text-pretty">
                    {rule.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <p className="text-xs text-muted">
          Lab Equipment Booking System (LEBS) · Phiên bản nội bộ v1.0
        </p>
      </aside>
    </div>
  );
}
