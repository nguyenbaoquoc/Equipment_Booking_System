package com.lab.equipmentbooking.exception;

import java.util.Objects;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.validation.FieldError;
import org.springframework.web.HttpRequestMethodNotSupportedException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

import com.lab.equipmentbooking.dto.response.ApiResponse;

import lombok.extern.slf4j.Slf4j;

@RestControllerAdvice
@Slf4j
public class GlobalExceptionHandler {

    // bắt lỗi từ AppException
    @ExceptionHandler(AppException.class)
    public ResponseEntity<ApiResponse<Void>> handleAppException(AppException exception) {
        return buildErrorResponse(exception.getErrorCode());
    }

    // bắt lỗi phân quyển trả lỗi 403
    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<ApiResponse<Void>> handleAccessDeniedException(AccessDeniedException exception) {
        return buildErrorResponse(ErrorCode.FORBIDDEN);
    }

    // bắt lỗi Validation
    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ApiResponse<Void>> handleValidation(MethodArgumentNotValidException exception) {
        FieldError fieldError = exception.getFieldError();
        String enumKey = (fieldError != null) ? fieldError.getDefaultMessage() : null;

        ErrorCode errorCode = ErrorCode.INVALID_MESSAGE_KEY;
        if (enumKey != null) {
            try {
                errorCode = ErrorCode.valueOf(enumKey);
            } catch (IllegalArgumentException e) {
                log.warn("Không tìm thấy hằng số ErrorCode tương ứng với validation key: {}", enumKey);
            }
        }
        return buildErrorResponse(errorCode);
    }

    // lỗi gửi sai giá trị enum
    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<ApiResponse<Void>> handleHttpMessageNotReadable(HttpMessageNotReadableException exception) {
        log.debug("Lỗi đọc JSON body từ Client: {}", exception.getMessage());
        return buildErrorResponse(ErrorCode.INVALID_REQUEST_BODY);
    }

    // lỗi truyền sai kiểu trên URL (ví dụ /equipments/abc khi ID là Long)
    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    public ResponseEntity<ApiResponse<Void>> handleTypeMismatch(MethodArgumentTypeMismatchException exception) {
        return buildErrorResponse(ErrorCode.INVALID_PARAMETER_TYPE);
    }

    // lỗi gọi sai phương thức HTTP (ví dụ gọi PATCH vào nơi chỉ có PUT)
    @ExceptionHandler(HttpRequestMethodNotSupportedException.class)
    public ResponseEntity<ApiResponse<Void>> handleMethodNotSupported(
            HttpRequestMethodNotSupportedException exception) {
        return buildErrorResponse(ErrorCode.METHOD_NOT_ALLOWED);
    }

    // lỗi trùng khóa duy nhất / vi phạm khóa ngoại CSDL
    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<ApiResponse<Void>> handleDataIntegrityViolation(DataIntegrityViolationException exception) {
        log.warn("Vi phạm ràng buộc toàn vẹn CSDL: {}", exception.getMostSpecificCause().getMessage());
        return buildErrorResponse(ErrorCode.DATA_INTEGRITY_VIOLATION);
    }

    // lỗi bất ngờ ghi log đầy đủ
    @ExceptionHandler(Exception.class)
    public ResponseEntity<ApiResponse<Void>> handleUnexpectedException(Exception exception) {
        log.error("Lỗi hệ thống chưa phân loại: ", exception);
        return buildErrorResponse(ErrorCode.UNCATEGORIZED_EXCEPTION);
    }

    private ResponseEntity<ApiResponse<Void>> buildErrorResponse(ErrorCode errorCode) {
        ApiResponse<Void> body = ApiResponse.<Void>builder()
                .code(errorCode.getCode())
                .message(errorCode.getMessage())
                .build();
        return ResponseEntity.status(Objects.requireNonNull(errorCode.getStatus())).body(body);
    }
}