package com.example.server.repository;

import com.example.server.model.TaskItem;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface TaskRepository extends JpaRepository<TaskItem, Long> {
    List<TaskItem> findByManagerIdOrderByIdDesc(Long managerId);
    List<TaskItem> findByEmployeeIdOrderByIdDesc(Long employeeId);
}
