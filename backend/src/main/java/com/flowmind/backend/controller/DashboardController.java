package com.flowmind.backend.controller;

import com.flowmind.backend.dto.ApiResponse;
import com.flowmind.backend.dto.DashboardDtos;
import com.flowmind.backend.model.User;
import com.flowmind.backend.service.DashboardService;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/dashboard")
public class DashboardController {

    private final DashboardService dashboardService;

    public DashboardController(DashboardService dashboardService) {
        this.dashboardService = dashboardService;
    }

    @GetMapping("/overview")
    public ApiResponse<DashboardDtos.OverviewDto> overview(
            @AuthenticationPrincipal User user
    ) {
        return ApiResponse.success(dashboardService.getOverview(user.getId()));
    }

    @GetMapping("/workflows/recent")
    public ApiResponse<List<DashboardDtos.WorkflowActivityDto>> recentWorkflows(
            @AuthenticationPrincipal User user
    ) {
        return ApiResponse.success(dashboardService.getRecentWorkflows(user.getId()));
    }

    @GetMapping("/analytics")
    public ApiResponse<List<DashboardDtos.ExecutionDataPointDto>> analytics(
            @RequestParam(name = "range", defaultValue = "30d") String range,
            @AuthenticationPrincipal User user
    ) {
        return ApiResponse.success(
                dashboardService.getExecutionAnalytics(user.getId(), range));
    }

    @GetMapping("/analytics/summary")
    public ApiResponse<DashboardDtos.AnalyticsSummaryDto> analyticsSummary(
            @RequestParam(name = "range", defaultValue = "7d") String range,
            @AuthenticationPrincipal User user
    ) {
        return ApiResponse.success(dashboardService.getAnalyticsSummary(user.getId(), range));
    }

    @GetMapping("/activity")
    public ApiResponse<List<DashboardDtos.ActivityEventDto>> activity(
            @AuthenticationPrincipal User user
    ) {
        return ApiResponse.success(dashboardService.getRecentActivity(user.getId()));
    }

    @GetMapping("/incidents")
    public ApiResponse<List<DashboardDtos.IncidentDto>> incidents(
            @AuthenticationPrincipal User user
    ) {
        return ApiResponse.success(dashboardService.getRecentIncidents(user.getId()));
    }

    @GetMapping("/executions/{id}")
    public ApiResponse<DashboardDtos.ExecutionMonitoringDto> execution(
            @PathVariable UUID id,
            @AuthenticationPrincipal User user
    ) {
        return ApiResponse.success(dashboardService.getExecution(id, user.getId()));
    }
}

