package com.example.server.controller;

import com.example.server.dto.TaskAssignRequest;
import com.example.server.model.TaskItem;
import com.example.server.model.User;
import com.example.server.service.TaskService;
import com.example.server.service.UserService;
import java.util.List;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/manager")
@CrossOrigin(origins = "http://localhost:4200")
public class ManagerController {

    @Autowired
    private UserService userService;

    @Autowired
    private TaskService taskService;

    @GetMapping("/employees")
    public List<User> getApprovedEmployees(@RequestParam(required = false) String search) {
        return userService.getApprovedEmployees(search);
    }

    @GetMapping("/team/{managerId}")
    public List<User> getTeam(@PathVariable Long managerId) {
        return userService.getManagerTeam(managerId);
    }

    @GetMapping("/profile/{id}")
    public User getProfile(@PathVariable Long id) {
        return userService.getProfile(id);
    }

    @PutMapping("/profile/{id}")
    public User updateProfile(@PathVariable Long id, @RequestBody User user) {
        return userService.update(id, user);
    }

    @PostMapping("/tasks")
    public TaskItem assignTask(@RequestBody TaskAssignRequest request) {
        return taskService.assignTask(request);
    }

    @GetMapping("/tasks/{managerId}")
    public List<TaskItem> getManagerTasks(@PathVariable Long managerId) {
        return taskService.getManagerTasks(managerId);
    }

    @PutMapping("/team/{managerId}/request-removal/{employeeId}")
    public User requestRemoval(@PathVariable Long managerId, @PathVariable Long employeeId) {
        return userService.requestRemoval(managerId, employeeId);
    }

    
}
