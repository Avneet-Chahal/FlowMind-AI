package com.flowmind.backend.controller;

import com.flowmind.backend.config.CorsConfig;
import com.flowmind.backend.config.SecurityConfig;
import com.flowmind.backend.dto.DashboardDtos;
import com.flowmind.backend.model.User;
import com.flowmind.backend.repository.UserRepository;
import com.flowmind.backend.security.JwtAuthenticationFilter;
import com.flowmind.backend.security.JwtUtils;
import com.flowmind.backend.service.DashboardService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.context.annotation.Primary;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;
import java.util.UUID;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.authentication;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(DashboardController.class)
@Import({
        SecurityConfig.class,
        CorsConfig.class,
        JwtAuthenticationFilter.class,
        DashboardControllerSecurityTest.MockDependencies.class
})
class DashboardControllerSecurityTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private DashboardService dashboardService;

    @Test
    void dashboardRequiresAuthentication() throws Exception {
        mockMvc.perform(get("/dashboard/overview"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void dashboardUsesAuthenticatedUserId() throws Exception {
        UUID userId = UUID.randomUUID();
        User user = User.builder()
                .id(userId)
                .role(User.Role.MEMBER)
                .build();
        when(dashboardService.getOverview(userId))
                .thenReturn(new DashboardDtos.OverviewDto(0, 0, 0, 2));

        mockMvc.perform(get("/dashboard/overview")
                        .with(authentication(new UsernamePasswordAuthenticationToken(
                                user,
                                null,
                                List.of(new SimpleGrantedAuthority("ROLE_MEMBER"))
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalDocuments").value(2));

        verify(dashboardService).getOverview(userId);
    }

    @Test
    void analyticsSummaryUsesAuthenticatedUserAndRequestedRange() throws Exception {
        UUID userId = UUID.randomUUID();
        User user = User.builder()
                .id(userId)
                .role(User.Role.MEMBER)
                .build();
        when(dashboardService.getAnalyticsSummary(userId, "30d"))
                .thenReturn(new DashboardDtos.AnalyticsSummaryDto(
                        "30d",
                        0,
                        0,
                        0,
                        null,
                        null,
                        0,
                        List.of(),
                        List.of(),
                        List.of()
                ));

        mockMvc.perform(get("/dashboard/analytics/summary")
                        .param("range", "30d")
                        .with(authentication(new UsernamePasswordAuthenticationToken(
                                user,
                                null,
                                List.of(new SimpleGrantedAuthority("ROLE_MEMBER"))
                        ))))
                .andExpect(status().isOk());

        verify(dashboardService).getAnalyticsSummary(userId, "30d");
    }

    @Test
    void executionAnalyticsUsesAuthenticatedUserAndRequestedRange() throws Exception {
        UUID userId = UUID.randomUUID();
        User user = User.builder()
                .id(userId)
                .role(User.Role.MEMBER)
                .build();
        when(dashboardService.getExecutionAnalytics(userId, "7d"))
                .thenReturn(List.of(new DashboardDtos.ExecutionDataPointDto(
                        "2026-12-15",
                        2,
                        1,
                        3
                )));

        mockMvc.perform(get("/dashboard/analytics")
                        .param("range", "7d")
                        .with(authentication(new UsernamePasswordAuthenticationToken(
                                user,
                                null,
                                List.of(new SimpleGrantedAuthority("ROLE_MEMBER"))
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[0].successful").value(2))
                .andExpect(jsonPath("$.data[0].failed").value(1));

        verify(dashboardService).getExecutionAnalytics(userId, "7d");
    }

    @Test
    void incidentsUseAuthenticatedUserId() throws Exception {
        UUID userId = UUID.randomUUID();
        User user = User.builder()
                .id(userId)
                .role(User.Role.MEMBER)
                .build();
        when(dashboardService.getRecentIncidents(userId)).thenReturn(List.of());

        mockMvc.perform(get("/dashboard/incidents")
                        .with(authentication(new UsernamePasswordAuthenticationToken(
                                user,
                                null,
                                List.of(new SimpleGrantedAuthority("ROLE_MEMBER"))
                        ))))
                .andExpect(status().isOk());

        verify(dashboardService).getRecentIncidents(userId);
    }

    @Test
    void monitoringExecutionUsesAuthenticatedUserId() throws Exception {
        UUID userId = UUID.randomUUID();
        UUID executionId = UUID.randomUUID();
        User user = User.builder()
                .id(userId)
                .role(User.Role.MEMBER)
                .build();
        when(dashboardService.getExecution(executionId, userId))
                .thenReturn(new DashboardDtos.ExecutionMonitoringDto(
                        executionId.toString(),
                        UUID.randomUUID().toString(),
                        "Workflow",
                        "completed",
                        "manual",
                        null,
                        null,
                        0L,
                        null,
                        null,
                        null,
                        List.of()
                ));

        mockMvc.perform(get("/dashboard/executions/{id}", executionId)
                        .with(authentication(new UsernamePasswordAuthenticationToken(
                                user,
                                null,
                                List.of(new SimpleGrantedAuthority("ROLE_MEMBER"))
                        ))))
                .andExpect(status().isOk());

        verify(dashboardService).getExecution(executionId, userId);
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
        DashboardService dashboardService() {
            return mock(DashboardService.class);
        }
    }
}
