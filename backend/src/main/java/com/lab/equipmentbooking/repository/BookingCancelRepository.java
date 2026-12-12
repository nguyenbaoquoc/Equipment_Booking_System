package com.lab.equipmentbooking.repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.lab.equipmentbooking.entity.BookingCancellation;

@Repository
public interface BookingCancelRepository extends JpaRepository<BookingCancellation, Long> {

    @Query("""
            SELECT bc
            FROM BookingCancellation bc
            JOIN FETCH bc.cancelledBy
            WHERE bc.booking.id = :bookingId
            """)
    Optional<BookingCancellation> findByBookingId(@Param("bookingId") Long bookingId);

    @Query("""
            SELECT bc
            FROM BookingCancellation bc
            JOIN FETCH bc.cancelledBy
            JOIN FETCH bc.booking
            WHERE bc.booking.id IN :bookingIds
            """)
    List<BookingCancellation> findAllByBookingIdIn(@Param("bookingIds") Collection<Long> bookingIds);

    @Query("""
            SELECT bc
            FROM BookingCancellation bc
            JOIN FETCH bc.cancelledBy
            JOIN FETCH bc.booking b
            JOIN FETCH b.equipment
            JOIN FETCH b.user
            ORDER BY bc.cancelledAt DESC
            """)
    List<BookingCancellation> findAllWithFullDetails();
}
