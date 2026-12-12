package com.lab.equipmentbooking.config;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.Setter;
import lombok.experimental.FieldDefaults;

@ConfigurationProperties(prefix = "jwt")
@Validated
@Getter
@Setter
@FieldDefaults(level = AccessLevel.PRIVATE)
public class JwtProperties {

    @NotBlank(message = "JWT signer-key không được để trống")
    @Size(min = 64, message = "JWT signer-key phải có ít nhất 64 ký tự cho thuật toán HS512")
    String signerKey;

    @NotBlank(message = "JWT issuer không được để trống")
    String issuer;

    @Min(value = 15, message = "Thời hạn token tối thiểu là 30 giây")
    long expirationSeconds;

    @Min(value = 60, message = "Thời hạn refresh token tối thiểu là 60 giây")
    long refreshableSeconds;
}