package com.lab.equipmentbooking.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.argThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.Collection;
import java.util.Objects;
import java.util.Optional;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.DefaultApplicationArguments;
import org.springframework.security.authentication.AbstractAuthenticationToken;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.test.util.ReflectionTestUtils;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.lab.equipmentbooking.config.ApplicationInitConfig;
import com.lab.equipmentbooking.config.CustomJWTDecoder;
import com.lab.equipmentbooking.config.JwtAuthenticationEntryPoint;
import com.lab.equipmentbooking.config.JwtProperties;
import com.lab.equipmentbooking.config.SecurityConfig;
import com.lab.equipmentbooking.constant.Role;
import com.lab.equipmentbooking.entity.User;
import com.lab.equipmentbooking.mapper.UserMapper;
import com.lab.equipmentbooking.repository.InvalidatedTokenRepository;
import com.lab.equipmentbooking.repository.UserRepository;

@SuppressWarnings("null")
class SecurityAndJwtTest {

    private static final String TEST_SIGNER_KEY =
            "0920be306a86f3a7b54fb9ec8343aa3df44308d6a3999f8d0320aab22b9d0c06";

    @Test
    @DisplayName("Token HS512 sinh từ AuthenticationService giải mã được qua JwtDecoder và đổi sang ROLE_MEMBER")
    void jwtDecoderAndConverter_ConvertsScopeMemberToRoleMember() {
        UserRepository userRepository = mock(UserRepository.class);
        UserMapper userMapper = mock(UserMapper.class);
        InvalidatedTokenRepository invalidatedTokenRepository = mock(InvalidatedTokenRepository.class);
        PasswordEncoder passwordEncoder = new BCryptPasswordEncoder(10);

        JwtProperties jwtProperties = new JwtProperties();
        jwtProperties.setSignerKey(TEST_SIGNER_KEY);
        jwtProperties.setIssuer("lab-equipment-booking");
        jwtProperties.setExpirationSeconds(3600L);

        AuthenticationService authenticationService = new AuthenticationService(
                userRepository,
                userMapper,
                passwordEncoder,
                jwtProperties,
                invalidatedTokenRepository);

        User member = User.builder()
                .id(1L)
                .username("member01")
                .fullName("Lab Member")
                .role(Role.MEMBER)
                .build();

        String token = authenticationService.generateToken(member);
        assertNotNull(token);

        CustomJWTDecoder customJWTDecoder = new CustomJWTDecoder();
        ReflectionTestUtils.setField(customJWTDecoder, "signerKey", TEST_SIGNER_KEY);
        ReflectionTestUtils.setField(customJWTDecoder, "authenticationService", authenticationService);

        JwtAuthenticationEntryPoint entryPoint = new JwtAuthenticationEntryPoint(new ObjectMapper());
        SecurityConfig securityConfig = new SecurityConfig(entryPoint, customJWTDecoder);

        JwtDecoder jwtDecoder = customJWTDecoder;
        Jwt jwt = jwtDecoder.decode(token);
        assertEquals("member01", jwt.getSubject());
        assertEquals("MEMBER", jwt.getClaimAsString("scope"));

        JwtAuthenticationConverter converter = securityConfig.jwtAuthenticationConverter();
        AbstractAuthenticationToken authToken = Objects.requireNonNull(converter.convert(jwt));

        Collection<GrantedAuthority> authorities = authToken.getAuthorities();
        assertTrue(authorities.stream().anyMatch(a -> "ROLE_MEMBER".equals(a.getAuthority())));
        assertFalse(authorities.stream().anyMatch(a -> "SCOPE_MEMBER".equals(a.getAuthority())));
    }

    @Test
    @DisplayName("ApplicationInitConfig tự động tạo tài khoản admin mật khẩu mã hóa BCrypt và role MANAGER khi chưa tồn tại")
    void applicationInitConfig_CreatesAdminWhenMissing() throws Exception {
        UserRepository userRepository = mock(UserRepository.class);
        PasswordEncoder passwordEncoder = new BCryptPasswordEncoder(10);

        when(userRepository.findByUsername("admin")).thenReturn(Optional.empty());
        when(userRepository.save(any(User.class))).thenAnswer(invocation -> invocation.getArgument(0));

        ApplicationInitConfig initConfig = new ApplicationInitConfig(passwordEncoder);
        ApplicationRunner runner = initConfig.applicationRunner(userRepository);
        runner.run(new DefaultApplicationArguments());

        verify(userRepository, times(1)).save(argThat(savedUser ->
                "admin".equals(savedUser.getUsername())
                        && savedUser.getRole() == Role.MANAGER
                        && !"admin".equals(savedUser.getPassword())
                        && passwordEncoder.matches("admin", savedUser.getPassword())
        ));
    }
}
