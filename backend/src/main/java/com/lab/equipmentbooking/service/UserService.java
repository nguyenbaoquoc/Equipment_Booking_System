package com.lab.equipmentbooking.service;

import java.util.List;
import java.util.Objects;

import org.springframework.security.access.prepost.PostAuthorize;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.lab.equipmentbooking.constant.SecurityConstants;
import com.lab.equipmentbooking.dto.request.user.ChangePasswordRequest;
import com.lab.equipmentbooking.dto.request.user.RoleUpdateRequest;
import com.lab.equipmentbooking.dto.request.user.UserCreationRequest;
import com.lab.equipmentbooking.dto.request.user.UserProfileUpdateRequest;
import com.lab.equipmentbooking.dto.response.UserResponse;
import com.lab.equipmentbooking.entity.User;
import com.lab.equipmentbooking.exception.AppException;
import com.lab.equipmentbooking.exception.ErrorCode;
import com.lab.equipmentbooking.mapper.UserMapper;
import com.lab.equipmentbooking.repository.UserRepository;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class UserService {

    UserRepository userRepository;
    UserMapper userMapper;
    PasswordEncoder passwordEncoder;

    // Quản lý tạo mới tài khoản nội bộ
    @Transactional
    @PreAuthorize(SecurityConstants.HAS_ROLE_MANAGER)
    public UserResponse createUser(UserCreationRequest request) {
        if (userRepository.existsByUsername(request.getUsername())) {
            throw new AppException(ErrorCode.USER_ALREADY_EXISTS);
        }

        User user = userMapper.toUser(request);
        user.setPassword(passwordEncoder.encode(request.getPassword()));
        return userMapper.toUserResponse(userRepository.save(user));
    }

    // Xem hồ sơ của chính người đang đăng nhập
    @PreAuthorize(SecurityConstants.HAS_ANY_ROLE_MEMBER_OR_MANAGER)
    public UserResponse getMyProfile() {
        User currentUser = getCurrentAuthenticatedUser();
        return userMapper.toUserResponse(currentUser);
    }

    // Tự cập nhật thông tin cá nhân của chính mình
    @Transactional
    @PreAuthorize(SecurityConstants.HAS_ANY_ROLE_MEMBER_OR_MANAGER)
    public UserResponse updateMyProfile(UserProfileUpdateRequest request) {
        User currentUser = getCurrentAuthenticatedUser();
        currentUser.setFullName(request.getFullName().trim());
        return userMapper.toUserResponse(userRepository.save(Objects.requireNonNull(currentUser)));
    }

    // Tự đổi mật khẩu
    @Transactional
    @PreAuthorize(SecurityConstants.HAS_ANY_ROLE_MEMBER_OR_MANAGER)
    public void changeMyPassword(ChangePasswordRequest request) {
        User currentUser = getCurrentAuthenticatedUser();

        if (!passwordEncoder.matches(request.getCurrentPassword(), currentUser.getPassword())) {
            throw new AppException(ErrorCode.CURRENT_PASSWORD_INCORRECT);
        }

        currentUser.setPassword(passwordEncoder.encode(request.getNewPassword()));
        userRepository.save(currentUser);
    }

    // Quản lý xem danh sách toàn bộ người dùng
    @PreAuthorize(SecurityConstants.HAS_ROLE_MANAGER)
    public List<UserResponse> getAllUsers() {
        return userRepository.findAll()
                .stream()
                .map(userMapper::toUserResponse)
                .toList();
    }

    // Xem chi tiết người dùng theo ID
    @PostAuthorize(SecurityConstants.OWNER_OR_MANAGER_POST_AUTH)
    public UserResponse getUserById(Long userId) {
        return userRepository.findById(Objects.requireNonNull(userId))
                .map(userMapper::toUserResponse)
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_FOUND));
    }

    // Quản lý thay đổi vai trò
    @Transactional
    @PreAuthorize(SecurityConstants.HAS_ROLE_MANAGER)
    public UserResponse updateUserRole(Long userId, RoleUpdateRequest request) {
        User user = userRepository.findById(Objects.requireNonNull(userId))
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_FOUND));
        user.setRole(request.getRole());
        return userMapper.toUserResponse(userRepository.save(user));
    }

    // quản lý xóa người dùng theo ID
    @Transactional
    @PreAuthorize(SecurityConstants.HAS_ROLE_MANAGER)
    public void deleteUserById(Long userId) {
        Long nonNullId = Objects.requireNonNull(userId);
        if (!userRepository.existsById(nonNullId)) {
            throw new AppException(ErrorCode.USER_NOT_FOUND);
        }
        userRepository.deleteById(nonNullId);
    }

    // xóa hết
    @Transactional
    @PreAuthorize(SecurityConstants.HAS_ROLE_MANAGER)
    public void deleteUserAll() {
        userRepository.deleteAll();
    }

    private User getCurrentAuthenticatedUser() {
        String username = SecurityContextHolder.getContext().getAuthentication().getName();
        return userRepository.findByUsername(username)
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_FOUND));
    }
}
