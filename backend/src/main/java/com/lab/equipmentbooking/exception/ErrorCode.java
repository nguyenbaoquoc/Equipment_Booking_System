package com.lab.equipmentbooking.exception;

import org.springframework.http.HttpStatus;

import lombok.AllArgsConstructor;
import lombok.Getter;

@Getter
@AllArgsConstructor
public enum ErrorCode {

    /*
     * 200 — HttpStatus.OK
     * 201 — HttpStatus.CREATED
     * 400 — HttpStatus.BAD_REQUEST: Dữ liệu client gửi lên sai/thiếu (lỗi @Valid,
     * sai mật khẩu hiện tại, sai JSON/Enum, sai kiểu tham số URL).
     * 401 — HttpStatus.UNAUTHORIZED: Chưa xác thực (thiếu Token, Token hết hạn/sai
     * chữ ký, hoặc đăng nhập sai username/password).
     * 403 — HttpStatus.FORBIDDEN: Đã đăng nhập nhưng không đủ quyền (ví dụ MEMBER
     * gọi API của MANAGER).
     * 404 — HttpStatus.NOT_FOUND: Không tìm thấy tài nguyên (USER_NOT_FOUND,
     * EQUIPMENT_NOT_FOUND, BOOKING_NOT_FOUND).
     * 405 — HttpStatus.METHOD_NOT_ALLOWED: Gọi sai phương thức HTTP (ví dụ API là
     * PATCH nhưng gọi PUT).
     * 409 — HttpStatus.CONFLICT: Xung đột/trùng dữ liệu (USER_ALREADY_EXISTS,
     * EQUIPMENT_CODE_ALREADY_EXISTS, trùng lịch đặt, vi phạm khóa ngoại khi xóa).
     * 500 — HttpStatus.INTERNAL_SERVER_ERROR: Lỗi hệ thống chưa xác định
     */
    // Lỗi hệ thống không xác định
    UNCATEGORIZED_EXCEPTION(HttpStatus.INTERNAL_SERVER_ERROR, "Lỗi hệ thống chưa xác định, vui lòng thử lại sau"),
    INVALID_MESSAGE_KEY(HttpStatus.BAD_REQUEST, "Mã thông báo kiểm tra dữ liệu không hợp lệ"),
    INVALID_REQUEST_BODY(HttpStatus.BAD_REQUEST,
            "Dữ liệu JSON gửi lên sai định dạng hoặc chứa giá trị Enum không hợp lệ"),
    INVALID_PARAMETER_TYPE(HttpStatus.BAD_REQUEST, "Kiểu dữ liệu tham số trên đường dẫn không hợp lệ"),
    METHOD_NOT_ALLOWED(HttpStatus.METHOD_NOT_ALLOWED, "Phương thức HTTP không được hỗ trợ cho đường dẫn này"),
    DATA_INTEGRITY_VIOLATION(HttpStatus.CONFLICT, "Dữ liệu bị trùng lặp hoặc đang có ràng buộc không thể xóa"),

    // lỗi auth
    UNAUTHENTICATED(HttpStatus.UNAUTHORIZED, "Chưa xác thực hoặc tên đăng nhập, mật khẩu không chính xác"),
    FORBIDDEN(HttpStatus.FORBIDDEN, "Bạn không có quyền thực hiện chức năng này"),
    TOKEN_REQUIRED(HttpStatus.BAD_REQUEST, "Token không được để trống"),
    TOKEN_GENERATION_FAILED(HttpStatus.INTERNAL_SERVER_ERROR, "Không thể khởi tạo phiên đăng nhập"),

    // lỗi User
    USER_ALREADY_EXISTS(HttpStatus.CONFLICT, "Tên đăng nhập đã tồn tại trong hệ thống"),
    USER_NOT_FOUND(HttpStatus.NOT_FOUND, "Không tìm thấy người dùng"),
    USERNAME_REQUIRED(HttpStatus.BAD_REQUEST, "Tên đăng nhập không được để trống"),
    USERNAME_INVALID(HttpStatus.BAD_REQUEST, "Tên đăng nhập phải từ 3 đến 50 ký tự"),
    PASSWORD_REQUIRED(HttpStatus.BAD_REQUEST, "Mật khẩu không được để trống"),
    PASSWORD_INVALID(HttpStatus.BAD_REQUEST, "Mật khẩu phải có ít nhất 6 ký tự"),
    CURRENT_PASSWORD_INCORRECT(HttpStatus.BAD_REQUEST, "Mật khẩu hiện tại không chính xác"),
    FULLNAME_REQUIRED(HttpStatus.BAD_REQUEST, "Họ và tên không được để trống"),
    FULLNAME_INVALID(HttpStatus.BAD_REQUEST, "Họ và tên tối đa 255 ký tự"),
    ROLE_REQUIRED(HttpStatus.BAD_REQUEST, "Vai trò (Role) không được để trống"),

    // lỗi Equipment
    EQUIPMENT_CODE_ALREADY_EXISTS(HttpStatus.CONFLICT, "Mã định danh thiết bị đã tồn tại"),
    EQUIPMENT_NOT_FOUND(HttpStatus.NOT_FOUND, "Không tìm thấy thiết bị"),
    EQUIPMENT_CODE_REQUIRED(HttpStatus.BAD_REQUEST, "Mã thiết bị là bắt buộc"),
    EQUIPMENT_CODE_INVALID(HttpStatus.BAD_REQUEST, "Mã thiết bị phải từ 2 đến 100 ký tự"),
    EQUIPMENT_NAME_REQUIRED(HttpStatus.BAD_REQUEST, "Tên thiết bị là bắt buộc"),
    EQUIPMENT_NAME_INVALID(HttpStatus.BAD_REQUEST, "Tên thiết bị phải từ 3 đến 255 ký tự"),
    LOCATION_REQUIRED(HttpStatus.BAD_REQUEST, "Vị trí đặt thiết bị là bắt buộc"),
    LOCATION_INVALID(HttpStatus.BAD_REQUEST, "Vị trí đặt thiết bị tối đa 255 ký tự"),
    DESCRIPTION_INVALID(HttpStatus.BAD_REQUEST, "Mô tả thiết bị tối đa 1000 ký tự"),
    STATUS_INVALID(HttpStatus.BAD_REQUEST, "Trạng thái thiết bị không hợp lệ"),
    EQUIPMENT_UNAVAILABLE(HttpStatus.CONFLICT, "Thiết bị hiện đang ngừng nhận đặt lịch"),

    // lỗi booking
    BOOKING_NOT_FOUND(HttpStatus.NOT_FOUND, "Không tìm thấy lượt đặt lịch"),
    BOOKING_TIME_CONFLICT(HttpStatus.CONFLICT, "Khung giờ này của thiết bị đã có người đặt trước"),
    BOOKING_PAST_START_TIME(HttpStatus.BAD_REQUEST, "Thời gian bắt đầu phải nằm trong tương lai"),
    BOOKING_DURATION_INVALID(HttpStatus.BAD_REQUEST, "Thời lượng mỗi lượt đặt phải lớn hơn 0 và tối đa 4 giờ"),
    BOOKING_ADVANCE_LIMIT_EXCEEDED(HttpStatus.BAD_REQUEST,
            "Chỉ được đặt trước tối đa 14 ngày tính từ thời điểm hiện tại"),
    BOOKING_PER_DAY_INVALID(HttpStatus.BAD_REQUEST, "Số lượt đặt trong ngày tối đa 1 lượt"),
    BOOKING_PER_WEEK_INVALID(HttpStatus.BAD_REQUEST, "Số lượt đặt trong tuần tối đa 4 lượt"),
    BOOKING_PER_MONTH_INVALID(HttpStatus.BAD_REQUEST, "Số lượt đặt trong tháng tối đa 10 lượt"),
    BOOKING_ALREADY_CANCELLED(HttpStatus.CONFLICT, "Lượt đặt lịch này đã bị hủy trước đó"),
    BOOKING_ALREADY_STARTED(HttpStatus.CONFLICT, "Không thể hủy lượt đặt đã bắt đầu hoặc đã kết thúc"),
    CANCEL_REASON_REQUIRED(HttpStatus.BAD_REQUEST, "Quản lý hủy lịch bắt buộc phải nhập lý do hủy"),
    EQUIPMENT_ID_REQUIRED(HttpStatus.BAD_REQUEST, "Mã định danh thiết bị cần đặt không được để trống"),
    START_TIME_REQUIRED(HttpStatus.BAD_REQUEST, "Thời gian bắt đầu không được để trống"),
    END_TIME_REQUIRED(HttpStatus.BAD_REQUEST, "Thời gian kết thúc không được để trống"),
    PURPOSE_REQUIRED(HttpStatus.BAD_REQUEST, "Mục đích sử dụng thiết bị không được để trống"),
    PURPOSE_INVALID(HttpStatus.BAD_REQUEST, "Mục đích sử dụng tối đa 200 ký tự"),
    CANCEL_REASON_INVALID(HttpStatus.BAD_REQUEST, "Lý do hủy lịch tối đa 500 ký tự");

    private final HttpStatus status;
    private final String message;

    public int getCode() {
        return status.value();
    }
}