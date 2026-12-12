package com.lab.equipmentbooking.mapper;

import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

import com.lab.equipmentbooking.dto.response.BookingCancellationResponse;
import com.lab.equipmentbooking.dto.response.BookingResponse;
import com.lab.equipmentbooking.entity.Booking;
import com.lab.equipmentbooking.entity.BookingCancellation;

@Mapper(componentModel = "spring")
public interface BookingMapper {

    @Mapping(source = "equipment.id", target = "equipmentId")
    @Mapping(source = "equipment.equipmentCode", target = "equipmentCode")
    @Mapping(source = "equipment.name", target = "equipmentName")
    @Mapping(source = "equipment.location", target = "equipmentLocation")
    @Mapping(source = "user.id", target = "userId")
    @Mapping(source = "user.username", target = "username")
    @Mapping(source = "user.fullName", target = "userFullName")
    @Mapping(target = "cancellation", ignore = true)
    BookingResponse toBookingResponse(Booking booking);

    @Mapping(source = "booking.id", target = "bookingId")
    @Mapping(source = "cancelledBy.id", target = "cancelledByUserId")
    @Mapping(source = "cancelledBy.username", target = "cancelledByUsername")
    @Mapping(source = "cancelledBy.fullName", target = "cancelledByFullName")
    BookingCancellationResponse toCancellationResponse(BookingCancellation cancellation);

    default BookingResponse toBookingResponse(Booking booking, BookingCancellation cancellation) {
        BookingResponse response = toBookingResponse(booking);
        if (response != null && cancellation != null) {
            response.setCancellation(toCancellationResponse(cancellation));
        }
        return response;
    }
}
