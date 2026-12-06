package com.lab.equipmentbooking.mapper;

import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

import com.lab.equipmentbooking.dto.request.auth.RegisterRequest;
import com.lab.equipmentbooking.dto.request.user.UserCreationRequest;
import com.lab.equipmentbooking.dto.response.UserResponse;
import com.lab.equipmentbooking.entity.User;

@Mapper(componentModel = "spring")
public interface UserMapper {

    // Dùng khi khách tự đăng ký tài khoản (role sẽ được gán cố định là MEMBER trong Service)
    @Mapping(target = "id", ignore = true)
    @Mapping(target = "password", ignore = true)
    @Mapping(target = "role", ignore = true)
    User toUserFromRegister(RegisterRequest request);

    // Dùng khi MANAGER tạo tài khoản mới
    @Mapping(target = "id", ignore = true)
    @Mapping(target = "password", ignore = true)
    User toUser(UserCreationRequest request);

    UserResponse toUserResponse(User user);
}
