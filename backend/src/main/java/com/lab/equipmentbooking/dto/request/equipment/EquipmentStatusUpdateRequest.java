package com.lab.equipmentbooking.dto.request.equipment;

import com.lab.equipmentbooking.constant.EquipmentStatus;

import jakarta.validation.constraints.NotNull;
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
public class EquipmentStatusUpdateRequest {

    @NotNull(message = "STATUS_INVALID")
    EquipmentStatus status;
}
