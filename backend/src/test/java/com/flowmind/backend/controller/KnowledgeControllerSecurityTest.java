package com.flowmind.backend.controller;

import com.flowmind.backend.config.CorsConfig;
import com.flowmind.backend.config.SecurityConfig;
import com.flowmind.backend.model.User;
import com.flowmind.backend.repository.UserRepository;
import com.flowmind.backend.security.JwtAuthenticationFilter;
import com.flowmind.backend.security.JwtUtils;
import com.flowmind.backend.service.KnowledgeService;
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
import static org.mockito.Mockito.verify;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.authentication;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(KnowledgeController.class)
@Import({
        SecurityConfig.class,
        CorsConfig.class,
        JwtAuthenticationFilter.class,
        KnowledgeControllerSecurityTest.MockDependencies.class
})
class KnowledgeControllerSecurityTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private KnowledgeService knowledgeService;

    @Test
    void knowledgeEndpointsRequireAuthentication() throws Exception {
        mockMvc.perform(get("/knowledge-bases"))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(get("/knowledge-bases/{id}/documents", UUID.randomUUID())
                        .header("Authorization", "Bearer test"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void documentOperationsUseAuthenticatedUserAndBearerToken() throws Exception {
        UUID userId = UUID.randomUUID();
        UUID baseId = UUID.randomUUID();
        UUID documentId = UUID.randomUUID();
        User user = User.builder()
                .id(userId)
                .role(User.Role.MEMBER)
                .build();
        var principal = authentication(new UsernamePasswordAuthenticationToken(
                user,
                null,
                List.of(new SimpleGrantedAuthority("ROLE_MEMBER"))
        ));

        mockMvc.perform(get("/knowledge-bases/{baseId}/documents", baseId)
                        .with(principal)
                        .header("Authorization", "Bearer test"))
                .andExpect(status().isOk());
        mockMvc.perform(delete("/knowledge-bases/{baseId}/documents/{documentId}",
                        baseId, documentId)
                        .with(principal)
                        .header("Authorization", "Bearer test"))
                .andExpect(status().isOk());
        mockMvc.perform(post("/knowledge-bases/{baseId}/documents/{documentId}/reindex",
                        baseId, documentId)
                        .with(principal)
                        .header("Authorization", "Bearer test"))
                .andExpect(status().isOk());

        verify(knowledgeService).listDocuments(baseId, userId, "Bearer test");
        verify(knowledgeService).deleteDocument(
                baseId, documentId, userId, "Bearer test");
        verify(knowledgeService).reindexDocument(
                baseId, documentId, userId, "Bearer test");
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
        KnowledgeService knowledgeService() {
            return mock(KnowledgeService.class);
        }
    }
}
