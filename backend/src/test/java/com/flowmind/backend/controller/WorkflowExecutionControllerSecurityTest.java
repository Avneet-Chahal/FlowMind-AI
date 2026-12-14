package com.flowmind.backend.controller;

import com.flowmind.backend.config.CorsConfig;
import com.flowmind.backend.config.SecurityConfig;
import com.flowmind.backend.model.User;
import com.flowmind.backend.model.Workflow;
import com.flowmind.backend.repository.UserRepository;
import com.flowmind.backend.security.JwtAuthenticationFilter;
import com.flowmind.backend.security.JwtUtils;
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

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.authentication;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(WorkflowExecutionController.class)
@Import({
        SecurityConfig.class,
        CorsConfig.class,
        JwtAuthenticationFilter.class,
        WorkflowExecutionControllerSecurityTest.MockDependencies.class
})
class WorkflowExecutionControllerSecurityTest {

    @Autowired
    private MockMvc mockMvc;

    @Test
    void executionHistoryRequiresAuthentication() throws Exception {
        mockMvc.perform(get("/workflow-executions"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void executionHistoryUsesAuthenticatedPrincipal() throws Exception {
        mockMvc.perform(get("/workflow-executions")
                        .with(authentication(new UsernamePasswordAuthenticationToken(
                                User.builder().id(UUID.randomUUID()).role(User.Role.MEMBER).build(),
                                null,
                                List.of(new SimpleGrantedAuthority("ROLE_MEMBER"))
                        ))))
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
        WorkflowExecutionService executionService() {
            WorkflowExecutionService service = mock(WorkflowExecutionService.class);
            when(service.list(any(), any(), any())).thenReturn(org.springframework.data.domain.Page.empty());
            return service;
        }

        @Bean
        @Primary
        WorkflowService workflowService() {
            WorkflowService service = mock(WorkflowService.class);
            when(service.getWorkflowById(any(), any())).thenReturn(mock(Workflow.class));
            return service;
        }
    }
}
