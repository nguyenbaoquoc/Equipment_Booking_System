package com.lab.equipmentbooking.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doAnswer;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.lab.equipmentbooking.constant.BookingStatus;
import com.lab.equipmentbooking.constant.EquipmentStatus;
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

@ExtendWith(MockitoExtension.class)
@SuppressWarnings("null")
class EquipmentServiceTest {

    @Mock
    private EquipmentMapper equipmentMapper;

    @Mock
    private EquipmentRepository equipmentRepository;

    @Mock
    private BookingRepository bookingRepository;

    private EquipmentService equipmentService;

    @BeforeEach
    void setUp() {
        equipmentService = new EquipmentService(equipmentMapper, equipmentRepository, bookingRepository);
    }

    @Test
    @DisplayName("Tạo thiết bị hợp lệ -> Lưu thành công và trả về EquipmentResponse")
    void createEquipment_ValidRequest_Success() {
        EquipmentCreationRequest request = EquipmentCreationRequest.builder()
                .equipmentCode("GPU-01")
                .name("NVIDIA RTX 4090 Server")
                .location("Phòng Lab B1-202")
                .description("Máy trạm huấn luyện AI")
                .status(EquipmentStatus.AVAILABLE)
                .build();

        Equipment entity = Equipment.builder()
                .id(1L)
                .equipmentCode("GPU-01")
                .name("NVIDIA RTX 4090 Server")
                .location("Phòng Lab B1-202")
                .description("Máy trạm huấn luyện AI")
                .status(EquipmentStatus.AVAILABLE)
                .build();

        EquipmentResponse expectedResponse = EquipmentResponse.builder()
                .id(1L)
                .equipmentCode("GPU-01")
                .name("NVIDIA RTX 4090 Server")
                .location("Phòng Lab B1-202")
                .description("Máy trạm huấn luyện AI")
                .status(EquipmentStatus.AVAILABLE)
                .build();

        when(equipmentRepository.existsByEquipmentCode("GPU-01")).thenReturn(false);
        when(equipmentMapper.toEquipment(request)).thenReturn(entity);
        when(equipmentRepository.save(entity)).thenReturn(entity);
        when(equipmentMapper.toEquipmentResponse(entity)).thenReturn(expectedResponse);

        EquipmentResponse actual = equipmentService.createEquipment(request);

        assertNotNull(actual);
        assertEquals("GPU-01", actual.getEquipmentCode());
        assertEquals(EquipmentStatus.AVAILABLE, actual.getStatus());
        verify(equipmentRepository, times(1)).save(entity);
    }

    @Test
    @DisplayName("AT-12: Tạo thiết bị trùng mã định danh -> Chặn lỗi 409 EQUIPMENT_CODE_ALREADY_EXISTS")
    void createEquipment_DuplicateCode_ThrowsConflict() {
        EquipmentCreationRequest request = EquipmentCreationRequest.builder()
                .equipmentCode("GPU-01")
                .name("Máy trùng mã")
                .location("Phòng Lab B1-202")
                .build();

        when(equipmentRepository.existsByEquipmentCode("GPU-01")).thenReturn(true);

        AppException ex = assertThrows(AppException.class, () -> equipmentService.createEquipment(request));

        assertEquals(ErrorCode.EQUIPMENT_CODE_ALREADY_EXISTS, ex.getErrorCode());
        verify(equipmentRepository, never()).save(any());
    }

    @Test
    @DisplayName("Lấy danh sách toàn bộ thiết bị -> Trả về đầy đủ các thiết bị đã ánh xạ")
    void getAllEquipments_ReturnsMappedList() {
        Equipment eq1 = Equipment.builder().id(1L).equipmentCode("GPU-01").status(EquipmentStatus.AVAILABLE).build();
        Equipment eq2 = Equipment.builder().id(2L).equipmentCode("CAM-02").status(EquipmentStatus.UNAVAILABLE).build();

        when(equipmentRepository.findAll()).thenReturn(List.of(eq1, eq2));
        when(equipmentMapper.toEquipmentResponse(eq1))
                .thenReturn(EquipmentResponse.builder().id(1L).equipmentCode("GPU-01").build());
        when(equipmentMapper.toEquipmentResponse(eq2))
                .thenReturn(EquipmentResponse.builder().id(2L).equipmentCode("CAM-02").build());

        List<EquipmentResponse> result = equipmentService.getAllEquipments();

        assertEquals(2, result.size());
        assertEquals("GPU-01", result.get(0).getEquipmentCode());
        assertEquals("CAM-02", result.get(1).getEquipmentCode());
    }

    @Test
    @DisplayName("Lấy danh sách thiết bị đang mở nhận đặt -> Chỉ truy vấn trạng thái AVAILABLE")
    void getAvailableEquipments_ReturnsOnlyAvailableEquipments() {
        Equipment eq1 = Equipment.builder().id(1L).equipmentCode("GPU-01").status(EquipmentStatus.AVAILABLE).build();

        when(equipmentRepository.findAllByStatus(EquipmentStatus.AVAILABLE)).thenReturn(List.of(eq1));
        when(equipmentMapper.toEquipmentResponse(eq1)).thenReturn(
                EquipmentResponse.builder().id(1L).equipmentCode("GPU-01").status(EquipmentStatus.AVAILABLE).build());

        List<EquipmentResponse> result = equipmentService.getAvailableEquipments();

        assertEquals(1, result.size());
        assertEquals(EquipmentStatus.AVAILABLE, result.get(0).getStatus());
        verify(equipmentRepository, times(1)).findAllByStatus(EquipmentStatus.AVAILABLE);
    }

    @Test
    @DisplayName("Xem chi tiết thiết bị tồn tại -> Trả về EquipmentResponse")
    void getEquipmentById_ExistingId_ReturnsResponse() {
        Equipment equipment = Equipment.builder().id(1L).equipmentCode("GPU-01").name("RTX 4090").build();
        EquipmentResponse response = EquipmentResponse.builder().id(1L).equipmentCode("GPU-01").name("RTX 4090").build();

        when(equipmentRepository.findById(1L)).thenReturn(Optional.of(equipment));
        when(equipmentMapper.toEquipmentResponse(equipment)).thenReturn(response);

        EquipmentResponse result = equipmentService.getEquipmentById(1L);

        assertEquals(1L, result.getId());
        assertEquals("GPU-01", result.getEquipmentCode());
    }

    @Test
    @DisplayName("Xem chi tiết thiết bị không tồn tại -> Ném lỗi 404 EQUIPMENT_NOT_FOUND")
    void getEquipmentById_NotFound_ThrowsException() {
        when(equipmentRepository.findById(99L)).thenReturn(Optional.empty());

        AppException ex = assertThrows(AppException.class, () -> equipmentService.getEquipmentById(99L));

        assertEquals(ErrorCode.EQUIPMENT_NOT_FOUND, ex.getErrorCode());
    }

    @Test
    @DisplayName("Cập nhật thông tin thiết bị hợp lệ -> Gọi Mapper cập nhật và lưu xuống DB")
    void updateEquipment_ExistingId_UpdatesAndSaves() {
        Equipment equipment = Equipment.builder()
                .id(1L)
                .equipmentCode("GPU-01")
                .name("Tên cũ")
                .location("Vị trí cũ")
                .status(EquipmentStatus.AVAILABLE)
                .build();

        EquipmentUpdateRequest request = EquipmentUpdateRequest.builder()
                .name("Tên mới")
                .location("Phòng B1-301")
                .build();

        when(equipmentRepository.findById(1L)).thenReturn(Optional.of(equipment));
        doAnswer(invocation -> {
            equipment.setName(request.getName());
            equipment.setLocation(request.getLocation());
            return null;
        }).when(equipmentMapper).updateEquipment(equipment, request);
        when(equipmentRepository.save(equipment)).thenReturn(equipment);
        when(equipmentMapper.toEquipmentResponse(equipment)).thenReturn(
                EquipmentResponse.builder().id(1L).name("Tên mới").location("Phòng B1-301").build());

        EquipmentResponse result = equipmentService.updateEquipment(1L, request);

        assertEquals("Tên mới", result.getName());
        assertEquals("Phòng B1-301", result.getLocation());
        verify(equipmentRepository, times(1)).save(equipment);
    }

    @Test
    @DisplayName("Cập nhật thiết bị không tồn tại -> Ném lỗi 404 EQUIPMENT_NOT_FOUND")
    void updateEquipment_NotFound_ThrowsException() {
        EquipmentUpdateRequest request = EquipmentUpdateRequest.builder().name("Tên mới").build();
        when(equipmentRepository.findById(99L)).thenReturn(Optional.empty());

        AppException ex = assertThrows(AppException.class, () -> equipmentService.updateEquipment(99L, request));

        assertEquals(ErrorCode.EQUIPMENT_NOT_FOUND, ex.getErrorCode());
        verify(equipmentRepository, never()).save(any());
    }

    @Test
    @DisplayName("Chuyển trạng thái thiết bị sang UNAVAILABLE -> Đổi status và lưu thành công")
    void updateEquipmentStatus_ExistingId_UpdatesStatusAndSaves() {
        Equipment equipment = Equipment.builder()
                .id(1L)
                .equipmentCode("GPU-01")
                .status(EquipmentStatus.AVAILABLE)
                .build();

        EquipmentStatusUpdateRequest request = EquipmentStatusUpdateRequest.builder()
                .status(EquipmentStatus.UNAVAILABLE)
                .build();

        when(equipmentRepository.findById(1L)).thenReturn(Optional.of(equipment));
        when(equipmentRepository.save(equipment)).thenReturn(equipment);
        when(equipmentMapper.toEquipmentResponse(equipment)).thenReturn(
                EquipmentResponse.builder().id(1L).status(EquipmentStatus.UNAVAILABLE).build());

        EquipmentResponse result = equipmentService.updateEquipmentStatus(1L, request);

        assertEquals(EquipmentStatus.UNAVAILABLE, equipment.getStatus());
        assertEquals(EquipmentStatus.UNAVAILABLE, result.getStatus());
        verify(equipmentRepository, times(1)).save(equipment);
    }

    @Test
    @DisplayName("Chuyển trạng thái thiết bị không tồn tại -> Ném lỗi 404 EQUIPMENT_NOT_FOUND")
    void updateEquipmentStatus_NotFound_ThrowsException() {
        EquipmentStatusUpdateRequest request = new EquipmentStatusUpdateRequest(EquipmentStatus.UNAVAILABLE);
        when(equipmentRepository.findById(99L)).thenReturn(Optional.empty());

        AppException ex = assertThrows(AppException.class, () -> equipmentService.updateEquipmentStatus(99L, request));

        assertEquals(ErrorCode.EQUIPMENT_NOT_FOUND, ex.getErrorCode());
        verify(equipmentRepository, never()).save(any());
    }

    @Test
    @DisplayName("Xóa thiết bị tồn tại -> Gọi deleteById thành công")
    void deleteEquipmentById_ExistingId_DeletesSuccessfully() {
        when(equipmentRepository.existsById(1L)).thenReturn(true);

        equipmentService.deleteEquipmentById(1L);

        verify(equipmentRepository, times(1)).deleteById(1L);
    }

    @Test
    @DisplayName("Xóa thiết bị không tồn tại -> Ném lỗi 404 EQUIPMENT_NOT_FOUND và không gọi deleteById")
    void deleteEquipmentById_NotFound_ThrowsException() {
        when(equipmentRepository.existsById(99L)).thenReturn(false);

        AppException ex = assertThrows(AppException.class, () -> equipmentService.deleteEquipmentById(99L));

        assertEquals(ErrorCode.EQUIPMENT_NOT_FOUND, ex.getErrorCode());
        verify(equipmentRepository, never()).deleteById(any());
    }

    @Test
    @DisplayName("Đếm số lượt đặt tương lai đang CONFIRMED của thiết bị -> Trả về đúng số lượng")
    void countFutureConfirmedBookings_ReturnsCount() {
        when(bookingRepository.countFutureBookingsByEquipment(
                eq(1L),
                eq(BookingStatus.CONFIRMED),
                any(LocalDateTime.class)))
                .thenReturn(3L);

        long count = equipmentService.countFutureConfirmedBookings(1L);

        assertEquals(3L, count);
    }
}
