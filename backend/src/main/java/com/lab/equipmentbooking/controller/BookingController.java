package com.lab.equipmentbooking.controller;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.lab.equipmentbooking.constant.ApiEndpoints;
import com.lab.equipmentbooking.constant.BookingStatus;
import com.lab.equipmentbooking.dto.request.booking.BookingCancelRequest;
import com.lab.equipmentbooking.dto.request.booking.BookingCreationRequest;
import com.lab.equipmentbooking.dto.response.ApiResponse;
import com.lab.equipmentbooking.dto.response.BookingCancellationResponse;
import com.lab.equipmentbooking.dto.response.BookingResponse;
import com.lab.equipmentbooking.service.BookingService;

import jakarta.validation.Valid;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

@RestController
@RequestMapping(ApiEndpoints.BOOKINGS_BASE)
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class BookingController {

    BookingService bookingService;

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<BookingResponse> createBooking(@RequestBody @Valid BookingCreationRequest request) {
        return ApiResponse.created(bookingService.createBooking(request));
    }

    @PatchMapping("/{bookingId}/cancel")
    public ApiResponse<BookingResponse> cancelBooking(
            @PathVariable Long bookingId,
            @RequestBody(required = false) @Valid BookingCancelRequest request) {
        BookingResponse result = bookingService.cancelBooking(request, bookingId);
        return ApiResponse.<BookingResponse>builder()
                .code(HttpStatus.OK.value())
                .message("Đã hủy lượt đặt lịch thành công")
                .result(result)
                .build();
    }

    @GetMapping("/my-bookings")
    public ApiResponse<List<BookingResponse>> getMyBookings() {
        return ApiResponse.success(bookingService.getMyBookingHistory());
    }

    @GetMapping
    public ApiResponse<List<BookingResponse>> getAllBookings(
            @RequestParam(required = false) Long equipmentId,
            @RequestParam(required = false) Long userId,
            @RequestParam(required = false) BookingStatus status,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime to) {
        return ApiResponse.success(bookingService.getAllBookings(equipmentId, userId, status, from, to));
    }

    @GetMapping("/cancellations")
    public ApiResponse<List<BookingCancellationResponse>> getAllCancellations() {
        return ApiResponse.success(bookingService.getAllCancellations());
    }

    @GetMapping("/{bookingId}")
    public ApiResponse<BookingResponse> getBookingById(@PathVariable Long bookingId) {
        return ApiResponse.success(bookingService.getBookingDetailsById(bookingId));
    }

}
