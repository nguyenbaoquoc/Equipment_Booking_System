package com.lab.equipmentbooking.dto.request.booking;

import com.lab.equipmentbooking.constant.ValidationConstants;

import jakarta.validation.constraints.Size;
import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.experimental.FieldDefaults;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class BookingCancelRequest {

    @Size(max = ValidationConstants.CANCEL_REASON_MAX, message = "CANCEL_REASON_INVALID")
    String reason;
}
