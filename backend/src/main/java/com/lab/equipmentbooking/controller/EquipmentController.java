package com.lab.equipmentbooking.controller;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.lab.equipmentbooking.constant.ApiEndpoints;
import com.lab.equipmentbooking.constant.EquipmentStatus;
import com.lab.equipmentbooking.dto.request.equipment.EquipmentCreationRequest;
import com.lab.equipmentbooking.dto.request.equipment.EquipmentStatusUpdateRequest;
import com.lab.equipmentbooking.dto.request.equipment.EquipmentUpdateRequest;
import com.lab.equipmentbooking.dto.response.ApiResponse;
import com.lab.equipmentbooking.dto.response.BusySlotResponse;
import com.lab.equipmentbooking.dto.response.EquipmentResponse;
import com.lab.equipmentbooking.service.BookingService;
import com.lab.equipmentbooking.service.EquipmentService;

import jakarta.validation.Valid;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

@RestController
@RequestMapping(ApiEndpoints.EQUIPMENTS_BASE)
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class EquipmentController {

    EquipmentService equipmentService;
    BookingService bookingService;

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<EquipmentResponse> createEquipment(@RequestBody @Valid EquipmentCreationRequest request) {
        return ApiResponse.<EquipmentResponse>builder()
                .result(equipmentService.createEquipment(request))
                .build();
    }

    @GetMapping("/available")
    public ApiResponse<List<EquipmentResponse>> getAvailableEquipments() {
        return ApiResponse.<List<EquipmentResponse>>builder()
                .result(equipmentService.getAvailableEquipments())
                .build();
    }

    @GetMapping("/{equipmentId}")
    public ApiResponse<EquipmentResponse> getEquipmentById(@PathVariable Long equipmentId) {
        return ApiResponse.<EquipmentResponse>builder()
                .result(equipmentService.getEquipmentById(equipmentId))
                .build();
    }

    @PutMapping("/{equipmentId}")
    public ApiResponse<EquipmentResponse> updateEquipment(
            @PathVariable Long equipmentId,
            @RequestBody @Valid EquipmentUpdateRequest request) {
        return ApiResponse.<EquipmentResponse>builder()
                .result(equipmentService.updateEquipment(equipmentId, request))
                .build();
    }

    @PatchMapping("/{equipmentId}/status")
    public ApiResponse<EquipmentResponse> updateEquipmentStatus(
            @PathVariable Long equipmentId,
            @RequestBody @Valid EquipmentStatusUpdateRequest request) {
        EquipmentResponse updated = equipmentService.updateEquipmentStatus(equipmentId, request);

        String message = "Đã cập nhật trạng thái thiết bị thành công";
        if (request.getStatus() == EquipmentStatus.UNAVAILABLE) {
            long futureBookings = equipmentService.countFutureConfirmedBookings(equipmentId);
            if (futureBookings > 0) {
                message = "Đã ngừng nhận đặt mới cho thiết bị. Cảnh báo: Hiện có "
                        + futureBookings
                        + " lượt đặt đã xác nhận trong tương lai chưa bị hủy, Quản lý vui lòng rà soát!";
            }
        }

        return ApiResponse.<EquipmentResponse>builder()
                .code(HttpStatus.OK.value())
                .message(message)
                .result(updated)
                .build();
    }

    @DeleteMapping("/{equipmentId}")
    public ApiResponse<Void> deleteEquipmentById(@PathVariable Long equipmentId) {
        equipmentService.deleteEquipmentById(equipmentId);
        return ApiResponse.<Void>builder()
                .message("Đã xóa thiết bị thành công")
                .build();
    }

    @GetMapping("/{equipmentId}/busy-slots")
    public ApiResponse<List<BusySlotResponse>> getBusySlotsByEquipment(
            @PathVariable Long equipmentId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime to) {
        return ApiResponse.<List<BusySlotResponse>>builder()
                .code(HttpStatus.OK.value())
                .message("Lấy danh sách khung giờ bận thành công")
                .result(bookingService.getBusySlotsByEquipment(equipmentId, from, to))
                .build();
    }

    @GetMapping
    public ApiResponse<List<EquipmentResponse>> getAllEquipments(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) EquipmentStatus status) {
        return ApiResponse.<List<EquipmentResponse>>builder()
                .result(equipmentService.getAllEquipments(status, keyword))
                .build();
    }

}
