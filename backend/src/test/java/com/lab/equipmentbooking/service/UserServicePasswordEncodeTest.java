package com.lab.equipmentbooking.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import com.lab.equipmentbooking.config.JwtProperties;
import com.lab.equipmentbooking.constant.Role;
import com.lab.equipmentbooking.dto.request.auth.RegisterRequest;
import com.lab.equipmentbooking.dto.request.user.UserCreationRequest;
import com.lab.equipmentbooking.dto.response.UserResponse;
import com.lab.equipmentbooking.entity.User;
import com.lab.equipmentbooking.mapper.UserMapper;
import com.lab.equipmentbooking.repository.InvalidatedTokenRepository;
import com.lab.equipmentbooking.repository.UserRepository;

@ExtendWith(MockitoExtension.class)
@SuppressWarnings("null")
class UserServicePasswordEncodeTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private UserMapper userMapper;

    @Mock
    private InvalidatedTokenRepository invalidatedTokenRepository;

    private PasswordEncoder passwordEncoder;
    private AuthenticationService authenticationService;
    private UserService userService;

    @BeforeEach
    void setUp() {
        passwordEncoder = new BCryptPasswordEncoder(10);
        JwtProperties jwtProperties = new JwtProperties();
        authenticationService = new AuthenticationService(
                userRepository,
                userMapper,
                passwordEncoder,
                jwtProperties,
                invalidatedTokenRepository);
        userService = new UserService(userRepository, userMapper, passwordEncoder);
    }

    @Test
    @DisplayName("Người dùng tự đăng ký (/auth/register) -> Mật khẩu mã hóa BCrypt và luôn gán quyền MEMBER")
    void register_PasswordIsEncodedAndRoleForcedToMember() {
        String rawPassword = "MySecretPassword123";
        RegisterRequest request = RegisterRequest.builder()
                .username("sepbao")
                .password(rawPassword)
                .fullName("Nguyen Quoc Bao")
                .build();

        User userEntity = User.builder()
                .username("sepbao")
                .password(rawPassword)
                .fullName("Nguyen Quoc Bao")
                .build();

        when(userRepository.existsByUsername("sepbao")).thenReturn(false);
        when(userMapper.toUserFromRegister(request)).thenReturn(userEntity);
        when(userRepository.save(any(User.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(userMapper.toUserResponse(any(User.class)))
                .thenAnswer(invocation -> {
                    User saved = invocation.getArgument(0);
                    return new UserResponse(1L, saved.getUsername(), saved.getFullName(), saved.getRole());
                });

        authenticationService.register(request);

        assertNotEquals(rawPassword, userEntity.getPassword());
        assertTrue(passwordEncoder.matches(rawPassword, userEntity.getPassword()));
        assertEquals(Role.MEMBER, userEntity.getRole());
    }

    @Test
    @DisplayName("MANAGER tạo người dùng nội bộ (/users) -> Mật khẩu mã hóa BCrypt và giữ đúng quyền MANAGER")
    void createUser_ByManager_AllowsManagerRoleAndEncodesPassword() {
        String rawPassword = "ManagerPassword123";
        UserCreationRequest request = UserCreationRequest.builder()
                .username("newmanager")
                .password(rawPassword)
                .fullName("Lab Manager 2")
                .role(Role.MANAGER)
                .build();

        User userEntity = User.builder()
                .username("newmanager")
                .password(rawPassword)
                .fullName("Lab Manager 2")
                .role(Role.MANAGER)
                .build();

        when(userRepository.existsByUsername("newmanager")).thenReturn(false);
        when(userMapper.toUser(request)).thenReturn(userEntity);
        when(userRepository.save(any(User.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(userMapper.toUserResponse(any(User.class)))
                .thenReturn(new UserResponse(2L, "newmanager", "Lab Manager 2", Role.MANAGER));

        userService.createUser(request);

        assertEquals(Role.MANAGER, userEntity.getRole());
        assertNotEquals(rawPassword, userEntity.getPassword());
        assertTrue(passwordEncoder.matches(rawPassword, userEntity.getPassword()));
    }
}

