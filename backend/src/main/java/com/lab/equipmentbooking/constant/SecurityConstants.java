package com.lab.equipmentbooking.constant;

// Quản lý tập trung chuỗi quyền hạn và biểu thức SpEL dùng cho @PreAuthorize / @PostAuthorize
public final class SecurityConstants {

    // ngăn không cho class khác được khởi tạo qua public
    private SecurityConstants() {
    }

    public static final String AUTHORITY_PREFIX = "ROLE_";
    public static final String ROLE_MANAGER_AUTHORITY = "ROLE_MANAGER";
    public static final String JWT_SCOPE_CLAIM = "scope";
    public static final String JWT_ALGORITHM = "HS512";
    public static final int BCRYPT_STRENGTH = 10;

    // Biểu thức phân quyền gắn lên các hàm ở tầng Service (tránh gõ sai chính tả
    // chuỗi lặp đi lặp lại)
    public static final String HAS_ROLE_MANAGER = "hasRole('MANAGER')";
    public static final String HAS_ANY_ROLE_MEMBER_OR_MANAGER = "hasAnyRole('MEMBER', 'MANAGER')";
    public static final String OWNER_OR_MANAGER_POST_AUTH = "returnObject.username == authentication.name or hasRole('MANAGER')";
}