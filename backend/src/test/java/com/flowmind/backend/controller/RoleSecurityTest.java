package com.flowmind.backend.controller;

import com.flowmind.backend.config.CorsConfig;
import com.flowmind.backend.config.SecurityConfig;
import com.flowmind.backend.model.User;
import com.flowmind.backend.model.Workflow;
import com.flowmind.backend.repository.UserRepository;
import com.flowmind.backend.security.JwtAuthenticationFilter;
import com.flowmind.backend.security.JwtUtils;
import com.flowmind.backend.service.AuthService;
import com.flowmind.backend.service.WorkflowExecutionService;
import com.flowmind.backend.service.WorkflowService;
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

import static org.mockito.Mockito.mock;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.authentication;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest({
        WorkflowController.class,
        UserAdminController.class
})
@Import({
        SecurityConfig.class,
        CorsConfig.class,
        JwtAuthenticationFilter.class,
        RoleSecurityTest.MockDependencies.class
})
class RoleSecurityTest {

    @Autowired
    private MockMvc mockMvc;

    @Test
    void viewerCanReadButCannotCreateWorkflow() throws Exception {
        User viewer = User.builder()
                .id(UUID.randomUUID())
                .role(User.Role.VIEWER)
                .build();
        var principal = authentication(new UsernamePasswordAuthenticationToken(
                viewer,
                null,
                List.of(new SimpleGrantedAuthority("ROLE_VIEWER"))
        ));

        mockMvc.perform(get("/workflows").with(principal))
                .andExpect(status().isOk());
        mockMvc.perform(post("/workflows")
                        .with(principal)
                        .contentType("application/json")
                        .content("""
                                {"name":"Blocked","workflowDefinition":"{}"}
                                """))
                .andExpect(status().isForbidden());
    }

    @Test
    void memberCanCreateWorkflowButCannotManageUsers() throws Exception {
        User member = User.builder()
                .id(UUID.randomUUID())
                .role(User.Role.MEMBER)
                .build();
        var principal = authentication(new UsernamePasswordAuthenticationToken(
                member,
                null,
                List.of(new SimpleGrantedAuthority("ROLE_MEMBER"))
        ));

        mockMvc.perform(post("/workflows")
                        .with(principal)
                        .contentType("application/json")
                        .content("""
                                {"name":"Allowed","workflowDefinition":""}
                                """))
                .andExpect(status().isCreated());
        mockMvc.perform(get("/users").with(principal))
                .andExpect(status().isForbidden());
    }

    @Test
    void adminCanManageUsers() throws Exception {
        User admin = User.builder()
                .id(UUID.randomUUID())
                .role(User.Role.ADMIN)
                .build();
        var principal = authentication(new UsernamePasswordAuthenticationToken(
                admin,
                null,
                List.of(new SimpleGrantedAuthority("ROLE_ADMIN"))
        ));

        mockMvc.perform(get("/users").with(principal))
                .andExpect(status().isOk());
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
        WorkflowService workflowService() {
            WorkflowService service = mock(WorkflowService.class);
            when(service.getAllWorkflows(any(UUID.class))).thenReturn(List.of());
            when(service.createWorkflow(
                    any(String.class),
                    any(),
                    any(),
                    any(),
                    any(User.class)
            )).thenAnswer(invocation -> Workflow.builder()
                    .id(UUID.randomUUID())
                    .name(invocation.getArgument(0))
                    .status(Workflow.Status.DRAFT)
                    .user(invocation.getArgument(4))
                    .build());
            return service;
        }

        @Bean
        @Primary
        WorkflowExecutionService workflowExecutionService() {
            return mock(WorkflowExecutionService.class);
        }

        @Bean
        @Primary
        AuthService authService() {
            AuthService service = mock(AuthService.class);
            when(service.listUsers()).thenReturn(List.of());
            return service;
        }
    }
}
