package com.lab.equipmentbooking.dto.request.user;

import com.lab.equipmentbooking.constant.ValidationConstants;

import jakarta.validation.constraints.NotBlank;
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
public class UserProfileUpdateRequest {

    @NotBlank(message = "FULLNAME_REQUIRED")
    @Size(max = ValidationConstants.FULLNAME_MAX, message = "FULLNAME_INVALID")
    String fullName;
}
