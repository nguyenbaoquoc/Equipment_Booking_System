package com.lab.equipmentbooking.constant;

public class ApiEndpoints {

        private ApiEndpoints() {

        }

        public static final String AUTH_BASE = "/auth";
        public static final String AUTH_REGISTER = AUTH_BASE + "/register";
        public static final String AUTH_LOGIN = AUTH_BASE + "/login";
        public static final String AUTH_VERIFY_TOKEN = AUTH_BASE + "/verify-token";
        public static final String AUTH_LOGOUT = AUTH_BASE + "/logout";
        public static final String AUTH_REFRESH = AUTH_BASE + "/refresh-token";

        public static final String USERS_BASE = "/users";

        public static final String EQUIPMENTS_BASE = "/equipments";

        public static final String BOOKINGS_BASE = "/bookings";

        // Danh sách các API POST mở công khai không cần JWT Token
        public static final String[] PUBLIC_POST_ENDPOINTS = {
                        AUTH_REGISTER,
                        AUTH_LOGIN,
                        AUTH_VERIFY_TOKEN,
                        AUTH_LOGOUT,
                        AUTH_REFRESH
        };

        // Danh sách đường dẫn tài liệu OpenAPI / Swagger UI mở công khai cho phương
        // thức GET
        public static final String[] SWAGGER_ENDPOINTS = {
                        "/v3/api-docs/**",
                        "/swagger-ui/**",
                        "/swagger-ui.html"
        };
}
