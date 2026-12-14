package com.flowmind.backend.controller;

import com.flowmind.backend.dto.ApiResponse;
import com.flowmind.backend.dto.UserDtos;
import com.flowmind.backend.service.AuthService;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/users")
@PreAuthorize("hasRole('ADMIN')")
public class UserAdminController {

    private final AuthService authService;

    public UserAdminController(AuthService authService) {
        this.authService = authService;
    }

    @GetMapping
    public ApiResponse<List<UserDtos.UserAdminResponse>> list() {
        return ApiResponse.success(authService.listUsers());
    }

    @PatchMapping("/{id}/role")
    public ApiResponse<UserDtos.UserAdminResponse> updateRole(
            @PathVariable UUID id,
            @RequestBody UserDtos.RoleUpdateRequest request
    ) {
        return ApiResponse.success(
                authService.updateUserRole(id, request.role()),
                "User role updated successfully"
        );
    }

    @DeleteMapping("/{id}")
    public ApiResponse<Void> delete(@PathVariable UUID id) {
        authService.deleteUser(id);
        return ApiResponse.success(null, "User deleted successfully");
    }
}
