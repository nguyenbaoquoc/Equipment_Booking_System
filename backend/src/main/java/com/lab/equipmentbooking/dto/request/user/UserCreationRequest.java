package com.lab.equipmentbooking.dto.request.user;

import com.lab.equipmentbooking.constant.Role;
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
public class UserCreationRequest {

    @NotBlank(message = "USERNAME_REQUIRED")
    @Size(min = ValidationConstants.USERNAME_MIN, max = ValidationConstants.USERNAME_MAX, message = "USERNAME_INVALID")
    String username;

    @NotBlank(message = "PASSWORD_REQUIRED")
    @Size(min = ValidationConstants.PASSWORD_MIN, message = "PASSWORD_INVALID")
    String password;

    @NotBlank(message = "FULLNAME_REQUIRED")
    @Size(max = ValidationConstants.FULLNAME_MAX, message = "FULLNAME_INVALID")
    String fullName;

    @NotNull(message = "ROLE_REQUIRED")
    Role role;
}
