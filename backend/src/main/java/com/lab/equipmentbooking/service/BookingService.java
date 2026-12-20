package com.lab.equipmentbooking.service;

import java.time.DayOfWeek;
import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.TemporalAdjusters;
import java.util.Objects;
import java.util.stream.Collectors;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

import com.lab.equipmentbooking.config.BookingRuleProperties;
import com.lab.equipmentbooking.constant.BookingStatus;
import com.lab.equipmentbooking.constant.EquipmentStatus;
import com.lab.equipmentbooking.constant.Role;
import com.lab.equipmentbooking.constant.SecurityConstants;
import com.lab.equipmentbooking.dto.request.booking.BookingCancelRequest;
import com.lab.equipmentbooking.dto.request.booking.BookingCreationRequest;
import com.lab.equipmentbooking.dto.response.BookingCancellationResponse;
import com.lab.equipmentbooking.dto.response.BookingResponse;
import com.lab.equipmentbooking.dto.response.BusySlotResponse;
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

import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

import java.util.List;
import java.util.Collections;
import java.util.Map;
import java.util.function.Function;

@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class BookingService {

    BookingCancelRepository bookingCancelRepository;
    BookingRuleProperties bookingRuleProperties;
    BookingMapper bookingMapper;
    BookingRepository bookingRepository;
    EquipmentRepository equipmentRepository;
    UserRepository userRepository;

    @Transactional(isolation = Isolation.READ_COMMITTED)
    @PreAuthorize(SecurityConstants.HAS_ANY_ROLE_MEMBER_OR_MANAGER)
    public BookingResponse createBooking(BookingCreationRequest request) {
        User user = getCurrentAuthenticatedUser();

        validateTime(request.getStartTime(), request.getEndTime(), LocalDateTime.now());

        String cleanPurpose = request.getPurpose() == null ? "" : request.getPurpose().trim();
        if (cleanPurpose.isEmpty()) {
            throw new AppException(ErrorCode.PURPOSE_REQUIRED);
        }

        Equipment equipment = equipmentRepository.findByIdForUpdate(request.getEquipmentId())
                .orElseThrow(() -> new AppException(ErrorCode.EQUIPMENT_NOT_FOUND));

        if (equipment.getStatus() != EquipmentStatus.AVAILABLE) {
            throw new AppException(ErrorCode.EQUIPMENT_UNAVAILABLE);
        }

        validBooking(request, user.getId());

        boolean isOverlapped = bookingRepository.existsOverlappingBooking(
                equipment.getId(),
                BookingStatus.CONFIRMED,
                request.getStartTime(),
                request.getEndTime());
        if (isOverlapped) {
            throw new AppException(ErrorCode.BOOKING_TIME_CONFLICT);
        }

        Booking booking = Objects.requireNonNull(Booking.builder()
                .user(user)
                .equipment(equipment)
                .startTime(request.getStartTime())
                .endTime(request.getEndTime())
                .purpose(cleanPurpose)
                .status(BookingStatus.CONFIRMED)
                .createdAt(LocalDateTime.now())
                .build());

        return bookingMapper.toBookingResponse(bookingRepository.save(booking));
    }

    @Transactional
    @PreAuthorize(SecurityConstants.HAS_ANY_ROLE_MEMBER_OR_MANAGER)
    public BookingResponse cancelBooking(BookingCancelRequest request, Long bookingId) {
        User user = getCurrentAuthenticatedUser();
        Booking booking = bookingRepository.findByIdForUpdate(bookingId)
                .orElseThrow(() -> new AppException(ErrorCode.BOOKING_NOT_FOUND));

        boolean isOwn = booking.getUser().getId().equals(user.getId());
        boolean isManager = user.getRole().equals(Role.MANAGER);
        if (!isOwn && !isManager) {
            throw new AppException(ErrorCode.FORBIDDEN);
        }

        if (booking.getStatus() != BookingStatus.CONFIRMED) {
            throw new AppException(ErrorCode.BOOKING_ALREADY_CANCELLED);
        }

        if (!booking.getStartTime().isAfter(LocalDateTime.now())) {
            throw new AppException(ErrorCode.BOOKING_ALREADY_STARTED);
        }

        String cleanReason = (request != null && request.getReason() != null)
                ? request.getReason().trim()
                : "";

        if (!isOwn && isManager && cleanReason.isEmpty()) {
            throw new AppException(ErrorCode.CANCEL_REASON_REQUIRED);
        }

        booking.setStatus(BookingStatus.CANCELLED);
        bookingRepository.save(booking);

        String finalReason = cleanReason.isEmpty() ? "User cancelled" : cleanReason;

        BookingCancellation cancellation = BookingCancellation.builder()
                .booking(booking)
                .cancelledBy(user)
                .cancelledAt(LocalDateTime.now())
                .reason(finalReason)
                .build();
        bookingCancelRepository.save(cancellation);

        return bookingMapper.toBookingResponse(booking, cancellation);
    }

    @Transactional(readOnly = true)
    @PreAuthorize(SecurityConstants.HAS_ANY_ROLE_MEMBER_OR_MANAGER)
    public List<BusySlotResponse> getBusySlotsByEquipment(
            Long equipmentId,
            LocalDateTime from,
            LocalDateTime to) {
        Long nonNUllId = Objects.requireNonNull(equipmentId);
        if (!equipmentRepository.existsById(nonNUllId)) {
            throw new AppException(ErrorCode.EQUIPMENT_NOT_FOUND);
        }

        LocalDateTime effectiveFrom = (from != null)
                ? from
                : LocalDateTime.now().toLocalDate().atStartOfDay();
        LocalDateTime effectiveTo = (to != null)
                ? to
                : effectiveFrom.plusDays(bookingRuleProperties.getMaxAdvanceDays() + 1L);

        if (!effectiveTo.isAfter(effectiveFrom)) {
            throw new AppException(ErrorCode.BOOKING_DURATION_INVALID);
        }

        User user = getCurrentAuthenticatedUser();
        List<Booking> bookings = bookingRepository.findBusySlotsByEquipmentAndRange(
                nonNUllId,
                BookingStatus.CONFIRMED,
                effectiveFrom,
                effectiveTo);
        return bookings.stream()
                .map(booking -> toBusySlotResponse(booking, user.getId()))
                .toList();
    }

    @Transactional(readOnly = true)
    @PreAuthorize(SecurityConstants.HAS_ANY_ROLE_MEMBER_OR_MANAGER)
    public List<BookingResponse> getMyBookingHistory() {
        User user = getCurrentAuthenticatedUser();
        List<Booking> bookings = bookingRepository.findAllByUserIdWithDetails(user.getId());
        return attachCancellationsAndMap(bookings);
    }

    @Transactional(readOnly = true)
    @PreAuthorize(SecurityConstants.HAS_ANY_ROLE_MEMBER_OR_MANAGER)
    public BookingResponse getBookingDetailsById(Long bookingId) {
        User user = getCurrentAuthenticatedUser();
        Booking booking = bookingRepository.findByIdWithDetails(bookingId)
                .orElseThrow(() -> new AppException(ErrorCode.BOOKING_NOT_FOUND));

        boolean isOwn = booking.getUser().getId().equals(user.getId());
        boolean isManager = user.getRole().equals(Role.MANAGER);
        if (!isOwn && !isManager) {
            throw new AppException(ErrorCode.FORBIDDEN);
        }

        BookingCancellation cancellation = null;
        if (booking.getStatus() == BookingStatus.CANCELLED) {
            cancellation = bookingCancelRepository.findByBookingId(booking.getId()).orElse(null);
        }
        return bookingMapper.toBookingResponse(booking, cancellation);
    }

    @Transactional(readOnly = true)
    @PreAuthorize(SecurityConstants.HAS_ROLE_MANAGER)
    public List<BookingResponse> getAllBookings(
            Long equipmentId,
            Long userId,
            BookingStatus status,
            LocalDateTime from,
            LocalDateTime to) {

        List<Booking> bookings = bookingRepository.findAllWithFilters(equipmentId, userId, status, from, to);
        return attachCancellationsAndMap(bookings);
    }

    @Transactional(readOnly = true)
    @PreAuthorize(SecurityConstants.HAS_ROLE_MANAGER)
    public List<BookingCancellationResponse> getAllCancellations() {
        return bookingCancelRepository.findAllWithFullDetails()
                .stream()
                .map(bookingMapper::toCancellationResponse)
                .toList();
    }

    // CÁC HÀM BỔ TRỢ

    private List<BookingResponse> attachCancellationsAndMap(List<Booking> bookings) {
        if (bookings.isEmpty()) {
            return Collections.emptyList();
        }

        List<Long> cancelledBookingIds = bookings.stream()
                .filter(b -> b.getStatus() == BookingStatus.CANCELLED)
                .map(Booking::getId)
                .toList();

        Map<Long, BookingCancellation> cancellationByBookingId = cancelledBookingIds.isEmpty()
                ? Collections.emptyMap()
                : bookingCancelRepository.findAllByBookingIdIn(cancelledBookingIds)
                        .stream()
                        .collect(Collectors.toMap(
                                bc -> bc.getBooking().getId(),
                                Function.identity()));

        return bookings.stream()
                .map(booking -> bookingMapper.toBookingResponse(
                        booking,
                        cancellationByBookingId.get(booking.getId())))
                .toList();
    }

    private BusySlotResponse toBusySlotResponse(
            Booking booking,
            Long userId) {
        boolean isMine = booking.getUser().getId().equals(userId);
        return BusySlotResponse.builder()
                .bookingId(isMine ? booking.getId() : null)
                .startTime(booking.getStartTime())
                .endTime(booking.getEndTime())
                .mine(isMine)
                .build();
    }

    private User getCurrentAuthenticatedUser() {
        String userName = SecurityContextHolder.getContext().getAuthentication().getName();
        return userRepository.findByUsername(userName)
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_FOUND));
    }

    private void validateTime(LocalDateTime start, LocalDateTime end, LocalDateTime now) {
        if (!start.isAfter(now)) {
            throw new AppException(ErrorCode.BOOKING_PAST_START_TIME);
        }

        if (!end.isAfter(start)) {
            throw new AppException(ErrorCode.BOOKING_DURATION_INVALID);
        }

        Duration duration = Duration.between(start, end);
        Duration maxduration = Duration.ofHours(bookingRuleProperties.getMaxDurationHours());
        if (duration.compareTo(maxduration) > 0) {
            throw new AppException(ErrorCode.BOOKING_DURATION_INVALID);
        }

        LocalDateTime lastestAllowedStart = now.plusDays(bookingRuleProperties.getMaxAdvanceDays());
        if (start.isAfter(lastestAllowedStart)) {
            throw new AppException(ErrorCode.BOOKING_ADVANCE_LIMIT_EXCEEDED);
        }
    }

    private void validBooking(BookingCreationRequest request, long userId) {
        LocalDate targetDate = request.getStartTime().toLocalDate();

        LocalDateTime startOfDay = targetDate.atStartOfDay();
        LocalDateTime endOfDay = targetDate.plusDays(1).atStartOfDay();

        LocalDateTime startOfWeek = targetDate
                .with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY))
                .atStartOfDay();
        LocalDateTime endOfWeek = startOfWeek.plusWeeks(1);

        LocalDateTime startOfMonth = targetDate.withDayOfMonth(1).atStartOfDay();
        LocalDateTime endOfMonth = startOfMonth.plusMonths(1);

        long countInDay = bookingRepository.countBookingInRange(
                request.getEquipmentId(),
                userId,
                BookingStatus.CONFIRMED,
                startOfDay,
                endOfDay);

        long countInWeek = bookingRepository.countBookingInRange(
                request.getEquipmentId(),
                userId,
                BookingStatus.CONFIRMED,
                startOfWeek,
                endOfWeek);

        long countInMonth = bookingRepository.countBookingInRange(
                request.getEquipmentId(),
                userId,
                BookingStatus.CONFIRMED,
                startOfMonth,
                endOfMonth);

        if (countInDay >= bookingRuleProperties.getMaxBookingPerDay())
            throw new AppException(ErrorCode.BOOKING_PER_DAY_INVALID);

        if (countInWeek >= bookingRuleProperties.getMaxBookingPerWeek())
            throw new AppException(ErrorCode.BOOKING_PER_WEEK_INVALID);

        if (countInMonth >= bookingRuleProperties.getMaxBookingPerMonth())
            throw new AppException(ErrorCode.BOOKING_PER_MONTH_INVALID);
    }
}
