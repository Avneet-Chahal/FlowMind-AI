package com.flowmind.backend.controller;

import com.flowmind.backend.dto.ApiResponse;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
public class HealthController {

    @GetMapping("/health")
    public ApiResponse<Map<String, String>> health() {
        return ApiResponse.success(
                Map.of(
                        "service", "flowmind-backend",
                        "status", "running",
                        "version", "0.1.0"
                ),
                "FlowMind AI Backend is running"
        );
    }
}

