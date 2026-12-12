package com.lab.equipmentbooking.dto.response;

import java.time.LocalDateTime;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.lab.equipmentbooking.constant.BookingStatus;

import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.experimental.FieldDefaults;

@JsonInclude(JsonInclude.Include.NON_NULL)
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class BookingResponse {

    Long id;
    Long equipmentId;
    String equipmentCode;
    String equipmentName;
    String equipmentLocation;
    Long userId;
    String username;
    String userFullName;
    LocalDateTime startTime;
    LocalDateTime endTime;
    String purpose;
    BookingStatus status;
    LocalDateTime createdAt;
    BookingCancellationResponse cancellation;
}
