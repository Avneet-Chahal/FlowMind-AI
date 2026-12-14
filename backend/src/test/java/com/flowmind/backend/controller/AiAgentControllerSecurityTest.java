package com.flowmind.backend.controller;

import com.flowmind.backend.config.CorsConfig;
import com.flowmind.backend.config.SecurityConfig;
import com.flowmind.backend.dto.AiAgentDtos;
import com.flowmind.backend.model.User;
import com.flowmind.backend.repository.UserRepository;
import com.flowmind.backend.security.JwtAuthenticationFilter;
import com.flowmind.backend.security.JwtUtils;
import com.flowmind.backend.service.AiAgentService;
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
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.authentication;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(AiAgentController.class)
@Import({
        SecurityConfig.class,
        CorsConfig.class,
        JwtAuthenticationFilter.class,
        AiAgentControllerSecurityTest.MockDependencies.class
})
class AiAgentControllerSecurityTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private AiAgentService agentService;

    @Test
    void agentEndpointsRequireAuthentication() throws Exception {
        mockMvc.perform(get("/agents"))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(post("/agents")
                        .contentType("application/json")
                        .content("""
                                {"name":"Agent","enabledTools":[]}
                                """))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void createListGetUpdateDeleteUseAuthenticatedUser() throws Exception {
        UUID userId = UUID.randomUUID();
        UUID agentId = UUID.randomUUID();
        User user = User.builder()
                .id(userId)
                .role(User.Role.MEMBER)
                .build();
        var principal = authentication(new UsernamePasswordAuthenticationToken(
                user,
                null,
                List.of(new SimpleGrantedAuthority("ROLE_MEMBER"))
        ));

        when(agentService.create(any(UUID.class), any(User.class),
                any(AiAgentDtos.AgentRequest.class)))
                .thenReturn(new AiAgentDtos.AgentResponse(
                        agentId,
                        "Agent",
                        null,
                        null,
                        List.of(),
                        "active",
                        null,
                        null
                ));

        mockMvc.perform(post("/agents")
                        .with(principal)
                        .contentType("application/json")
                        .content("""
                                {"name":"Agent","enabledTools":[],"status":"active"}
                                """))
                .andExpect(status().isCreated());

        mockMvc.perform(get("/agents").with(principal))
                .andExpect(status().isOk());
        mockMvc.perform(get("/agents/{id}", agentId).with(principal))
                .andExpect(status().isOk());
        mockMvc.perform(put("/agents/{id}", agentId)
                        .with(principal)
                        .contentType("application/json")
                        .content("""
                                {"name":"Updated","enabledTools":[],"status":"inactive"}
                                """))
                .andExpect(status().isOk());
        mockMvc.perform(delete("/agents/{id}", agentId).with(principal))
                .andExpect(status().isOk());

        verify(agentService).create(any(UUID.class), any(User.class),
                any(AiAgentDtos.AgentRequest.class));
        verify(agentService).list(userId);
        verify(agentService).get(agentId, userId);
        verify(agentService).update(eq(agentId), eq(userId),
                any(AiAgentDtos.AgentRequest.class));
        verify(agentService).delete(agentId, userId);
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
        AiAgentService aiAgentService() {
            return mock(AiAgentService.class);
        }
    }
}
