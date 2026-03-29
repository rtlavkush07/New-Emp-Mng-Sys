package com.example.server.service;

import com.example.server.dto.TaskAssignRequest;
import com.example.server.model.Role;
import com.example.server.model.TaskItem;
import com.example.server.model.TaskStatus;
import com.example.server.model.User;
import com.example.server.repository.TaskRepository;
import com.example.server.repository.UserRepository;
import java.util.List;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

@Service
public class TaskService {

    @Autowired
    private TaskRepository taskRepository;

    @Autowired
    private UserRepository userRepository;

    public TaskItem assignTask(TaskAssignRequest request) {
        User manager = userRepository.findById(request.getManagerId())
                .orElseThrow(() -> new RuntimeException("Manager not found"));

        if (manager.getRole() != Role.MANAGER) {
            throw new RuntimeException("Selected user is not a manager");
        }

        User employee = userRepository
                .findFirstByEmpIdIgnoreCaseOrUsernameIgnoreCaseOrEmailIgnoreCase(
                        request.getEmployeeIdentifier(),
                        request.getEmployeeIdentifier(),
                        request.getEmployeeIdentifier())
                .orElseThrow(() -> new RuntimeException("Employee not found"));

        if (employee.getRole() != Role.EMPLOYEE) {
            throw new RuntimeException("Task can only be assigned to employees");
        }

        TaskItem task = new TaskItem();
        task.setManagerId(manager.getId());
        task.setManagerName(manager.getFirstName() + " " + manager.getLastName());
        task.setEmployeeId(employee.getId());
        task.setEmployeeName(employee.getFirstName() + " " + employee.getLastName());
        task.setEmployeeEmpId(employee.getEmpId());
        task.setTitle(request.getTitle());
        task.setDescription(request.getDescription());
        task.setStatus(TaskStatus.PENDING);

        return taskRepository.save(task);
    }

    public List<TaskItem> getManagerTasks(Long managerId) {
        return taskRepository.findByManagerIdOrderByIdDesc(managerId);
    }

    public List<TaskItem> getEmployeeTasks(Long employeeId) {
        return taskRepository.findByEmployeeIdOrderByIdDesc(employeeId);
    }

    public TaskItem completeTask(Long taskId) {
        TaskItem task = taskRepository.findById(taskId)
                .orElseThrow(() -> new RuntimeException("Task not found"));
        task.setStatus(TaskStatus.COMPLETED);
        return taskRepository.save(task);
    }
}
