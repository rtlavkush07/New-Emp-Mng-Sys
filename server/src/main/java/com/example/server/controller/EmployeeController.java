package com.example.server.controller;

import com.example.server.dto.EmployeeTeamResponse;
import com.example.server.model.*;
import com.example.server.service.ExportService;
import com.example.server.service.TaskService;
import com.example.server.service.UserService;
import java.util.List;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/employees")
// @CrossOrigin("*")
@CrossOrigin(origins = "http://localhost:4200")
public class EmployeeController {

    @Autowired
    private UserService service;

    @Autowired
    private ExportService exportService;

    @Autowired
    private TaskService taskService;

    // simple get all users without pagination and search
    @GetMapping("/getAllUsers")
    public List<User> getAll() {

        return (List<User>) service.getAll();
    }

    // Pagination + Search
    @GetMapping("/{id}")
    public Page<User> getAll(
            @RequestParam int page,
            @RequestParam int size,
            @RequestParam(required = false) String search) {

        return service.getAll(page, size, search);
    }

    @PostMapping("/addUser")
    public User create(@RequestBody User emp) {
        return service.create(emp);
    }

    @PutMapping("/updateUser/{id}")
    public User update(@PathVariable Long id, @RequestBody User emp) {
        return service.update(id, emp);
    }

    // 5️⃣ Delete Employee
    @DeleteMapping("delete/{id}")
    public String delete(@PathVariable Long id) {
        service.delete(id);
        return "Employee deleted successfully";
    }

    @GetMapping("/approved")
    public List<User> getApprovedEmployees(@RequestParam(required = false) String search) {
        return service.getApprovedEmployees(search);
    }

    @GetMapping("/profile/{id}")
    public User getProfile(@PathVariable Long id) {
        return service.getProfile(id);
    }

    @PutMapping("/profile/{id}")
    public User updateProfile(@PathVariable Long id, @RequestBody User user) {
        return service.update(id, user);
    }

    @GetMapping("/team/{employeeId}")
    public EmployeeTeamResponse getTeam(@PathVariable Long employeeId) {
        return new EmployeeTeamResponse(
                service.getManagerForEmployee(employeeId),
                service.getTeamForEmployee(employeeId));
    }

    @GetMapping("/tasks/{employeeId}")
    public List<TaskItem> getEmployeeTasks(@PathVariable Long employeeId) {
        return taskService.getEmployeeTasks(employeeId);
    }

    @PutMapping("/tasks/{taskId}/complete")
    public TaskItem completeTask(@PathVariable Long taskId) {
        return taskService.completeTask(taskId);
    }

    @GetMapping("/export/pdf")
    public ResponseEntity<byte[]> exportPdf() throws Exception {
        byte[] data = exportService.exportEmployeesToPdf(service.getApprovedEmployees(null));
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=employees.pdf")
                .contentType(MediaType.APPLICATION_PDF)
                .body(data);
    }

    @GetMapping("/export/excel")
    public ResponseEntity<byte[]> exportExcel() throws Exception {
        byte[] data = exportService.exportEmployeesToExcel(service.getApprovedEmployees(null));
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=employees.xlsx")
                .contentType(MediaType.parseMediaType(
                        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"))
                .body(data);
    }

}
