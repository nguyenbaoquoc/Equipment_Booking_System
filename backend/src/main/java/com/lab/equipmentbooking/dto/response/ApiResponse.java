package com.lab.equipmentbooking.dto.response;

import org.springframework.http.HttpStatus;

import com.fasterxml.jackson.annotation.JsonInclude;

import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.experimental.FieldDefaults;

@JsonInclude(JsonInclude.Include.NON_NULL)
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@FieldDefaults(level = AccessLevel.PRIVATE)
public class ApiResponse<T> {

    // Dùng trực tiếp mã chuẩn chung 200 (HttpStatus.OK.value()), KHÔNG dùng số tự
    // chế 1000 nữa
    @Builder.Default
    int code = HttpStatus.OK.value();

    String message;

    T result;

    // trả về 200
    public static <T> ApiResponse<T> success(T result) {
        return ApiResponse.<T>builder()
                .code(HttpStatus.OK.value())
                .result(result)
                .build();
    }

    // trả về 201
    public static <T> ApiResponse<T> created(T result) {
        return ApiResponse.<T>builder()
                .code(HttpStatus.CREATED.value())
                .result(result)
                .build();
    }

    // trả về 200
    public static ApiResponse<Void> messageOnly(String message) {
        return ApiResponse.<Void>builder()
                .code(HttpStatus.OK.value())
                .message(message)
                .build();
    }
}