package com.lab.equipmentbooking.repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.lab.equipmentbooking.constant.BookingStatus;
import com.lab.equipmentbooking.entity.Booking;

import jakarta.persistence.LockModeType;

@Repository
public interface BookingRepository extends JpaRepository<Booking, Long> {

        @Query("""
                        SELECT COUNT(b) > 0
                        FROM Booking b
                        WHERE b.equipment.id = :equipmentId
                          AND b.status = :status
                          AND b.startTime < :endTime
                          AND :startTime < b.endTime
                        """)
        boolean existsOverlappingBooking(
                        @Param("equipmentId") Long equipmentId,
                        @Param("status") BookingStatus status,
                        @Param("startTime") LocalDateTime startTime,
                        @Param("endTime") LocalDateTime endTime);

        @Query("""
                        SELECT b
                        FROM Booking b
                        JOIN FETCH b.user
                        WHERE b.equipment.id = :equipmentId
                          AND b.status = :status
                          AND b.startTime < :to
                          AND :from < b.endTime
                        ORDER BY b.startTime ASC
                        """)
        List<Booking> findBusySlotsByEquipmentAndRange(
                        @Param("equipmentId") Long equipmentId,
                        @Param("status") BookingStatus status,
                        @Param("from") LocalDateTime from,
                        @Param("to") LocalDateTime to);

        @Query("""
                        SELECT b
                        FROM Booking b
                        JOIN FETCH b.equipment
                        JOIN FETCH b.user
                        WHERE b.user.id = :userId
                        ORDER BY b.startTime DESC
                        """)
        List<Booking> findAllByUserIdWithDetails(@Param("userId") Long userId);

        @Query("""
                        SELECT b
                        FROM Booking b
                        JOIN FETCH b.equipment
                        JOIN FETCH b.user
                        WHERE (:equipmentId IS NULL OR b.equipment.id = :equipmentId)
                          AND (:userId IS NULL OR b.user.id = :userId)
                          AND (:status IS NULL OR b.status = :status)
                          AND (:from IS NULL OR b.endTime > :from)
                          AND (:to IS NULL OR b.startTime < :to)
                        ORDER BY b.startTime DESC
                        """)
        List<Booking> findAllWithFilters(
                        @Param("equipmentId") Long equipmentId,
                        @Param("userId") Long userId,
                        @Param("status") BookingStatus status,
                        @Param("from") LocalDateTime from,
                        @Param("to") LocalDateTime to);

        @Query("""
                        SELECT b
                        FROM Booking b
                        JOIN FETCH b.equipment
                        JOIN FETCH b.user
                        WHERE b.id = :id
                        """)
        Optional<Booking> findByIdWithDetails(@Param("id") Long id);

        @Lock(LockModeType.PESSIMISTIC_WRITE)
        @Query("""
                        SELECT b
                        FROM Booking b
                        WHERE b.id = :id
                        """)
        Optional<Booking> findByIdForUpdate(@Param("id") Long id);

        @Query("""
                        SELECT COUNT(b)
                        FROM Booking b
                        WHERE b.equipment.id = :equipmentId
                          AND b.status = :status
                          AND b.startTime > :now
                        """)
        long countFutureBookingsByEquipment(
                        @Param("equipmentId") Long equipmentId,
                        @Param("status") BookingStatus status,
                        @Param("now") LocalDateTime now);
}
