package com.lab.equipmentbooking.config;

import java.util.Objects;

import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

import com.lab.equipmentbooking.constant.Role;
import com.lab.equipmentbooking.entity.User;
import com.lab.equipmentbooking.repository.UserRepository;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import lombok.extern.slf4j.Slf4j;

@Configuration
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@Slf4j
public class ApplicationInitConfig {

    PasswordEncoder passwordEncoder;

    @Bean
    public ApplicationRunner applicationRunner(UserRepository userRepository) {
        return args -> {
            if (userRepository.findByUsername("admin").isEmpty()) {
                User adminUser = User.builder()
                        .username("admin")
                        .password(passwordEncoder.encode("admin"))
                        .fullName("Administrator")
                        .role(Role.MANAGER)
                        .build();

                userRepository.save(Objects.requireNonNull(adminUser));
                log.warn("Tai khoan admin mac dinh da duoc khoi tao voi mat khau 'admin' va quyen MANAGER. Vui long doi mat khau!");
            }
        };
    }
}

