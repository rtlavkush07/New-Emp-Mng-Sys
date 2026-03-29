


package com.example.server.controller;

import com.example.server.dto.AssignManagerRequest;
import com.example.server.model.*;
import com.example.server.service.UserService;
import java.util.List;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/hr")
// @CrossOrigin("*")
@CrossOrigin(origins = "http://localhost:4200")
public class HrController {

    @Autowired
    private UserService service;

    // simple get all users without pagination and search
    @GetMapping("/getAllUsers")
    public List<User> getAll() {

        return (List<User>) service.getAll();
    }

    // Pagination + Search
    @GetMapping("/getAllUser")
    public Page<User> getAll(
            @RequestParam int page,
            @RequestParam int size,
            @RequestParam(required = false) String search) {

        return service.getAll(page, size, search);
    }

    // Role-based
    @GetMapping("/byRole/{role}")
    public List<User> getByRole(@PathVariable Role role,
            @RequestParam(required = false) Long userId) {

        return (List<User>) service.getByRole(role, userId);
    }

    @PostMapping("/addUser")
    public User create(@RequestBody User emp) {
        return service.create(emp);
    }

    @PutMapping("/updateUser/{id}")
    public User update(@PathVariable Long id, @RequestBody User emp) {
        return service.update(id, emp);
    }

    @DeleteMapping("/{id}")
    public void delete(@PathVariable Long id) {
        service.delete(id);
    }

    @GetMapping("/employees")
    public List<User> getApprovedEmployees(@RequestParam(required = false) String search) {
        return service.getApprovedEmployees(search);
    }

    @GetMapping("/managers")
    public List<User> getApprovedManagers() {
        return service.getApprovedManagers();
    }

    @GetMapping("/pending-approvals")
    public List<User> getPendingApprovals() {
        return service.getPendingApprovals();
    }

    @PutMapping("/approve/{id}")
    public User approveEmployee(@PathVariable Long id) {
        return service.approveEmployee(id);
    }

    @GetMapping("/removal-requests")
    public List<User> getRemovalRequests() {
        return service.getRemovalRequests();
    }

    @DeleteMapping("/removal-requests/{id}")
    public void approveRemoval(@PathVariable Long id) {
        service.approveRemoval(id);
    }

    @PostMapping("/assign-manager")
    public User assignManager(@RequestBody AssignManagerRequest request) {
        return service.assignManager(request.getManagerEmpId(), request.getEmployeeEmpId());
    }

    @GetMapping("/profile/{id}")
    public User getProfile(@PathVariable Long id) {
        return service.getProfile(id);
    }

    @PutMapping("/profile/{id}")
    public User updateProfile(@PathVariable Long id, @RequestBody User user) {
        return service.update(id, user);
    }
    
}
