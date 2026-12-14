package com.flowmind.backend.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.flowmind.backend.dto.DashboardDtos;
import com.flowmind.backend.exception.ResourceNotFoundException;
import com.flowmind.backend.model.AiAgent;
import com.flowmind.backend.model.User;
import com.flowmind.backend.model.Workflow;
import com.flowmind.backend.model.WorkflowExecution;
import com.flowmind.backend.model.WorkflowNodeResult;
import com.flowmind.backend.repository.AiAgentRepository;
import com.flowmind.backend.repository.KnowledgeDocumentRepository;
import com.flowmind.backend.repository.WorkflowExecutionRepository;
import com.flowmind.backend.repository.WorkflowRepository;
import org.junit.jupiter.api.Test;

import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentCaptor.forClass;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class DashboardServiceTest {

    @Test
    void analyticsSummaryAggregatesPersistedExecutionsWithinSelectedRange() {
        UUID userId = UUID.randomUUID();
        Workflow workflow = Workflow.builder()
                .id(UUID.randomUUID())
                .name("Document summary")
                .build();
        LocalDateTime now = LocalDateTime.now();
        List<WorkflowExecution> executions = List.of(
                analyticsExecution(userId, workflow, WorkflowExecution.Status.COMPLETED,
                        "manual", now.minusMinutes(1), now.minusMinutes(1).plusSeconds(2)),
                analyticsExecution(userId, workflow, WorkflowExecution.Status.FAILED,
                        "webhook", now.minusMinutes(2), now.minusMinutes(2).plusSeconds(4)),
                analyticsExecution(userId, workflow, WorkflowExecution.Status.CANCELLED,
                        "manual", now.minusMinutes(3), now.minusMinutes(3).plusSeconds(8)),
                analyticsExecution(userId, workflow, WorkflowExecution.Status.RUNNING,
                        null, now.minusMinutes(4), null)
        );
        WorkflowExecutionRepository executionRepository = mock(WorkflowExecutionRepository.class);
        when(executionRepository
                .findByUserIdAndStartedAtGreaterThanEqualAndStartedAtLessThanOrderByStartedAtAsc(
                        eq(userId),
                        any(LocalDateTime.class),
                        any(LocalDateTime.class)
                )).thenReturn(executions);
        DashboardService service = new DashboardService(
                mock(WorkflowRepository.class),
                executionRepository,
                mock(AiAgentRepository.class),
                mock(KnowledgeDocumentRepository.class),
                new ObjectMapper()
        );

        DashboardDtos.AnalyticsSummaryDto result = service.getAnalyticsSummary(userId, "7d");

        assertEquals(4, result.totalExecutions());
        assertEquals(1, result.successfulExecutions());
        assertEquals(1, result.failedExecutions());
        assertEquals(50.0, result.successRate());
        assertEquals(4667L, result.averageDurationMs());
        assertEquals(3, result.durationSamples());
        assertEquals(8, result.timeline().size());
        assertEquals(4, result.timeline().stream().mapToLong(
                DashboardDtos.AnalyticsTimePointDto::total).sum());
        assertEquals(2, result.timeline().stream().mapToLong(
                DashboardDtos.AnalyticsTimePointDto::other).sum());
        assertEquals(3, result.triggerDistribution().size());
        assertEquals("manual", result.triggerDistribution().get(0).triggerType());
        assertEquals(2, result.triggerDistribution().get(0).executions());
        assertEquals(1, result.topWorkflows().size());
        assertEquals("mixed", result.topWorkflows().get(0).triggerType());
        assertEquals(4, result.topWorkflows().get(0).executions());
        assertEquals(4667L, result.topWorkflows().get(0).averageDurationMs());

        var from = forClass(LocalDateTime.class);
        var to = forClass(LocalDateTime.class);
        verify(executionRepository)
                .findByUserIdAndStartedAtGreaterThanEqualAndStartedAtLessThanOrderByStartedAtAsc(
                        eq(userId),
                        from.capture(),
                        to.capture()
                );
        assertEquals(Duration.ofDays(7), Duration.between(from.getValue(), to.getValue()));
    }

    @Test
    void analyticsSummaryReturnsHonestEmptyStateAndRollingHourlyBuckets() {
        UUID userId = UUID.randomUUID();
        WorkflowExecutionRepository executionRepository = mock(WorkflowExecutionRepository.class);
        when(executionRepository
                .findByUserIdAndStartedAtGreaterThanEqualAndStartedAtLessThanOrderByStartedAtAsc(
                        eq(userId),
                        any(LocalDateTime.class),
                        any(LocalDateTime.class)
                )).thenReturn(List.of());
        DashboardService service = new DashboardService(
                mock(WorkflowRepository.class),
                executionRepository,
                mock(AiAgentRepository.class),
                mock(KnowledgeDocumentRepository.class),
                new ObjectMapper()
        );

        DashboardDtos.AnalyticsSummaryDto result = service.getAnalyticsSummary(userId, "24h");

        assertEquals(0, result.totalExecutions());
        assertNull(result.successRate());
        assertNull(result.averageDurationMs());
        assertTrue(result.triggerDistribution().isEmpty());
        assertTrue(result.topWorkflows().isEmpty());
        assertEquals(24, result.timeline().size());
        assertTrue(result.timeline().stream().allMatch(point -> point.total() == 0));

        var from = forClass(LocalDateTime.class);
        var to = forClass(LocalDateTime.class);
        verify(executionRepository)
                .findByUserIdAndStartedAtGreaterThanEqualAndStartedAtLessThanOrderByStartedAtAsc(
                        eq(userId),
                        from.capture(),
                        to.capture()
                );
        assertEquals(24, Duration.between(from.getValue(), to.getValue()).toHours());
    }

    @Test
    void analyticsSummaryRejectsUnsupportedTimeRanges() {
        DashboardService service = new DashboardService(
                mock(WorkflowRepository.class),
                mock(WorkflowExecutionRepository.class),
                mock(AiAgentRepository.class),
                mock(KnowledgeDocumentRepository.class),
                new ObjectMapper()
        );

        assertThrows(
                com.flowmind.backend.exception.BadRequestException.class,
                () -> service.getAnalyticsSummary(UUID.randomUUID(), "all")
        );
    }

    @Test
    void analyticsRankingUsesExecutionCountsAndReturnsOnlyTopFive() {
        UUID userId = UUID.randomUUID();
        LocalDateTime now = LocalDateTime.now();
        List<WorkflowExecution> executions = new ArrayList<>();
        for (int executionCount = 1; executionCount <= 6; executionCount++) {
            Workflow workflow = Workflow.builder()
                    .id(UUID.randomUUID())
                    .name("Workflow " + executionCount)
                    .build();
            for (int index = 0; index < executionCount; index++) {
                LocalDateTime startedAt = now.minusMinutes(executions.size() + 1L);
                executions.add(analyticsExecution(
                        userId,
                        workflow,
                        WorkflowExecution.Status.COMPLETED,
                        "manual",
                        startedAt,
                        startedAt.plusSeconds(1)
                ));
            }
        }
        WorkflowExecutionRepository executionRepository = mock(WorkflowExecutionRepository.class);
        when(executionRepository
                .findByUserIdAndStartedAtGreaterThanEqualAndStartedAtLessThanOrderByStartedAtAsc(
                        eq(userId),
                        any(LocalDateTime.class),
                        any(LocalDateTime.class)
                )).thenReturn(executions);
        DashboardService service = new DashboardService(
                mock(WorkflowRepository.class),
                executionRepository,
                mock(AiAgentRepository.class),
                mock(KnowledgeDocumentRepository.class),
                new ObjectMapper()
        );

        DashboardDtos.AnalyticsSummaryDto result = service.getAnalyticsSummary(userId, "30d");

        assertEquals(5, result.topWorkflows().size());
        assertEquals(
                List.of("Workflow 6", "Workflow 5", "Workflow 4", "Workflow 3", "Workflow 2"),
                result.topWorkflows().stream().map(DashboardDtos.WorkflowRankingDto::name).toList()
        );
        assertEquals(
                List.of(6L, 5L, 4L, 3L, 2L),
                result.topWorkflows().stream()
                        .map(DashboardDtos.WorkflowRankingDto::executions)
                        .toList()
        );
    }

    @Test
    void dashboardOverviewCountsRegisteredActiveAgentsForTheUser() {
        UUID userId = UUID.randomUUID();
        AiAgentRepository aiAgentRepository = mock(AiAgentRepository.class);
        when(aiAgentRepository.countByUserIdAndStatus(userId, AiAgent.Status.ACTIVE))
                .thenReturn(1L);
        DashboardService service = new DashboardService(
                mock(WorkflowRepository.class),
                mock(WorkflowExecutionRepository.class),
                aiAgentRepository,
                mock(KnowledgeDocumentRepository.class),
                new ObjectMapper()
        );

        DashboardDtos.OverviewDto overview = service.getOverview(userId);

        assertEquals(1, overview.activeAgents());
        verify(aiAgentRepository).countByUserIdAndStatus(userId, AiAgent.Status.ACTIVE);
    }

    @Test
    void dashboardOverviewUsesDistinctLogicalDocumentCount() {
        UUID userId = UUID.randomUUID();
        KnowledgeDocumentRepository knowledgeDocumentRepository =
                mock(KnowledgeDocumentRepository.class);
        when(knowledgeDocumentRepository.countDistinctLogicalDocumentsByUserId(userId))
                .thenReturn(2L);
        DashboardService service = new DashboardService(
                mock(WorkflowRepository.class),
                mock(WorkflowExecutionRepository.class),
                mock(AiAgentRepository.class),
                knowledgeDocumentRepository,
                new ObjectMapper()
        );

        DashboardDtos.OverviewDto overview = service.getOverview(userId);

        assertEquals(2, overview.totalDocuments());
        verify(knowledgeDocumentRepository).countDistinctLogicalDocumentsByUserId(userId);
    }

    @Test
    void executionAnalyticsReturnsThirtyDaysOfPersistedSuccessAndFailureCounts() {
        UUID userId = UUID.randomUUID();
        Workflow workflow = Workflow.builder()
                .id(UUID.randomUUID())
                .name("Daily report")
                .build();
        LocalDateTime today = LocalDate.now().atStartOfDay();
        List<WorkflowExecution> executions = List.of(
                analyticsExecution(
                        userId,
                        workflow,
                        WorkflowExecution.Status.COMPLETED,
                        "manual",
                        today.minusDays(2).plusHours(8),
                        today.minusDays(2).plusHours(8).plusSeconds(3)
                ),
                analyticsExecution(
                        userId,
                        workflow,
                        WorkflowExecution.Status.FAILED,
                        "manual",
                        today.minusDays(1).plusHours(9),
                        today.minusDays(1).plusHours(9).plusSeconds(2)
                ),
                analyticsExecution(
                        userId,
                        workflow,
                        WorkflowExecution.Status.CANCELLED,
                        "manual",
                        today.plusHours(10),
                        today.plusHours(10).plusSeconds(1)
                )
        );
        WorkflowExecutionRepository executionRepository = mock(WorkflowExecutionRepository.class);
        when(executionRepository
                .findByUserIdAndStartedAtGreaterThanEqualAndStartedAtLessThanOrderByStartedAtAsc(
                eq(userId),
                any(LocalDateTime.class),
                any(LocalDateTime.class)
        )).thenReturn(executions);
        DashboardService service = new DashboardService(
                mock(WorkflowRepository.class),
                executionRepository,
                mock(AiAgentRepository.class),
                mock(KnowledgeDocumentRepository.class),
                new ObjectMapper()
        );

        List<DashboardDtos.ExecutionDataPointDto> result =
                service.getExecutionAnalytics(userId, "30d");

        assertEquals(30, result.size());
        assertEquals(1, result.get(27).successful());
        assertEquals(0, result.get(27).failed());
        assertEquals(1, result.get(28).failed());
        assertEquals(0, result.get(28).successful());
        assertEquals(0, result.get(29).total());
        var from = forClass(LocalDateTime.class);
        var before = forClass(LocalDateTime.class);
        verify(executionRepository)
                .findByUserIdAndStartedAtGreaterThanEqualAndStartedAtLessThanOrderByStartedAtAsc(
                        eq(userId),
                        from.capture(),
                        before.capture()
                );
        assertEquals(today.minusDays(29), from.getValue());
        assertEquals(today.plusDays(1), before.getValue());
    }

    @Test
    void executionAnalyticsUsesSelectedSevenDayRangeAndAggregatesBothOutcomes() {
        UUID userId = UUID.randomUUID();
        Workflow workflow = Workflow.builder()
                .id(UUID.randomUUID())
                .name("Daily report")
                .build();
        LocalDate today = LocalDate.now();
        LocalDateTime todayNoon = today.atTime(12, 0);
        List<WorkflowExecution> executions = List.of(
                analyticsExecution(
                        userId,
                        workflow,
                        WorkflowExecution.Status.FAILED,
                        "manual",
                        today.minusDays(6).atTime(8, 0),
                        today.minusDays(6).atTime(8, 0).plusSeconds(3)
                ),
                analyticsExecution(
                        userId,
                        workflow,
                        WorkflowExecution.Status.COMPLETED,
                        "manual",
                        todayNoon,
                        todayNoon.plusSeconds(3)
                ),
                analyticsExecution(
                        userId,
                        workflow,
                        WorkflowExecution.Status.FAILED,
                        "manual",
                        today.minusDays(7).atTime(9, 0),
                        today.minusDays(7).atTime(9, 0).plusSeconds(3)
                )
        );
        WorkflowExecutionRepository executionRepository = mock(WorkflowExecutionRepository.class);
        when(executionRepository
                .findByUserIdAndStartedAtGreaterThanEqualAndStartedAtLessThanOrderByStartedAtAsc(
                        eq(userId),
                        any(LocalDateTime.class),
                        any(LocalDateTime.class)
                )).thenReturn(executions);
        DashboardService service = new DashboardService(
                mock(WorkflowRepository.class),
                executionRepository,
                mock(AiAgentRepository.class),
                mock(KnowledgeDocumentRepository.class),
                new ObjectMapper()
        );

        List<DashboardDtos.ExecutionDataPointDto> result =
                service.getExecutionAnalytics(userId, "7d");

        assertEquals(7, result.size());
        assertEquals(today.minusDays(6).toString(), result.get(0).date());
        assertEquals(1, result.get(0).failed());
        assertEquals(today.toString(), result.get(6).date());
        assertEquals(1, result.get(6).successful());
        assertEquals(0, result.get(6).failed());

        var from = forClass(LocalDateTime.class);
        var before = forClass(LocalDateTime.class);
        verify(executionRepository)
                .findByUserIdAndStartedAtGreaterThanEqualAndStartedAtLessThanOrderByStartedAtAsc(
                        eq(userId),
                        from.capture(),
                        before.capture()
                );
        assertEquals(today.minusDays(6).atStartOfDay(), from.getValue());
        assertEquals(today.plusDays(1).atStartOfDay(), before.getValue());
        assertThrows(
                com.flowmind.backend.exception.BadRequestException.class,
                () -> service.getExecutionAnalytics(userId, "24h")
        );
    }

    @Test
    void buildsRealOverviewAndRecentActivity() {
        UUID userId = UUID.randomUUID();
        UUID workflowId = UUID.randomUUID();
        Workflow workflow = Workflow.builder()
                .id(workflowId)
                .name("Daily report")
                .build();
        LocalDateTime started = LocalDateTime.parse("2026-11-23T10:00:00");
        WorkflowExecution execution = WorkflowExecution.builder()
                .id(UUID.randomUUID())
                .workflow(workflow)
                .user(User.builder().id(userId).build())
                .status(WorkflowExecution.Status.COMPLETED)
                .startedAt(started)
                .finishedAt(started.plusSeconds(3))
                .build();

        WorkflowRepository workflowRepository = mock(WorkflowRepository.class);
        WorkflowExecutionRepository executionRepository = mock(WorkflowExecutionRepository.class);
        AiAgentRepository aiAgentRepository = mock(AiAgentRepository.class);
        when(workflowRepository.countByUserId(userId)).thenReturn(1L);
        when(executionRepository.countByUserIdAndStatus(
                userId, WorkflowExecution.Status.COMPLETED)).thenReturn(1L);
        when(aiAgentRepository.countByUserIdAndStatus(userId, AiAgent.Status.ACTIVE))
                .thenReturn(1L);
        when(executionRepository.findByUserIdOrderByStartedAtDesc(userId))
                .thenReturn(List.of(execution));

        DashboardService service = new DashboardService(
                workflowRepository,
                executionRepository,
                aiAgentRepository,
                mock(KnowledgeDocumentRepository.class),
                new ObjectMapper()
        );

        DashboardDtos.OverviewDto overview = service.getOverview(userId);
        assertEquals(1, overview.totalWorkflows());
        assertEquals(1, overview.activeAgents());
        assertEquals(1, overview.successfulExecutions());
        verify(aiAgentRepository).countByUserIdAndStatus(userId, AiAgent.Status.ACTIVE);

        List<DashboardDtos.WorkflowActivityDto> recent =
                service.getRecentWorkflows(userId);
        assertEquals(1, recent.size());
        assertEquals("completed", recent.get(0).status());
        assertEquals(3000L, recent.get(0).duration());
        assertEquals(1, recent.get(0).executionCount());

        List<DashboardDtos.ActivityEventDto> activity =
                service.getRecentActivity(userId);
        assertEquals(1, activity.size());
        assertEquals("workflow_completed", activity.get(0).type());
    }

    @Test
    void monitoringReturnsOwnedExecutionNodeLogs() {
        UUID userId = UUID.randomUUID();
        UUID executionId = UUID.randomUUID();
        Workflow workflow = Workflow.builder()
                .id(UUID.randomUUID())
                .name("Approval")
                .build();
        LocalDateTime started = LocalDateTime.parse("2026-11-23T11:00:00");
        WorkflowExecution execution = WorkflowExecution.builder()
                .id(executionId)
                .workflow(workflow)
                .user(User.builder().id(userId).build())
                .status(WorkflowExecution.Status.FAILED)
                .triggerType("manual")
                .startedAt(started)
                .finishedAt(started.plusSeconds(2))
                .error("Action failed")
                .build();
        WorkflowNodeResult node = WorkflowNodeResult.builder()
                .id(UUID.randomUUID())
                .execution(execution)
                .nodeId("http-action")
                .nodeType("action")
                .sequenceIndex(0)
                .status(WorkflowNodeResult.Status.FAILED)
                .startedAt(started)
                .finishedAt(started.plusNanos(500_000_000))
                .input("{\"approved\":true}")
                .output("{\"attempt\":1}")
                .error("HTTP 503")
                .build();
        execution.setNodeResults(List.of(node));

        WorkflowExecutionRepository executionRepository =
                mock(WorkflowExecutionRepository.class);
        when(executionRepository.findByIdAndUserId(executionId, userId))
                .thenReturn(Optional.of(execution));

        DashboardService service = new DashboardService(
                mock(WorkflowRepository.class),
                executionRepository,
                mock(AiAgentRepository.class),
                mock(KnowledgeDocumentRepository.class),
                new ObjectMapper()
        );

        DashboardDtos.ExecutionMonitoringDto result =
                service.getExecution(executionId, userId);

        assertEquals("failed", result.status());
        assertEquals(2000L, result.duration());
        assertEquals(1, result.logs().size());
        assertEquals("http-action", result.logs().get(0).nodeId());
        assertEquals("error", result.logs().get(0).level());
        assertEquals("HTTP 503", result.logs().get(0).error());
        assertTrue(result.logs().get(0).input() instanceof java.util.Map);
    }

    @Test
    void incidentsUsePersistedFailedNodeDetailsWithoutInventingSeverity() {
        UUID userId = UUID.randomUUID();
        UUID executionId = UUID.randomUUID();
        UUID workflowId = UUID.randomUUID();
        LocalDateTime started = LocalDateTime.parse("2026-11-23T12:00:00");
        Workflow workflow = Workflow.builder()
                .id(workflowId)
                .name("Document approval")
                .build();
        WorkflowExecution execution = WorkflowExecution.builder()
                .id(executionId)
                .workflow(workflow)
                .user(User.builder().id(userId).build())
                .status(WorkflowExecution.Status.COMPLETED)
                .startedAt(started)
                .error("Execution-level diagnostic")
                .build();
        WorkflowNodeResult failedNode = WorkflowNodeResult.builder()
                .id(UUID.randomUUID())
                .execution(execution)
                .nodeId("review")
                .nodeType("ai_agent")
                .sequenceIndex(0)
                .status(WorkflowNodeResult.Status.FAILED)
                .startedAt(started)
                .finishedAt(started.plusSeconds(2))
                .error("Provider returned HTTP 503")
                .build();
        WorkflowNodeResult newerFailedNode = WorkflowNodeResult.builder()
                .id(UUID.randomUUID())
                .execution(execution)
                .nodeId("persist-result")
                .nodeType("action")
                .sequenceIndex(1)
                .status(WorkflowNodeResult.Status.FAILED)
                .startedAt(started.plusSeconds(3))
                .finishedAt(started.plusSeconds(4))
                .error("Persistence failed")
                .build();
        execution.setNodeResults(List.of(failedNode, newerFailedNode));

        WorkflowExecutionRepository executionRepository =
                mock(WorkflowExecutionRepository.class);
        when(executionRepository.findFailureCandidatesByUserId(
                userId,
                WorkflowExecution.Status.FAILED,
                WorkflowNodeResult.Status.FAILED
        )).thenReturn(List.of(execution));
        DashboardService service = new DashboardService(
                mock(WorkflowRepository.class),
                executionRepository,
                mock(AiAgentRepository.class),
                mock(KnowledgeDocumentRepository.class),
                new ObjectMapper()
        );

        List<DashboardDtos.IncidentDto> result = service.getRecentIncidents(userId);

        assertEquals(2, result.size());
        assertEquals(newerFailedNode.getId().toString(), result.get(0).id());
        DashboardDtos.IncidentDto incident = result.get(1);
        assertEquals(failedNode.getId().toString(), incident.id());
        assertEquals(executionId.toString(), incident.executionId());
        assertEquals(workflowId.toString(), incident.workflowId());
        assertEquals("Document approval", incident.workflowName());
        assertEquals("review", incident.nodeId());
        assertEquals("ai_agent", incident.nodeType());
        assertEquals("failed", incident.status());
        assertNull(incident.severity());
        assertEquals(started.plusSeconds(2), incident.timestamp());
        assertEquals("Provider returned HTTP 503", incident.error());
    }

    @Test
    void incidentsIncludeExecutionFailureWhenNoNodeFailureWasPersisted() {
        UUID userId = UUID.randomUUID();
        UUID executionId = UUID.randomUUID();
        LocalDateTime started = LocalDateTime.parse("2026-11-23T13:00:00");
        WorkflowExecution execution = WorkflowExecution.builder()
                .id(executionId)
                .workflow(Workflow.builder()
                        .id(UUID.randomUUID())
                        .name("Workflow")
                        .build())
                .user(User.builder().id(userId).build())
                .status(WorkflowExecution.Status.FAILED)
                .startedAt(started)
                .finishedAt(started.plusSeconds(1))
                .error("Workflow could not start")
                .nodeResults(List.of())
                .build();
        WorkflowExecutionRepository executionRepository =
                mock(WorkflowExecutionRepository.class);
        when(executionRepository.findFailureCandidatesByUserId(
                userId,
                WorkflowExecution.Status.FAILED,
                WorkflowNodeResult.Status.FAILED
        )).thenReturn(List.of(execution));
        DashboardService service = new DashboardService(
                mock(WorkflowRepository.class),
                executionRepository,
                mock(AiAgentRepository.class),
                mock(KnowledgeDocumentRepository.class),
                new ObjectMapper()
        );

        List<DashboardDtos.IncidentDto> result = service.getRecentIncidents(userId);

        assertEquals(1, result.size());
        assertEquals("execution:" + executionId, result.get(0).id());
        assertNull(result.get(0).nodeId());
        assertNull(result.get(0).nodeType());
        assertEquals("failed", result.get(0).status());
        assertEquals(started.plusSeconds(1), result.get(0).timestamp());
        assertEquals("Workflow could not start", result.get(0).error());
    }

    @Test
    void incidentsReturnEmptyWhenNoPersistedFailuresExist() {
        UUID userId = UUID.randomUUID();
        WorkflowExecutionRepository executionRepository =
                mock(WorkflowExecutionRepository.class);
        when(executionRepository.findFailureCandidatesByUserId(
                userId,
                WorkflowExecution.Status.FAILED,
                WorkflowNodeResult.Status.FAILED
        )).thenReturn(List.of());
        DashboardService service = new DashboardService(
                mock(WorkflowRepository.class),
                executionRepository,
                mock(AiAgentRepository.class),
                mock(KnowledgeDocumentRepository.class),
                new ObjectMapper()
        );

        assertTrue(service.getRecentIncidents(userId).isEmpty());
    }

    @Test
    void monitoringRejectsExecutionOwnedByAnotherUser() {
        UUID executionId = UUID.randomUUID();
        UUID userId = UUID.randomUUID();
        WorkflowExecutionRepository executionRepository =
                mock(WorkflowExecutionRepository.class);
        when(executionRepository.findByIdAndUserId(executionId, userId))
                .thenReturn(Optional.empty());

        DashboardService service = new DashboardService(
                mock(WorkflowRepository.class),
                executionRepository,
                mock(AiAgentRepository.class),
                mock(KnowledgeDocumentRepository.class),
                new ObjectMapper()
        );

        assertThrows(ResourceNotFoundException.class,
                () -> service.getExecution(executionId, userId));
    }

    private WorkflowExecution analyticsExecution(
            UUID userId,
            Workflow workflow,
            WorkflowExecution.Status status,
            String triggerType,
            LocalDateTime startedAt,
            LocalDateTime finishedAt
    ) {
        return WorkflowExecution.builder()
                .id(UUID.randomUUID())
                .workflow(workflow)
                .user(User.builder().id(userId).build())
                .status(status)
                .triggerType(triggerType)
                .startedAt(startedAt)
                .finishedAt(finishedAt)
                .build();
    }
}
