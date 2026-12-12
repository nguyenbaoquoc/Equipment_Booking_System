package com.lab.equipmentbooking.dto.request.booking;

import java.time.LocalDateTime;

import com.lab.equipmentbooking.constant.ValidationConstants;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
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
public class BookingCreationRequest {

    @NotNull(message = "EQUIPMENT_ID_REQUIRED")
    Long equipmentId;

    @NotNull(message = "START_TIME_REQUIRED")
    LocalDateTime startTime;

    @NotNull(message = "END_TIME_REQUIRED")
    LocalDateTime endTime;

    @NotBlank(message = "PURPOSE_REQUIRED")
    @Size(max = ValidationConstants.PURPOSE_MAX, message = "PURPOSE_INVALID")
    String purpose;
}
