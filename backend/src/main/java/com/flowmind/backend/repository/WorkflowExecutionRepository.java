package com.flowmind.backend.repository;

import com.flowmind.backend.model.WorkflowExecution;
import com.flowmind.backend.model.WorkflowNodeResult;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface WorkflowExecutionRepository extends JpaRepository<WorkflowExecution, UUID> {
    Page<WorkflowExecution> findByUserIdAndWorkflowId(UUID userId, UUID workflowId, Pageable pageable);
    Page<WorkflowExecution> findByUserId(UUID userId, Pageable pageable);
    Optional<WorkflowExecution> findByIdAndUserId(UUID executionId, UUID userId);
    boolean existsByWorkflowId(UUID workflowId);
    long countByUserId(UUID userId);
    long countByUserIdAndStatus(UUID userId, WorkflowExecution.Status status);
    List<WorkflowExecution> findByUserIdOrderByStartedAtDesc(UUID userId);
    @Query("""
            SELECT DISTINCT execution
            FROM WorkflowExecution execution
            LEFT JOIN FETCH execution.workflow
            LEFT JOIN FETCH execution.nodeResults node
            WHERE execution.user.id = :userId
              AND (execution.status = :executionStatus OR node.status = :nodeStatus)
            ORDER BY execution.startedAt DESC
            """)
    List<WorkflowExecution> findFailureCandidatesByUserId(
            @Param("userId") UUID userId,
            @Param("executionStatus") WorkflowExecution.Status executionStatus,
            @Param("nodeStatus") WorkflowNodeResult.Status nodeStatus
    );
    @EntityGraph(attributePaths = "workflow")
    List<WorkflowExecution> findByUserIdAndStartedAtGreaterThanEqualAndStartedAtLessThanOrderByStartedAtAsc(
            UUID userId,
            LocalDateTime startedAt,
            LocalDateTime before
    );
    List<WorkflowExecution> findByUserIdAndStartedAtGreaterThanEqualOrderByStartedAtAsc(
            UUID userId,
            LocalDateTime startedAt
    );
}
