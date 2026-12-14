package com.flowmind.backend.controller;

import com.flowmind.backend.config.CorsConfig;
import com.flowmind.backend.config.SecurityConfig;
import com.flowmind.backend.dto.ExecutionDtos;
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

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.authentication;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(WorkflowController.class)
@Import({
        SecurityConfig.class,
        CorsConfig.class,
        JwtAuthenticationFilter.class,
        WorkflowControllerExecutionTest.MockDependencies.class
})
class WorkflowControllerExecutionTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private WorkflowService workflowService;

    @Autowired
    private WorkflowExecutionService workflowExecutionService;

    @Test
    void executeAliasRequiresAuthentication() throws Exception {
        mockMvc.perform(post("/workflows/{id}/execute", UUID.randomUUID()))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void executeAliasUsesOwnerAndForwardsBearerAndRequest() throws Exception {
        UUID workflowId = UUID.randomUUID();
        UUID userId = UUID.randomUUID();
        UUID executionId = UUID.randomUUID();
        User user = User.builder()
                .id(userId)
                .role(User.Role.MEMBER)
                .build();
        Workflow workflow = Workflow.builder()
                .id(workflowId)
                .user(user)
                .name("Test workflow")
                .build();

        when(workflowService.getWorkflowById(workflowId, userId))
                .thenReturn(workflow);
        when(workflowExecutionService.execute(
                eq(workflow),
                eq(userId),
                eq(Map.of("approved", true)),
                eq("manual"),
                eq("Bearer test-token")
        )).thenReturn(new ExecutionDtos.ExecutionDto(
                executionId,
                workflowId,
                "Test workflow",
                "completed",
                "manual",
                LocalDateTime.parse("2026-11-23T23:40:00"),
                LocalDateTime.parse("2026-11-23T23:40:01"),
                Map.of("approved", true),
                Map.of("status", "done"),
                null,
                List.of()
        ));

        mockMvc.perform(post("/workflows/{id}/execute", workflowId)
                        .with(authentication(new UsernamePasswordAuthenticationToken(
                                user,
                                null,
                                List.of(new SimpleGrantedAuthority("ROLE_MEMBER"))
                        )))
                        .header("Authorization", "Bearer test-token")
                        .contentType("application/json")
                        .content("""
                                {"input":{"approved":true},"triggerType":"manual"}
                                """))
                .andExpect(status().isAccepted())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.id").value(executionId.toString()))
                .andExpect(jsonPath("$.data.workflowId").value(workflowId.toString()));

        verify(workflowService).getWorkflowById(workflowId, userId);
        verify(workflowExecutionService).execute(
                workflow,
                userId,
                Map.of("approved", true),
                "manual",
                "Bearer test-token"
        );
    }

    @Test
    void executeAliasUsesManualDefaultsWhenBodyIsMissing() throws Exception {
        UUID workflowId = UUID.randomUUID();
        UUID userId = UUID.randomUUID();
        User user = User.builder()
                .id(userId)
                .role(User.Role.MEMBER)
                .build();
        Workflow workflow = Workflow.builder()
                .id(workflowId)
                .user(user)
                .name("Default workflow")
                .build();

        when(workflowService.getWorkflowById(workflowId, userId))
                .thenReturn(workflow);
        when(workflowExecutionService.execute(
                eq(workflow),
                eq(userId),
                eq(Map.of()),
                eq("manual"),
                eq("")
        )).thenReturn(new ExecutionDtos.ExecutionDto(
                UUID.randomUUID(),
                workflowId,
                "Default workflow",
                "completed",
                "manual",
                LocalDateTime.parse("2026-11-23T23:40:00"),
                LocalDateTime.parse("2026-11-23T23:40:01"),
                Map.of(),
                Map.of(),
                null,
                List.of()
        ));

        mockMvc.perform(post("/workflows/{id}/execute", workflowId)
                        .with(authentication(new UsernamePasswordAuthenticationToken(
                                user,
                                null,
                                List.of(new SimpleGrantedAuthority("ROLE_MEMBER"))
                        ))))
                .andExpect(status().isAccepted());

        verify(workflowExecutionService).execute(
                workflow,
                userId,
                Map.of(),
                "manual",
                ""
        );
    }

    @Test
    void returnsValidationFailuresAsFailedExecutionHistory() throws Exception {
        UUID workflowId = UUID.randomUUID();
        UUID userId = UUID.randomUUID();
        User user = User.builder()
                .id(userId)
                .role(User.Role.MEMBER)
                .build();
        Workflow workflow = Workflow.builder()
                .id(workflowId)
                .user(user)
                .name("Invalid legacy workflow")
                .build();
        String validationError = "AI agent node requires a non-empty message or prompt";

        when(workflowService.getWorkflowById(workflowId, userId))
                .thenReturn(workflow);
        when(workflowExecutionService.execute(
                eq(workflow),
                eq(userId),
                eq(Map.of()),
                eq("manual"),
                eq("")
        )).thenReturn(new ExecutionDtos.ExecutionDto(
                UUID.randomUUID(),
                workflowId,
                "Invalid legacy workflow",
                "failed",
                "manual",
                LocalDateTime.parse("2026-11-24T20:00:00"),
                LocalDateTime.parse("2026-11-24T20:00:01"),
                Map.of(),
                null,
                validationError,
                List.of()
        ));

        mockMvc.perform(post("/workflows/{id}/execute", workflowId)
                        .with(authentication(new UsernamePasswordAuthenticationToken(
                                user,
                                null,
                                List.of(new SimpleGrantedAuthority("ROLE_MEMBER"))
                        )))
                        .contentType("application/json")
                        .content("{\"input\":{},\"triggerType\":\"manual\"}"))
                .andExpect(status().isAccepted())
                .andExpect(jsonPath("$.data.status").value("failed"))
                .andExpect(jsonPath("$.data.error").value(validationError))
                .andExpect(jsonPath("$.message").value("Workflow execution failed"));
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
            return mock(WorkflowService.class);
        }

        @Bean
        @Primary
        WorkflowExecutionService workflowExecutionService() {
            return mock(WorkflowExecutionService.class);
        }
    }
}
