
package com.flowmind.backend.repository;

import com.flowmind.backend.model.Workflow;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface WorkflowRepository
        extends JpaRepository<Workflow, UUID> {

    List<Workflow> findByUserId(UUID userId);

    Optional<Workflow> findByIdAndUserId(
            UUID workflowId,
            UUID userId);

    long countByUserId(UUID userId);

    long countByUserIdAndStatus(
            UUID userId,
            Workflow.Status status);
}
