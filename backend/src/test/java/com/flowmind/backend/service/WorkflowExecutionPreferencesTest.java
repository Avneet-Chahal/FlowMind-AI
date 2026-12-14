package com.flowmind.backend.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.flowmind.backend.dto.ExecutionPreferencesDtos;
import com.flowmind.backend.model.User;
import com.flowmind.backend.model.Workflow;
import com.flowmind.backend.model.WorkflowExecution;
import com.flowmind.backend.repository.WorkflowExecutionRepository;
import com.sun.net.httpserver.HttpServer;
import org.junit.jupiter.api.Test;

import java.io.IOException;
import java.net.InetSocketAddress;
import java.net.URI;
import java.net.http.HttpClient;
import java.nio.charset.StandardCharsets;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicInteger;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class WorkflowExecutionPreferencesTest {

    @Test
    void disablingAutoRetryMakesOnlyTheInitialTransientHttpAttempt() throws Exception {
        AtomicInteger requests = new AtomicInteger();
        HttpServer server = startServer(requests, 503, "{}");
        try {
            UUID userId = UUID.randomUUID();
            WorkflowExecutionService service = service(
                    userId,
                    new ExecutionPreferencesDtos.PreferencesResponse(false, 60),
                    server
            );

            var result = service.execute(
                    workflow(userId, server),
                    userId,
                    Map.of(),
                    "manual",
                    ""
            );

            assertEquals("failed", result.status());
            assertEquals(1, requests.get());
            assertTrue(result.error().contains("status 503"));
        } finally {
            server.stop(0);
        }
    }

    @Test
    void enabledAutoRetryUsesNoMoreThanThreeRetries() throws Exception {
        AtomicInteger requests = new AtomicInteger();
        HttpServer server = startServer(requests, 503, "{}");
        try {
            UUID userId = UUID.randomUUID();
            WorkflowExecutionService service = service(
                    userId,
                    new ExecutionPreferencesDtos.PreferencesResponse(true, 60),
                    server
            );

            var result = service.execute(
                    workflow(userId, server),
                    userId,
                    Map.of(),
                    "manual",
                    ""
            );

            assertEquals("failed", result.status());
            assertEquals(4, requests.get());
        } finally {
            server.stop(0);
        }
    }

    @Test
    void workflowTimeoutIsAppliedToAnUpstreamRequest() throws Exception {
        AtomicInteger requests = new AtomicInteger();
        HttpServer server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        server.createContext("/action", exchange -> {
            requests.incrementAndGet();
            try {
                Thread.sleep(1500);
                byte[] body = "{}".getBytes(StandardCharsets.UTF_8);
                exchange.sendResponseHeaders(200, body.length);
                try (var responseBody = exchange.getResponseBody()) {
                    responseBody.write(body);
                }
            } catch (InterruptedException ex) {
                Thread.currentThread().interrupt();
            } catch (IOException ignored) {
                // The client is expected to close the request when its execution deadline expires.
            } finally {
                exchange.close();
            }
        });
        server.start();
        try {
            UUID userId = UUID.randomUUID();
            WorkflowExecutionService service = service(
                    userId,
                    new ExecutionPreferencesDtos.PreferencesResponse(false, 1),
                    server
            );

            var result = service.execute(
                    workflow(userId, server),
                    userId,
                    Map.of(),
                    "manual",
                    ""
            );

            assertEquals("failed", result.status());
            assertEquals(1, requests.get());
            assertTrue(result.error().contains("configured timeout of 1 seconds"));
        } finally {
            server.stop(0);
        }
    }

    private HttpServer startServer(
            AtomicInteger requests,
            int status,
            String responseBody
    ) throws IOException {
        HttpServer server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        server.createContext("/action", exchange -> {
            requests.incrementAndGet();
            byte[] body = responseBody.getBytes(StandardCharsets.UTF_8);
            exchange.sendResponseHeaders(status, body.length);
            try (var responseBodyStream = exchange.getResponseBody()) {
                responseBodyStream.write(body);
            }
        });
        server.start();
        return server;
    }

    private WorkflowExecutionService service(
            UUID userId,
            ExecutionPreferencesDtos.PreferencesResponse preferences,
            HttpServer server
    ) {
        WorkflowExecutionRepository repository = mock(WorkflowExecutionRepository.class);
        when(repository.save(any(WorkflowExecution.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));
        UserExecutionPreferencesService preferencesService =
                mock(UserExecutionPreferencesService.class);
        when(preferencesService.get(userId)).thenReturn(preferences);
        UrlSafetyValidator urlSafetyValidator = mock(UrlSafetyValidator.class);
        doNothing().when(urlSafetyValidator).validateExternalUrl(any(URI.class));
        ObjectMapper objectMapper = new ObjectMapper();
        return new WorkflowExecutionService(
                repository,
                new WorkflowDefinitionValidator(objectMapper),
                objectMapper,
                urlSafetyValidator,
                preferencesService,
                "http://127.0.0.1:" + server.getAddress().getPort(),
                5,
                5,
                3,
                0,
                HttpClient.newHttpClient()
        );
    }

    private Workflow workflow(UUID userId, HttpServer server) {
        User user = User.builder().id(userId).build();
        return Workflow.builder()
                .id(UUID.randomUUID())
                .user(user)
                .name("Execution preference test")
                .workflowDefinition("""
                        {"nodes":[
                          {"id":"trigger","type":"trigger"},
                          {"id":"request","type":"action","data":{
                            "url":"http://127.0.0.1:%d/action",
                            "method":"GET"
                          }},
                          {"id":"end","type":"end"}
                        ],"edges":[
                          {"source":"trigger","target":"request"},
                          {"source":"request","target":"end"}
                        ]}
                        """.formatted(server.getAddress().getPort()))
                .build();
    }
}
