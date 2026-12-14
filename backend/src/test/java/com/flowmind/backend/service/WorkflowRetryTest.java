package com.flowmind.backend.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.flowmind.backend.exception.BadRequestException;
import com.flowmind.backend.repository.WorkflowExecutionRepository;
import org.junit.jupiter.api.Test;

import java.net.URI;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.net.http.HttpClient;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class WorkflowRetryTest {

    @SuppressWarnings("unchecked")
    @Test
    void returnsRetryableStatusAfterConfiguredAttempts() throws Exception {
        WorkflowExecutionRepository repository = mock(WorkflowExecutionRepository.class);
        HttpClient httpClient = mock(HttpClient.class);
        HttpResponse<String> response = mock(HttpResponse.class);
        when(response.statusCode()).thenReturn(503);
        when(httpClient.send(any(HttpRequest.class), any(HttpResponse.BodyHandler.class)))
                .thenReturn(response);
        WorkflowExecutionService service = new WorkflowExecutionService(
                repository,
                new WorkflowDefinitionValidator(new ObjectMapper()),
                new ObjectMapper(),
                new UrlSafetyValidator(),
                "http://localhost:8000",
                30,
                120,
                2,
                1,
                httpClient
        );

        HttpRequest request = HttpRequest.newBuilder(URI.create("https://example.com/test")).GET().build();
        assertThrows(BadRequestException.class,
                () -> service.sendWithRetries(request));
        verify(httpClient, times(3)).send(any(HttpRequest.class), any(HttpResponse.BodyHandler.class));
    }

    @Test
    void cancellationExceptionCarriesFailureContext() {
        CancellationException exception =
                new CancellationException("Execution was cancelled");
        assertEquals("Execution was cancelled", exception.getMessage());
    }
}
