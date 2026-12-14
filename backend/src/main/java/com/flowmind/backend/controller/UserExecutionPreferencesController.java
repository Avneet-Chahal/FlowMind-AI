package com.flowmind.backend.controller;

import com.flowmind.backend.dto.ApiResponse;
import com.flowmind.backend.dto.ExecutionPreferencesDtos;
import com.flowmind.backend.model.User;
import com.flowmind.backend.service.UserExecutionPreferencesService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

@RestController
@RequestMapping("/settings/preferences")
@RequiredArgsConstructor
public class UserExecutionPreferencesController {

    private final UserExecutionPreferencesService preferencesService;

    @GetMapping
    public ApiResponse<ExecutionPreferencesDtos.PreferencesResponse> get(
            @AuthenticationPrincipal User user
    ) {
        return ApiResponse.success(preferencesService.get(user.getId()));
    }

    @PutMapping
    public ApiResponse<ExecutionPreferencesDtos.PreferencesResponse> update(
            @Valid @RequestBody ExecutionPreferencesDtos.UpdatePreferencesRequest request,
            @AuthenticationPrincipal User user
    ) {
        return ApiResponse.success(preferencesService.update(user.getId(), request));
    }
}
