package com.lab.equipmentbooking.constant;

// Dùng chung giới hạn độ dài cho cả Request DTO (@Size) lẫn Entity (@Column) để không bao giờ lệch CSDL
public final class ValidationConstants {

    private ValidationConstants() {
    }

    public static final int USERNAME_MIN = 3;
    public static final int USERNAME_MAX = 50;
    public static final int PASSWORD_MIN = 6;
    public static final int FULLNAME_MAX = 255;

    public static final int EQUIPMENT_CODE_MIN = 2;
    public static final int EQUIPMENT_CODE_MAX = 100;
    public static final int EQUIPMENT_NAME_MIN = 3;
    public static final int EQUIPMENT_NAME_MAX = 255;
    public static final int LOCATION_MAX = 255;
    public static final int DESCRIPTION_MAX = 1000;
    public static final int PURPOSE_MAX = 200;
    public static final int CANCEL_REASON_MAX = 500;
}