package com.flowmind.backend.controller;

import com.flowmind.backend.config.CorsConfig;
import com.flowmind.backend.config.SecurityConfig;
import com.flowmind.backend.dto.ExecutionPreferencesDtos;
import com.flowmind.backend.model.User;
import com.flowmind.backend.repository.UserRepository;
import com.flowmind.backend.security.JwtAuthenticationFilter;
import com.flowmind.backend.security.JwtUtils;
import com.flowmind.backend.service.UserExecutionPreferencesService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.context.annotation.Primary;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;
import java.util.UUID;

import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.authentication;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(UserExecutionPreferencesController.class)
@Import({
        SecurityConfig.class,
        CorsConfig.class,
        JwtAuthenticationFilter.class,
        UserExecutionPreferencesControllerSecurityTest.MockDependencies.class
})
class UserExecutionPreferencesControllerSecurityTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private UserExecutionPreferencesService preferencesService;

    @Test
    void preferencesRequireAuthentication() throws Exception {
        mockMvc.perform(get("/settings/preferences"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void readsAndUpdatesPreferencesForAuthenticatedUser() throws Exception {
        UUID userId = UUID.randomUUID();
        User user = User.builder().id(userId).role(User.Role.MEMBER).build();
        when(preferencesService.get(userId)).thenReturn(
                new ExecutionPreferencesDtos.PreferencesResponse(false, 120)
        );
        when(preferencesService.update(
                userId,
                new ExecutionPreferencesDtos.UpdatePreferencesRequest(false, 120)
        )).thenReturn(new ExecutionPreferencesDtos.PreferencesResponse(false, 120));
        var auth = authentication(new UsernamePasswordAuthenticationToken(
                user,
                null,
                List.of(new SimpleGrantedAuthority("ROLE_MEMBER"))
        ));

        mockMvc.perform(get("/settings/preferences").with(auth))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.autoRetry").value(false))
                .andExpect(jsonPath("$.data.defaultTimeoutSeconds").value(120));

        mockMvc.perform(put("/settings/preferences")
                        .with(auth)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"autoRetry":false,"defaultTimeoutSeconds":120}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.autoRetry").value(false))
                .andExpect(jsonPath("$.data.defaultTimeoutSeconds").value(120));

        verify(preferencesService).get(userId);
        verify(preferencesService).update(
                userId,
                new ExecutionPreferencesDtos.UpdatePreferencesRequest(false, 120)
        );
    }

    @TestConfiguration
    static class MockDependencies {
        @Bean
        JwtUtils jwtUtils() {
            return mock(JwtUtils.class);
        }

        @Bean
        UserRepository userRepository() {
            return mock(UserRepository.class);
        }

        @Bean
        @Primary
        UserExecutionPreferencesService preferencesService() {
            return mock(UserExecutionPreferencesService.class);
        }
    }
}
