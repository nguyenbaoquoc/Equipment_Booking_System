package com.lab.equipmentbooking.dto.request.equipment;

import com.lab.equipmentbooking.constant.EquipmentStatus;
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
public class EquipmentCreationRequest {

    @NotBlank(message = "EQUIPMENT_CODE_REQUIRED")
    @Size(min = ValidationConstants.EQUIPMENT_CODE_MIN, max = ValidationConstants.EQUIPMENT_CODE_MAX, message = "EQUIPMENT_CODE_INVALID")
    String equipmentCode;

    @NotBlank(message = "EQUIPMENT_NAME_REQUIRED")
    @Size(min = ValidationConstants.EQUIPMENT_NAME_MIN, max = ValidationConstants.EQUIPMENT_NAME_MAX, message = "EQUIPMENT_NAME_INVALID")
    String name;

    @NotBlank(message = "LOCATION_REQUIRED")
    @Size(max = ValidationConstants.LOCATION_MAX, message = "LOCATION_INVALID")
    String location;

    @Size(max = ValidationConstants.DESCRIPTION_MAX, message = "DESCRIPTION_INVALID")
    String description;

    @Builder.Default
    @NotNull(message = "STATUS_INVALID")
    EquipmentStatus status = EquipmentStatus.AVAILABLE;
}
