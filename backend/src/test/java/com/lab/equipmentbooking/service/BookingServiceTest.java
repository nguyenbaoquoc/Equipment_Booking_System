package com.lab.equipmentbooking.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;

import com.lab.equipmentbooking.config.BookingRuleProperties;
import com.lab.equipmentbooking.constant.BookingStatus;
import com.lab.equipmentbooking.constant.EquipmentStatus;
import com.lab.equipmentbooking.constant.Role;
import com.lab.equipmentbooking.dto.request.booking.BookingCancelRequest;
import com.lab.equipmentbooking.dto.request.booking.BookingCreationRequest;
import com.lab.equipmentbooking.dto.response.BookingResponse;
import com.lab.equipmentbooking.entity.Booking;
import com.lab.equipmentbooking.entity.BookingCancellation;
import com.lab.equipmentbooking.entity.Equipment;
import com.lab.equipmentbooking.entity.User;
import com.lab.equipmentbooking.exception.AppException;
import com.lab.equipmentbooking.exception.ErrorCode;
import com.lab.equipmentbooking.mapper.BookingMapper;
import com.lab.equipmentbooking.repository.BookingCancelRepository;
import com.lab.equipmentbooking.repository.BookingRepository;
import com.lab.equipmentbooking.repository.EquipmentRepository;
import com.lab.equipmentbooking.repository.UserRepository;

@ExtendWith(MockitoExtension.class)
@SuppressWarnings("null")
class BookingServiceTest {

    @Mock
    private BookingRepository bookingRepository;

    @Mock
    private BookingCancelRepository bookingCancelRepository;

    @Mock
    private EquipmentRepository equipmentRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private BookingMapper bookingMapper;

    private BookingService bookingService;

    @BeforeEach
    void setUp() {
        BookingRuleProperties bookingRuleProperties = new BookingRuleProperties();
        bookingService = new BookingService(
                bookingCancelRepository,
                bookingRuleProperties,
                bookingMapper,
                bookingRepository,
                equipmentRepository,
                userRepository);
    }

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
    }

    private void mockAuthenticatedUser(User user) {
        UsernamePasswordAuthenticationToken auth = new UsernamePasswordAuthenticationToken(
                user.getUsername(),
                null,
                List.of(new SimpleGrantedAuthority("ROLE_" + user.getRole().name())));
        SecurityContextHolder.getContext().setAuthentication(auth);
        when(userRepository.findByUsername(user.getUsername())).thenReturn(Optional.of(user));
    }

    @Test
    @DisplayName("AT-02: Đặt lịch hợp lệ -> Khóa thiết bị, lưu Booking CONFIRMED và cắt khoảng trắng thừa ở purpose")
    void createBooking_ValidRequest_Success() {
        User member = User.builder().id(10L).username("member01").fullName("Nguyễn Văn A").role(Role.MEMBER).build();
        mockAuthenticatedUser(member);

        Equipment gpuServer = Equipment.builder()
                .id(1L)
                .equipmentCode("GPU-01")
                .name("NVIDIA RTX 4090")
                .status(EquipmentStatus.AVAILABLE)
                .build();

        LocalDateTime start = LocalDateTime.now().plusDays(1).withHour(9).withMinute(0).withSecond(0).withNano(0);
        LocalDateTime end = start.plusHours(2);

        BookingCreationRequest request = BookingCreationRequest.builder()
                .equipmentId(1L)
                .startTime(start)
                .endTime(end)
                .purpose("   Huấn luyện mô hình AI   ")
                .build();

        when(equipmentRepository.findByIdForUpdate(1L)).thenReturn(Optional.of(gpuServer));
        when(bookingRepository.existsOverlappingBooking(1L, BookingStatus.CONFIRMED, start, end)).thenReturn(false);
        when(bookingRepository.save(any(Booking.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(bookingMapper.toBookingResponse(any(Booking.class)))
                .thenReturn(BookingResponse.builder().id(100L).status(BookingStatus.CONFIRMED).build());

        BookingResponse response = bookingService.createBooking(request);

        assertNotNull(response);
        assertEquals(BookingStatus.CONFIRMED, response.getStatus());

        ArgumentCaptor<Booking> bookingCaptor = ArgumentCaptor.forClass(Booking.class);
        verify(bookingRepository, times(1)).save(bookingCaptor.capture());

        Booking savedBooking = bookingCaptor.getValue();
        assertEquals(member, savedBooking.getUser());
        assertEquals(gpuServer, savedBooking.getEquipment());
        assertEquals(BookingStatus.CONFIRMED, savedBooking.getStatus());
        assertEquals("Huấn luyện mô hình AI", savedBooking.getPurpose());
    }

    @Test
    @DisplayName("AT-06: Đặt lịch với startTime ở quá khứ -> Chặn lỗi 400 BOOKING_PAST_START_TIME")
    void createBooking_PastStartTime_ThrowsException() {
        User member = User.builder().id(10L).username("member01").role(Role.MEMBER).build();
        mockAuthenticatedUser(member);

        LocalDateTime pastStart = LocalDateTime.now().minusMinutes(30);
        LocalDateTime end = LocalDateTime.now().plusHours(1);

        BookingCreationRequest request = BookingCreationRequest.builder()
                .equipmentId(1L)
                .startTime(pastStart)
                .endTime(end)
                .purpose("Test quá khứ")
                .build();

        AppException ex = assertThrows(AppException.class, () -> bookingService.createBooking(request));

        assertEquals(ErrorCode.BOOKING_PAST_START_TIME, ex.getErrorCode());
        verify(equipmentRepository, never()).findByIdForUpdate(any());
        verify(bookingRepository, never()).save(any());
    }

    @Test
    @DisplayName("AT-06: Đặt lịch với endTime nhỏ hơn hoặc bằng startTime -> Chặn lỗi 400 BOOKING_DURATION_INVALID")
    void createBooking_EndTimeNotAfterStartTime_ThrowsException() {
        User member = User.builder().id(10L).username("member01").role(Role.MEMBER).build();
        mockAuthenticatedUser(member);

        LocalDateTime start = LocalDateTime.now().plusDays(1).withHour(10).withMinute(0);

        BookingCreationRequest request = BookingCreationRequest.builder()
                .equipmentId(1L)
                .startTime(start)
                .endTime(start)
                .purpose("Giờ kết thúc trùng giờ bắt đầu")
                .build();

        AppException ex = assertThrows(AppException.class, () -> bookingService.createBooking(request));

        assertEquals(ErrorCode.BOOKING_DURATION_INVALID, ex.getErrorCode());
        verify(equipmentRepository, never()).findByIdForUpdate(any());
    }

    @Test
    @DisplayName("AT-06: Đặt lịch vượt quá 4 giờ (4 giờ 15 phút) -> Chặn lỗi 400 BOOKING_DURATION_INVALID")
    void createBooking_DurationExceedsMax_ThrowsException() {
        User member = User.builder().id(10L).username("member01").role(Role.MEMBER).build();
        mockAuthenticatedUser(member);

        LocalDateTime start = LocalDateTime.now().plusDays(1).withHour(8).withMinute(0);
        LocalDateTime end = start.plusHours(4).plusMinutes(15);

        BookingCreationRequest request = BookingCreationRequest.builder()
                .equipmentId(1L)
                .startTime(start)
                .endTime(end)
                .purpose("Test vượt quá 4 giờ")
                .build();

        AppException ex = assertThrows(AppException.class, () -> bookingService.createBooking(request));

        assertEquals(ErrorCode.BOOKING_DURATION_INVALID, ex.getErrorCode());
        verify(equipmentRepository, never()).findByIdForUpdate(any());
        verify(bookingRepository, never()).save(any());
    }

    @Test
    @DisplayName("AT-06: Đặt lịch trước quá 14 ngày -> Chặn lỗi 400 BOOKING_ADVANCE_LIMIT_EXCEEDED")
    void createBooking_AdvanceDaysExceeded_ThrowsException() {
        User member = User.builder().id(10L).username("member01").role(Role.MEMBER).build();
        mockAuthenticatedUser(member);

        LocalDateTime start = LocalDateTime.now().plusDays(15);
        LocalDateTime end = start.plusHours(2);

        BookingCreationRequest request = BookingCreationRequest.builder()
                .equipmentId(1L)
                .startTime(start)
                .endTime(end)
                .purpose("Test quá 14 ngày")
                .build();

        AppException ex = assertThrows(AppException.class, () -> bookingService.createBooking(request));

        assertEquals(ErrorCode.BOOKING_ADVANCE_LIMIT_EXCEEDED, ex.getErrorCode());
        verify(equipmentRepository, never()).findByIdForUpdate(any());
        verify(bookingRepository, never()).save(any());
    }

    @Test
    @DisplayName("Đặt lịch cho thiết bị không tồn tại -> Ném lỗi 404 EQUIPMENT_NOT_FOUND")
    void createBooking_EquipmentNotFound_ThrowsException() {
        User member = User.builder().id(10L).username("member01").role(Role.MEMBER).build();
        mockAuthenticatedUser(member);

        LocalDateTime start = LocalDateTime.now().plusDays(1).withHour(9).withMinute(0);
        LocalDateTime end = start.plusHours(2);

        BookingCreationRequest request = BookingCreationRequest.builder()
                .equipmentId(999L)
                .startTime(start)
                .endTime(end)
                .purpose("Thiết bị không có thật")
                .build();

        when(equipmentRepository.findByIdForUpdate(999L)).thenReturn(Optional.empty());

        AppException ex = assertThrows(AppException.class, () -> bookingService.createBooking(request));

        assertEquals(ErrorCode.EQUIPMENT_NOT_FOUND, ex.getErrorCode());
        verify(bookingRepository, never()).save(any());
    }

    @Test
    @DisplayName("BR-05: Thiết bị đang ngừng nhận đặt (UNAVAILABLE) -> Chặn lỗi 409 EQUIPMENT_UNAVAILABLE")
    void createBooking_EquipmentUnavailable_ThrowsException() {
        User member = User.builder().id(10L).username("member01").role(Role.MEMBER).build();
        mockAuthenticatedUser(member);

        Equipment unavailableEquipment = Equipment.builder()
                .id(1L)
                .equipmentCode("GPU-01")
                .status(EquipmentStatus.UNAVAILABLE)
                .build();

        LocalDateTime start = LocalDateTime.now().plusDays(1).withHour(9).withMinute(0);
        LocalDateTime end = start.plusHours(2);

        BookingCreationRequest request = BookingCreationRequest.builder()
                .equipmentId(1L)
                .startTime(start)
                .endTime(end)
                .purpose("Đặt máy đang bảo trì")
                .build();

        when(equipmentRepository.findByIdForUpdate(1L)).thenReturn(Optional.of(unavailableEquipment));

        AppException ex = assertThrows(AppException.class, () -> bookingService.createBooking(request));

        assertEquals(ErrorCode.EQUIPMENT_UNAVAILABLE, ex.getErrorCode());
        verify(bookingRepository, never()).save(any());
    }

    @Test
    @DisplayName("AT-03: Khung giờ bị trùng với lịch CONFIRMED hiện có -> Chặn lỗi 409 BOOKING_TIME_CONFLICT")
    void createBooking_OverlappingTime_ThrowsException() {
        User member = User.builder().id(10L).username("member01").role(Role.MEMBER).build();
        mockAuthenticatedUser(member);

        Equipment availableEquipment = Equipment.builder()
                .id(1L)
                .equipmentCode("GPU-01")
                .status(EquipmentStatus.AVAILABLE)
                .build();

        LocalDateTime start = LocalDateTime.now().plusDays(1).withHour(9).withMinute(0);
        LocalDateTime end = start.plusHours(2);

        BookingCreationRequest request = BookingCreationRequest.builder()
                .equipmentId(1L)
                .startTime(start)
                .endTime(end)
                .purpose("Đặt trùng giờ")
                .build();

        when(equipmentRepository.findByIdForUpdate(1L)).thenReturn(Optional.of(availableEquipment));
        when(bookingRepository.existsOverlappingBooking(1L, BookingStatus.CONFIRMED, start, end)).thenReturn(true);

        AppException ex = assertThrows(AppException.class, () -> bookingService.createBooking(request));

        assertEquals(ErrorCode.BOOKING_TIME_CONFLICT, ex.getErrorCode());
        verify(bookingRepository, never()).save(any());
    }

    @Test
    @DisplayName("Đặt lịch với purpose toàn khoảng trắng -> Chặn lỗi 400 PURPOSE_REQUIRED")
    void createBooking_BlankPurposeAfterTrim_ThrowsException() {
        User member = User.builder().id(10L).username("member01").role(Role.MEMBER).build();
        mockAuthenticatedUser(member);

        LocalDateTime start = LocalDateTime.now().plusDays(1).withHour(9).withMinute(0);
        LocalDateTime end = start.plusHours(2);

        BookingCreationRequest request = BookingCreationRequest.builder()
                .equipmentId(1L)
                .startTime(start)
                .endTime(end)
                .purpose("     ")
                .build();

        AppException ex = assertThrows(AppException.class, () -> bookingService.createBooking(request));

        assertEquals(ErrorCode.PURPOSE_REQUIRED, ex.getErrorCode());
        verify(equipmentRepository, never()).findByIdForUpdate(any());
        verify(bookingRepository, never()).save(any());
    }

    @Test
    @DisplayName("AT-07: Chính chủ MEMBER tự hủy lịch tương lai không cần nhập lý do -> Thành công")
    void cancelBooking_OwnerMemberWithoutReason_Success() {
        User member = User.builder().id(10L).username("member01").role(Role.MEMBER).build();
        mockAuthenticatedUser(member);

        Booking booking = Booking.builder()
                .id(50L)
                .user(member)
                .startTime(LocalDateTime.now().plusHours(2))
                .endTime(LocalDateTime.now().plusHours(4))
                .status(BookingStatus.CONFIRMED)
                .build();

        when(bookingRepository.findByIdForUpdate(50L)).thenReturn(Optional.of(booking));
        when(bookingRepository.save(any(Booking.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(bookingCancelRepository.save(any(BookingCancellation.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));
        when(bookingMapper.toBookingResponse(any(Booking.class), any(BookingCancellation.class)))
                .thenReturn(BookingResponse.builder().id(50L).status(BookingStatus.CANCELLED).build());

        BookingResponse response = bookingService.cancelBooking(null, 50L);

        assertEquals(BookingStatus.CANCELLED, response.getStatus());
        assertEquals(BookingStatus.CANCELLED, booking.getStatus());

        ArgumentCaptor<BookingCancellation> cancelCaptor = ArgumentCaptor.forClass(BookingCancellation.class);
        verify(bookingCancelRepository, times(1)).save(cancelCaptor.capture());
        assertEquals(member, cancelCaptor.getValue().getCancelledBy());
        assertEquals("User cancelled", cancelCaptor.getValue().getReason());
    }

    @Test
    @DisplayName("AT-11: MANAGER hủy lịch của MEMBER kèm lý do -> Thành công và ghi nhận người hủy")
    void cancelBooking_ManagerWithReason_Success() {
        User manager = User.builder().id(1L).username("admin").role(Role.MANAGER).build();
        User memberOwner = User.builder().id(10L).username("member01").role(Role.MEMBER).build();
        mockAuthenticatedUser(manager);

        Booking booking = Booking.builder()
                .id(50L)
                .user(memberOwner)
                .startTime(LocalDateTime.now().plusHours(3))
                .endTime(LocalDateTime.now().plusHours(5))
                .status(BookingStatus.CONFIRMED)
                .build();

        BookingCancelRequest cancelRequest = BookingCancelRequest.builder()
                .reason("   Bảo trì nguồn máy trạm   ")
                .build();

        when(bookingRepository.findByIdForUpdate(50L)).thenReturn(Optional.of(booking));
        when(bookingRepository.save(any(Booking.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(bookingCancelRepository.save(any(BookingCancellation.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));
        when(bookingMapper.toBookingResponse(any(Booking.class), any(BookingCancellation.class)))
                .thenReturn(BookingResponse.builder().id(50L).status(BookingStatus.CANCELLED).build());

        BookingResponse response = bookingService.cancelBooking(cancelRequest, 50L);

        assertEquals(BookingStatus.CANCELLED, response.getStatus());

        ArgumentCaptor<BookingCancellation> cancelCaptor = ArgumentCaptor.forClass(BookingCancellation.class);
        verify(bookingCancelRepository, times(1)).save(cancelCaptor.capture());
        assertEquals(manager, cancelCaptor.getValue().getCancelledBy());
        assertEquals("Bảo trì nguồn máy trạm", cancelCaptor.getValue().getReason());
    }

    @Test
    @DisplayName("AT-11: MANAGER hủy lịch nhưng bỏ trống lý do -> Chặn lỗi 400 CANCEL_REASON_REQUIRED")
    void cancelBooking_ManagerMissingReason_ThrowsException() {
        User manager = User.builder().id(1L).username("admin").role(Role.MANAGER).build();
        User memberOwner = User.builder().id(10L).username("member01").role(Role.MEMBER).build();
        mockAuthenticatedUser(manager);

        Booking booking = Booking.builder()
                .id(50L)
                .user(memberOwner)
                .startTime(LocalDateTime.now().plusHours(3))
                .endTime(LocalDateTime.now().plusHours(5))
                .status(BookingStatus.CONFIRMED)
                .build();

        BookingCancelRequest blankReasonRequest = BookingCancelRequest.builder()
                .reason("     ")
                .build();

        when(bookingRepository.findByIdForUpdate(50L)).thenReturn(Optional.of(booking));

        AppException ex = assertThrows(
                AppException.class,
                () -> bookingService.cancelBooking(blankReasonRequest, 50L));

        assertEquals(ErrorCode.CANCEL_REASON_REQUIRED, ex.getErrorCode());
        assertEquals(BookingStatus.CONFIRMED, booking.getStatus());
        verify(bookingCancelRepository, never()).save(any());
    }

    @Test
    @DisplayName("Hủy lượt đặt không tồn tại -> Ném lỗi 404 BOOKING_NOT_FOUND")
    void cancelBooking_NotFound_ThrowsException() {
        User member = User.builder().id(10L).username("member01").role(Role.MEMBER).build();
        mockAuthenticatedUser(member);

        when(bookingRepository.findByIdForUpdate(999L)).thenReturn(Optional.empty());

        AppException ex = assertThrows(AppException.class, () -> bookingService.cancelBooking(null, 999L));

        assertEquals(ErrorCode.BOOKING_NOT_FOUND, ex.getErrorCode());
        verify(bookingCancelRepository, never()).save(any());
    }

    @Test
    @DisplayName("AT-08: MEMBER cố tình hủy lịch của người khác -> Chặn lỗi 403 FORBIDDEN")
    void cancelBooking_OtherMemberNotOwner_ThrowsForbidden() {
        User memberA = User.builder().id(10L).username("memberA").role(Role.MEMBER).build();
        User memberB = User.builder().id(20L).username("memberB").role(Role.MEMBER).build();
        mockAuthenticatedUser(memberB);

        Booking bookingOfA = Booking.builder()
                .id(50L)
                .user(memberA)
                .startTime(LocalDateTime.now().plusHours(2))
                .endTime(LocalDateTime.now().plusHours(4))
                .status(BookingStatus.CONFIRMED)
                .build();

        BookingCancelRequest cancelRequest = new BookingCancelRequest("Hủy hộ");
        when(bookingRepository.findByIdForUpdate(50L)).thenReturn(Optional.of(bookingOfA));

        AppException ex = assertThrows(
                AppException.class,
                () -> bookingService.cancelBooking(cancelRequest, 50L));

        assertEquals(ErrorCode.FORBIDDEN, ex.getErrorCode());
        verify(bookingCancelRepository, never()).save(any());
    }

    @Test
    @DisplayName("AT-09: Hủy lại lịch đã ở trạng thái CANCELLED -> Chặn lỗi 409 BOOKING_ALREADY_CANCELLED")
    void cancelBooking_AlreadyCancelled_ThrowsException() {
        User member = User.builder().id(10L).username("member01").role(Role.MEMBER).build();
        mockAuthenticatedUser(member);

        Booking cancelledBooking = Booking.builder()
                .id(50L)
                .user(member)
                .startTime(LocalDateTime.now().plusHours(2))
                .endTime(LocalDateTime.now().plusHours(4))
                .status(BookingStatus.CANCELLED)
                .build();

        when(bookingRepository.findByIdForUpdate(50L)).thenReturn(Optional.of(cancelledBooking));

        AppException ex = assertThrows(
                AppException.class,
                () -> bookingService.cancelBooking(null, 50L));

        assertEquals(ErrorCode.BOOKING_ALREADY_CANCELLED, ex.getErrorCode());
        verify(bookingCancelRepository, never()).save(any());
    }

    @Test
    @DisplayName("AT-09: Hủy lịch đã bắt đầu (startTime <= now) -> Chặn lỗi 409 BOOKING_ALREADY_STARTED")
    void cancelBooking_AlreadyStarted_ThrowsException() {
        User member = User.builder().id(10L).username("member01").role(Role.MEMBER).build();
        mockAuthenticatedUser(member);

        Booking startedBooking = Booking.builder()
                .id(50L)
                .user(member)
                .startTime(LocalDateTime.now().minusMinutes(10))
                .endTime(LocalDateTime.now().plusHours(1))
                .status(BookingStatus.CONFIRMED)
                .build();

        when(bookingRepository.findByIdForUpdate(50L)).thenReturn(Optional.of(startedBooking));

        AppException ex = assertThrows(
                AppException.class,
                () -> bookingService.cancelBooking(null, 50L));

        assertEquals(ErrorCode.BOOKING_ALREADY_STARTED, ex.getErrorCode());
        verify(bookingCancelRepository, never()).save(any());
    }
}
