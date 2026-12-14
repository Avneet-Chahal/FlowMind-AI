package com.flowmind.backend.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

public final class ExecutionPreferencesDtos {

    private ExecutionPreferencesDtos() {}

    public record PreferencesResponse(
            boolean autoRetry,
            int defaultTimeoutSeconds
    ) {}

    public record UpdatePreferencesRequest(
            @NotNull(message = "autoRetry is required")
            Boolean autoRetry,

            @NotNull(message = "defaultTimeoutSeconds is required")
            @Min(value = 30, message = "Timeout must be between 30 and 300 seconds")
            @Max(value = 300, message = "Timeout must be between 30 and 300 seconds")
            Integer defaultTimeoutSeconds
    ) {}
}
