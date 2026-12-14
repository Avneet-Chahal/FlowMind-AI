package com.flowmind.backend.controller;

import com.flowmind.backend.config.CorsConfig;
import com.flowmind.backend.config.SecurityConfig;
import com.flowmind.backend.dto.AuthResponse;
import com.flowmind.backend.dto.ChangePasswordRequest;
import com.flowmind.backend.model.User;
import com.flowmind.backend.repository.UserRepository;
import com.flowmind.backend.security.JwtAuthenticationFilter;
import com.flowmind.backend.security.JwtUtils;
import com.flowmind.backend.service.AuthService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.context.annotation.Primary;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.context.TestPropertySource;
import org.springframework.http.MediaType;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.authentication;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;

@WebMvcTest(AuthController.class)
@TestPropertySource(properties = "app.cors.allowed-origins=http://localhost:3000")
@Import({
        SecurityConfig.class,
        CorsConfig.class,
        JwtAuthenticationFilter.class,
        AuthControllerSecurityTest.MockDependencies.class
})
class AuthControllerSecurityTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private AuthService authService;

    @Test
    void currentUserRequiresAuthentication() throws Exception {
        mockMvc.perform(get("/auth/me"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void authenticatedCurrentUserReturnsConsistentProfile() throws Exception {
        UUID userId = UUID.randomUUID();
        LocalDateTime createdAt = LocalDateTime.parse("2026-01-02T03:04:05");
        LocalDateTime updatedAt = LocalDateTime.parse("2026-02-03T04:05:06");
        User user = User.builder().id(userId).role(User.Role.MEMBER).build();
        when(authService.getProfile(userId)).thenReturn(new AuthResponse.UserDto(
                userId.toString(),
                "Flow Mind",
                "flow@example.com",
                "member",
                null,
                createdAt,
                updatedAt
        ));

        mockMvc.perform(get("/auth/me").with(authentication(
                        new UsernamePasswordAuthenticationToken(
                                user,
                                null,
                                List.of(new SimpleGrantedAuthority("ROLE_MEMBER"))
                        )
                )))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.id").value(userId.toString()))
                .andExpect(jsonPath("$.data.createdAt").value("2026-01-02T03:04:05"))
                .andExpect(jsonPath("$.data.updatedAt").value("2026-02-03T04:05:06"));

        verify(authService).getProfile(userId);
    }

    @Test
    void changePasswordRequiresAuthentication() throws Exception {
        mockMvc.perform(post("/auth/change-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"currentPassword":"current-password","newPassword":"new-password"}
                                """))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void authenticatedChangePasswordUsesAuthenticatedUserId() throws Exception {
        UUID userId = UUID.randomUUID();
        User user = User.builder().id(userId).role(User.Role.MEMBER).build();
        ChangePasswordRequest request =
                new ChangePasswordRequest("current-password", "new-password");

        mockMvc.perform(post("/auth/change-password")
                        .with(authentication(new UsernamePasswordAuthenticationToken(
                                user,
                                null,
                                List.of(new SimpleGrantedAuthority("ROLE_MEMBER"))
                        )))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"currentPassword":"current-password","newPassword":"new-password"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true));

        verify(authService).changePassword(userId, request);
    }

    @Test
    void changePasswordRejectsInvalidNewPasswordBeforeCallingService() throws Exception {
        UUID userId = UUID.randomUUID();
        User user = User.builder().id(userId).role(User.Role.MEMBER).build();

        mockMvc.perform(post("/auth/change-password")
                        .with(authentication(new UsernamePasswordAuthenticationToken(
                                user,
                                null,
                                List.of(new SimpleGrantedAuthority("ROLE_MEMBER"))
                        )))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"currentPassword":"current-password","newPassword":"short"}
                                """))
                .andExpect(status().isBadRequest());

        verify(authService, never()).changePassword(
                org.mockito.ArgumentMatchers.eq(userId),
                org.mockito.ArgumentMatchers.any(ChangePasswordRequest.class)
        );
    }

    @TestConfiguration
    static class MockDependencies {

        @Bean
        @Primary
        AuthService authService() {
            return mock(AuthService.class);
        }

        @Bean
        JwtUtils jwtUtils() {
            return mock(JwtUtils.class);
        }

        @Bean
        UserRepository userRepository() {
            return mock(UserRepository.class);
        }
    }
}
