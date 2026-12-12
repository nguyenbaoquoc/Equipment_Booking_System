package com.lab.equipmentbooking.controller;

import java.text.ParseException;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.lab.equipmentbooking.constant.ApiEndpoints;
import com.lab.equipmentbooking.dto.request.auth.AuthenticationRequest;
import com.lab.equipmentbooking.dto.request.auth.IntrospectRequest;
import com.lab.equipmentbooking.dto.request.auth.LogoutRequest;
import com.lab.equipmentbooking.dto.request.auth.RefreshTokenRequest;
import com.lab.equipmentbooking.dto.request.auth.RegisterRequest;
import com.lab.equipmentbooking.dto.response.ApiResponse;
import com.lab.equipmentbooking.dto.response.AuthenticationResponse;
import com.lab.equipmentbooking.dto.response.IntrospectResponse;
import com.lab.equipmentbooking.dto.response.UserResponse;
import com.lab.equipmentbooking.service.AuthenticationService;
import com.nimbusds.jose.JOSEException;

import jakarta.validation.Valid;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

@RestController
@RequestMapping(ApiEndpoints.AUTH_BASE)
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class AuthenticationController {

    AuthenticationService authenticationService;

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<UserResponse> register(@RequestBody @Valid RegisterRequest request) {
        return ApiResponse.created(authenticationService.register(request));
    }

    @PostMapping("/login")
    public ApiResponse<AuthenticationResponse> login(@RequestBody @Valid AuthenticationRequest request) {
        return ApiResponse.success(authenticationService.login(request));
    }

    @PostMapping("/verify-token")
    public ApiResponse<IntrospectResponse> verifyToken(@RequestBody @Valid IntrospectRequest request)
            throws ParseException, JOSEException {
        return ApiResponse.success(authenticationService.verifyToken(request));
    }

    @PostMapping("/logout")
    public ApiResponse<Void> logout(@RequestBody @Valid LogoutRequest request)
            throws ParseException, JOSEException {
        authenticationService.logout(request);
        return ApiResponse.<Void>builder()
                .code(HttpStatus.OK.value())
                .build();
    }

    @PostMapping("/refresh-token")
    public ApiResponse<AuthenticationResponse> refreshToken(@RequestBody @Valid RefreshTokenRequest request)
            throws ParseException, JOSEException {
        return ApiResponse.success(authenticationService.refreshToken(request));
    }
}