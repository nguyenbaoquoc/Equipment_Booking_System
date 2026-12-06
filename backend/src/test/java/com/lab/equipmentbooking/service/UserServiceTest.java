package com.lab.equipmentbooking.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import com.lab.equipmentbooking.constant.Role;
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

@ExtendWith(MockitoExtension.class)
@SuppressWarnings("null")
class UserServiceTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private UserMapper userMapper;

    private PasswordEncoder passwordEncoder;

    private UserService userService;

    @BeforeEach
    void setUp() {
        passwordEncoder = new BCryptPasswordEncoder(10);
        userService = new UserService(userRepository, userMapper, passwordEncoder);
    }

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
    }

    private void mockAuthenticatedUsername(String username, Role role) {
        UsernamePasswordAuthenticationToken auth = new UsernamePasswordAuthenticationToken(
                username,
                null,
                List.of(new SimpleGrantedAuthority("ROLE_" + role.name())));
        SecurityContextHolder.getContext().setAuthentication(auth);
    }

    @Test
    @DisplayName("MANAGER tạo người dùng mới -> Mã hóa mật khẩu BCrypt và lưu đúng Role")
    void createUser_ValidRequest_EncodesPasswordAndSaves() {
        String rawPassword = "SecretPassword123";
        UserCreationRequest request = UserCreationRequest.builder()
                .username("member01")
                .password(rawPassword)
                .fullName("Nguyễn Văn A")
                .role(Role.MEMBER)
                .build();

        User mappedUser = User.builder()
                .username("member01")
                .password(rawPassword)
                .fullName("Nguyễn Văn A")
                .role(Role.MEMBER)
                .build();

        when(userRepository.existsByUsername("member01")).thenReturn(false);
        when(userMapper.toUser(request)).thenReturn(mappedUser);
        when(userRepository.save(mappedUser)).thenReturn(mappedUser);
        when(userMapper.toUserResponse(mappedUser))
                .thenReturn(new UserResponse(1L, "member01", "Nguyễn Văn A", Role.MEMBER));

        UserResponse response = userService.createUser(request);

        assertEquals("member01", response.getUsername());
        assertNotEquals(rawPassword, mappedUser.getPassword());
        assertTrue(passwordEncoder.matches(rawPassword, mappedUser.getPassword()));
        verify(userRepository, times(1)).save(mappedUser);
    }

    @Test
    @DisplayName("Tạo người dùng trùng username -> Ném lỗi 409 USER_ALREADY_EXISTS")
    void createUser_DuplicateUsername_ThrowsConflict() {
        UserCreationRequest request = UserCreationRequest.builder()
                .username("admin")
                .password("123456")
                .fullName("Admin")
                .role(Role.MANAGER)
                .build();

        when(userRepository.existsByUsername("admin")).thenReturn(true);

        AppException ex = assertThrows(AppException.class, () -> userService.createUser(request));

        assertEquals(ErrorCode.USER_ALREADY_EXISTS, ex.getErrorCode());
        verify(userRepository, never()).save(any());
    }

    @Test
    @DisplayName("Xem hồ sơ cá nhân (getMyProfile) -> Trả về thông tin người đang đăng nhập")
    void getMyProfile_AuthenticatedUser_ReturnsProfile() {
        User currentUser = User.builder()
                .id(5L)
                .username("member01")
                .fullName("Nguyễn Văn A")
                .role(Role.MEMBER)
                .build();

        mockAuthenticatedUsername("member01", Role.MEMBER);
        when(userRepository.findByUsername("member01")).thenReturn(Optional.of(currentUser));
        when(userMapper.toUserResponse(currentUser))
                .thenReturn(new UserResponse(5L, "member01", "Nguyễn Văn A", Role.MEMBER));

        UserResponse profile = userService.getMyProfile();

        assertEquals(5L, profile.getId());
        assertEquals("member01", profile.getUsername());
    }

    @Test
    @DisplayName("Xem hồ sơ cá nhân nhưng tài khoản không còn trong DB -> Ném lỗi 404 USER_NOT_FOUND")
    void getMyProfile_UserNotFoundInDb_ThrowsException() {
        mockAuthenticatedUsername("deleted_user", Role.MEMBER);
        when(userRepository.findByUsername("deleted_user")).thenReturn(Optional.empty());

        AppException ex = assertThrows(AppException.class, () -> userService.getMyProfile());

        assertEquals(ErrorCode.USER_NOT_FOUND, ex.getErrorCode());
    }

    @Test
    @DisplayName("Cập nhật hồ sơ cá nhân -> Cắt khoảng trắng thừa hai đầu của fullName và lưu")
    void updateMyProfile_TrimsFullNameAndSaves() {
        User currentUser = User.builder()
                .id(5L)
                .username("member01")
                .fullName("Tên Cũ")
                .role(Role.MEMBER)
                .build();

        UserProfileUpdateRequest request = UserProfileUpdateRequest.builder()
                .fullName("   Trần Quốc Bảo   ")
                .build();

        mockAuthenticatedUsername("member01", Role.MEMBER);
        when(userRepository.findByUsername("member01")).thenReturn(Optional.of(currentUser));
        when(userRepository.save(currentUser)).thenReturn(currentUser);
        when(userMapper.toUserResponse(currentUser))
                .thenReturn(new UserResponse(5L, "member01", "Trần Quốc Bảo", Role.MEMBER));

        UserResponse updated = userService.updateMyProfile(request);

        assertEquals("Trần Quốc Bảo", currentUser.getFullName());
        assertEquals("Trần Quốc Bảo", updated.getFullName());
        verify(userRepository, times(1)).save(currentUser);
    }

    @Test
    @DisplayName("Đổi mật khẩu với mật khẩu hiện tại chính xác -> Mã hóa mật khẩu mới và lưu")
    void changeMyPassword_CorrectCurrentPassword_EncodesNewPasswordAndSaves() {
        String oldEncoded = passwordEncoder.encode("OldPass123");
        User currentUser = User.builder()
                .id(5L)
                .username("member01")
                .password(oldEncoded)
                .role(Role.MEMBER)
                .build();

        ChangePasswordRequest request = ChangePasswordRequest.builder()
                .currentPassword("OldPass123")
                .newPassword("NewPass456")
                .build();

        mockAuthenticatedUsername("member01", Role.MEMBER);
        when(userRepository.findByUsername("member01")).thenReturn(Optional.of(currentUser));

        userService.changeMyPassword(request);

        assertNotEquals("NewPass456", currentUser.getPassword());
        assertTrue(passwordEncoder.matches("NewPass456", currentUser.getPassword()));
        verify(userRepository, times(1)).save(currentUser);
    }

    @Test
    @DisplayName("Đổi mật khẩu nhưng nhập sai mật khẩu hiện tại -> Chặn lỗi 400 CURRENT_PASSWORD_INCORRECT")
    void changeMyPassword_WrongCurrentPassword_ThrowsException() {
        String oldEncoded = passwordEncoder.encode("OldPass123");
        User currentUser = User.builder()
                .id(5L)
                .username("member01")
                .password(oldEncoded)
                .role(Role.MEMBER)
                .build();

        ChangePasswordRequest request = ChangePasswordRequest.builder()
                .currentPassword("WrongPass999")
                .newPassword("NewPass456")
                .build();

        mockAuthenticatedUsername("member01", Role.MEMBER);
        when(userRepository.findByUsername("member01")).thenReturn(Optional.of(currentUser));

        AppException ex = assertThrows(AppException.class, () -> userService.changeMyPassword(request));

        assertEquals(ErrorCode.CURRENT_PASSWORD_INCORRECT, ex.getErrorCode());
        verify(userRepository, never()).save(any());
    }

    @Test
    @DisplayName("Lấy danh sách toàn bộ người dùng -> Trả về danh sách UserResponse")
    void getAllUsers_ReturnsAllMappedUsers() {
        User u1 = User.builder().id(1L).username("admin").role(Role.MANAGER).build();
        User u2 = User.builder().id(2L).username("member01").role(Role.MEMBER).build();

        when(userRepository.findAll()).thenReturn(List.of(u1, u2));
        when(userMapper.toUserResponse(u1)).thenReturn(new UserResponse(1L, "admin", "Admin", Role.MANAGER));
        when(userMapper.toUserResponse(u2)).thenReturn(new UserResponse(2L, "member01", "Member", Role.MEMBER));

        List<UserResponse> result = userService.getAllUsers();

        assertEquals(2, result.size());
        assertEquals("admin", result.get(0).getUsername());
        assertEquals("member01", result.get(1).getUsername());
    }

    @Test
    @DisplayName("Xem chi tiết người dùng theo ID tồn tại -> Trả về UserResponse")
    void getUserById_ExistingId_ReturnsUser() {
        User user = User.builder().id(2L).username("member01").fullName("Member 01").role(Role.MEMBER).build();
        when(userRepository.findById(2L)).thenReturn(Optional.of(user));
        when(userMapper.toUserResponse(user)).thenReturn(new UserResponse(2L, "member01", "Member 01", Role.MEMBER));

        UserResponse result = userService.getUserById(2L);

        assertEquals(2L, result.getId());
        assertEquals("member01", result.getUsername());
    }

    @Test
    @DisplayName("Xem chi tiết người dùng theo ID không tồn tại -> Ném lỗi 404 USER_NOT_FOUND")
    void getUserById_NotFound_ThrowsException() {
        when(userRepository.findById(99L)).thenReturn(Optional.empty());

        AppException ex = assertThrows(AppException.class, () -> userService.getUserById(99L));

        assertEquals(ErrorCode.USER_NOT_FOUND, ex.getErrorCode());
    }

    @Test
    @DisplayName("Cập nhật vai trò người dùng -> Thay đổi Role và lưu xuống DB")
    void updateUserRole_ExistingId_UpdatesRoleAndSaves() {
        User user = User.builder().id(2L).username("member01").role(Role.MEMBER).build();
        RoleUpdateRequest request = new RoleUpdateRequest(Role.MANAGER);

        when(userRepository.findById(2L)).thenReturn(Optional.of(user));
        when(userRepository.save(user)).thenReturn(user);
        when(userMapper.toUserResponse(user)).thenReturn(new UserResponse(2L, "member01", "Member", Role.MANAGER));

        UserResponse result = userService.updateUserRole(2L, request);

        assertEquals(Role.MANAGER, user.getRole());
        assertEquals(Role.MANAGER, result.getRole());
        verify(userRepository, times(1)).save(user);
    }

    @Test
    @DisplayName("Cập nhật vai trò người dùng không tồn tại -> Ném lỗi 404 USER_NOT_FOUND")
    void updateUserRole_NotFound_ThrowsException() {
        RoleUpdateRequest request = new RoleUpdateRequest(Role.MANAGER);
        when(userRepository.findById(99L)).thenReturn(Optional.empty());

        AppException ex = assertThrows(AppException.class, () -> userService.updateUserRole(99L, request));

        assertEquals(ErrorCode.USER_NOT_FOUND, ex.getErrorCode());
        verify(userRepository, never()).save(any());
    }

    @Test
    @DisplayName("Xóa người dùng tồn tại theo ID -> Gọi deleteById thành công")
    void deleteUserById_ExistingId_DeletesSuccessfully() {
        when(userRepository.existsById(2L)).thenReturn(true);

        userService.deleteUserById(2L);

        verify(userRepository, times(1)).deleteById(2L);
    }

    @Test
    @DisplayName("Xóa người dùng không tồn tại theo ID -> Ném lỗi 404 USER_NOT_FOUND")
    void deleteUserById_NotFound_ThrowsException() {
        when(userRepository.existsById(99L)).thenReturn(false);

        AppException ex = assertThrows(AppException.class, () -> userService.deleteUserById(99L));

        assertEquals(ErrorCode.USER_NOT_FOUND, ex.getErrorCode());
        verify(userRepository, never()).deleteById(any());
    }

    @Test
    @DisplayName("Xóa toàn bộ người dùng -> Gọi deleteAll trên UserRepository")
    void deleteUserAll_CallsRepositoryDeleteAll() {
        userService.deleteUserAll();

        verify(userRepository, times(1)).deleteAll();
    }
}
