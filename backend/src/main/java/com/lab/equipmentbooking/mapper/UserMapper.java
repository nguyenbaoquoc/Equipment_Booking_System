package com.lab.equipmentbooking.mapper;

import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

import com.lab.equipmentbooking.dto.request.user.UserCreationRequest;
import com.lab.equipmentbooking.dto.response.UserResponse;
import com.lab.equipmentbooking.entity.User;

@Mapper(componentModel = "spring")
public interface UserMapper {

    // Dùng khi MANAGER tạo tài khoản mới
    @Mapping(target = "id", ignore = true)
    @Mapping(target = "password", ignore = true)
    User toUser(UserCreationRequest request);

    UserResponse toUserResponse(User user);
}
