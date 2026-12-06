package com.lab.equipmentbooking.service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Objects;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.lab.equipmentbooking.constant.BookingStatus;
import com.lab.equipmentbooking.constant.EquipmentStatus;
import com.lab.equipmentbooking.constant.SecurityConstants;
import com.lab.equipmentbooking.dto.request.equipment.EquipmentCreationRequest;
import com.lab.equipmentbooking.dto.request.equipment.EquipmentStatusUpdateRequest;
import com.lab.equipmentbooking.dto.request.equipment.EquipmentUpdateRequest;
import com.lab.equipmentbooking.dto.response.EquipmentResponse;
import com.lab.equipmentbooking.entity.Equipment;
import com.lab.equipmentbooking.exception.AppException;
import com.lab.equipmentbooking.exception.ErrorCode;
import com.lab.equipmentbooking.mapper.EquipmentMapper;
import com.lab.equipmentbooking.repository.BookingRepository;
import com.lab.equipmentbooking.repository.EquipmentRepository;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class EquipmentService {

    EquipmentMapper equipmentMapper;
    EquipmentRepository equipmentRepository;
    BookingRepository bookingRepository;

    // Quản lý thêm mới thiết bị vào phòng Lab
    @Transactional
    @PreAuthorize(SecurityConstants.HAS_ROLE_MANAGER)
    public EquipmentResponse createEquipment(EquipmentCreationRequest request) {
        if (equipmentRepository.existsByEquipmentCode(request.getEquipmentCode())) {
            throw new AppException(ErrorCode.EQUIPMENT_CODE_ALREADY_EXISTS);
        }

        Equipment equipment = Objects.requireNonNull(equipmentMapper.toEquipment(request));
        return equipmentMapper.toEquipmentResponse(equipmentRepository.save(equipment));
    }

    // Lấy toàn bộ danh mục thiết bị
    @PreAuthorize(SecurityConstants.HAS_ANY_ROLE_MEMBER_OR_MANAGER)
    public List<EquipmentResponse> getAllEquipments() {
        return equipmentRepository.findAll()
                .stream()
                .map(equipmentMapper::toEquipmentResponse)
                .toList();
    }

    // Lấy riêng danh sách các thiết bị đang sẵn sàng mở nhận đặt (AVAILABLE)
    @PreAuthorize(SecurityConstants.HAS_ANY_ROLE_MEMBER_OR_MANAGER)
    public List<EquipmentResponse> getAvailableEquipments() {
        return equipmentRepository.findAllByStatus(EquipmentStatus.AVAILABLE)
                .stream()
                .map(equipmentMapper::toEquipmentResponse)
                .toList();
    }

    // Xem chi tiết một thiết bị theo ID
    @PreAuthorize(SecurityConstants.HAS_ANY_ROLE_MEMBER_OR_MANAGER)
    public EquipmentResponse getEquipmentById(Long id) {
        return equipmentRepository.findById(Objects.requireNonNull(id))
                .map(equipmentMapper::toEquipmentResponse)
                .orElseThrow(() -> new AppException(ErrorCode.EQUIPMENT_NOT_FOUND));
    }

    // Cập nhật thông tin thiết bị (tên, vị trí, mô tả)
    @Transactional
    @PreAuthorize(SecurityConstants.HAS_ROLE_MANAGER)
    public EquipmentResponse updateEquipment(Long id, EquipmentUpdateRequest request) {
        Equipment equipment = equipmentRepository.findById(Objects.requireNonNull(id))
                .orElseThrow(() -> new AppException(ErrorCode.EQUIPMENT_NOT_FOUND));

        equipmentMapper.updateEquipment(equipment, request);
        return equipmentMapper.toEquipmentResponse(equipmentRepository.save(Objects.requireNonNull(equipment)));
    }

    // Chuyển trạng thái nhận đặt / ngừng nhận đặt thiết bị
    @Transactional
    @PreAuthorize(SecurityConstants.HAS_ROLE_MANAGER)
    public EquipmentResponse updateEquipmentStatus(Long id, EquipmentStatusUpdateRequest request) {
        Equipment equipment = equipmentRepository.findById(Objects.requireNonNull(id))
                .orElseThrow(() -> new AppException(ErrorCode.EQUIPMENT_NOT_FOUND));

        equipment.setStatus(request.getStatus());
        return equipmentMapper.toEquipmentResponse(equipmentRepository.save(equipment));
    }

    // Xóa thiết bị theo ID
    @Transactional
    @PreAuthorize(SecurityConstants.HAS_ROLE_MANAGER)
    public void deleteEquipmentById(Long id) {
        Long nonNullId = Objects.requireNonNull(id);
        if (!equipmentRepository.existsById(nonNullId)) {
            throw new AppException(ErrorCode.EQUIPMENT_NOT_FOUND);
        }
        equipmentRepository.deleteById(nonNullId);
    }

    // hàm đếm số lượt đặt tương lai đang CONFIRMED của thiết bị
    @Transactional(readOnly = true)
    @PreAuthorize(SecurityConstants.HAS_ROLE_MANAGER)
    public long countFutureConfirmedBookings(Long equipmentId) {
        return bookingRepository.countFutureBookingsByEquipment(
                Objects.requireNonNull(equipmentId),
                BookingStatus.CONFIRMED,
                LocalDateTime.now());
    }

    // Hàm tìm kiếm theo keyWord hoặc name
    @Transactional(readOnly = true)
    @PreAuthorize(SecurityConstants.HAS_ANY_ROLE_MEMBER_OR_MANAGER)
    public List<EquipmentResponse> getAllEquipments(EquipmentStatus status, String keyword) {
        if (keyword != null)
            keyword = keyword.trim();
        List<Equipment> equipments = equipmentRepository.searchEquipments(status, keyword);
        return equipments.stream().map(equipmentMapper::toEquipmentResponse).toList();
    }
}
