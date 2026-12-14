package com.flowmind.backend.controller;

import com.flowmind.backend.dto.PlaygroundDtos;
import com.flowmind.backend.exception.GlobalExceptionHandler;
import com.flowmind.backend.model.User;
import com.flowmind.backend.service.PlaygroundService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.mock.web.MockHttpServletRequest;

import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

@ExtendWith(OutputCaptureExtension.class)
class PlaygroundControllerDiagnosticLoggingTest {

    @Test
    void logsSaveFailureStackTraceAndRequestIdWithoutLoggingExchangeContent(CapturedOutput output) {
        PlaygroundService playgroundService = mock(PlaygroundService.class);
        PlaygroundController controller = new PlaygroundController(playgroundService);
        UUID sessionId = UUID.randomUUID();
        User user = User.builder().id(UUID.randomUUID()).build();
        PlaygroundDtos.SaveExchangeRequest request = new PlaygroundDtos.SaveExchangeRequest(
                "private customer question",
                "private generated answer",
                List.of()
        );
        MockHttpServletRequest servletRequest = new MockHttpServletRequest() {
            @Override
            public String getRequestId() {
                return "request-123";
            }
        };
        servletRequest.setRequestURI("/api/playground/sessions/" + sessionId + "/exchanges");
        servletRequest.setMethod("POST");
        RuntimeException failure = new IllegalStateException("database failure");

        when(playgroundService.saveExchange(eq(sessionId), eq(user.getId()), any()))
                .thenThrow(failure);

        assertSame(failure, assertThrows(RuntimeException.class, () ->
                controller.saveExchange(sessionId, request, user, servletRequest)));

        var response = new GlobalExceptionHandler().handleGeneral(failure);
        assertEquals(500, response.getStatusCode().value());
        assertEquals("An unexpected error occurred", response.getBody().message());

        String logOutput = output.toString();
        assertTrue(logOutput.contains("POST /api/playground/sessions/{sessionId}/exchanges"));
        assertTrue(logOutput.contains("requestId=request-123"));
        assertTrue(logOutput.contains("java.lang.IllegalStateException: database failure"));
        assertTrue(logOutput.contains("PlaygroundController.saveExchange"));
        assertFalse(logOutput.contains("private customer question"));
        assertFalse(logOutput.contains("private generated answer"));
    }
}
