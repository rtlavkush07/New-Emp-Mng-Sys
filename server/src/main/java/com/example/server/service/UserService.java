package com.example.server.service;

import com.example.server.exception.DuplicateResourceException;
import com.example.server.exception.ResourceNotFoundException;
import com.example.server.model.Role;
import com.example.server.model.User;
import com.example.server.repository.UserRepository;
import java.util.Collections;
import java.util.List;
import java.util.Locale;
import java.util.stream.Collectors;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.*;
import org.springframework.stereotype.Service;

@Service
public class UserService {

    @Autowired
    private UserRepository repo;

// ======================================================================


// for new user creation

    public User create(User emp) {
        validateUniqueFields(emp, null);
        if (emp.getApproved() == null) {
            emp.setApproved(Boolean.TRUE);
        }
        if (emp.getRemovalRequested() == null) {
            emp.setRemovalRequested(Boolean.FALSE);
        }
        if (emp.getManagerId() == null) {
            emp.setManagerId(null);
        }
        if (emp.getRemovalRequested() == null) {
            emp.setRemovalRequested(Boolean.FALSE);
        }
        return repo.save(emp);
    }
// ======================================================================
    // reading data from database
    // simple get all users without pagination and search
    public List<User> getAll() {
        return (List<User>) repo.findAll();
    }

    public List<User> getApprovedEmployees(String search) {
        return repo.findByApprovedTrueAndRole(Role.EMPLOYEE).stream()
                .filter(user -> matchesSearch(user, search))
                .collect(Collectors.toList());
    }

    public List<User> getApprovedManagers() {
        return repo.findByApprovedTrueAndRole(Role.MANAGER);
    }

    public List<User> getPendingApprovals() {
        return repo.findByApprovedFalse().stream()
                .filter(user -> user.getRole() == Role.EMPLOYEE)
                .collect(Collectors.toList());
    }

    public List<User> getRemovalRequests() {
        return repo.findByRemovalRequestedTrue().stream()
                .filter(user -> user.getRole() == Role.EMPLOYEE)
                .collect(Collectors.toList());
    }

    public User approveEmployee(Long id) {
        User user = getUserById(id);
        user.setApproved(Boolean.TRUE);
        return repo.save(user);
    }

    public User assignManager(String managerEmpId, String employeeEmpId) {
        User manager = repo.findByEmpIdIgnoreCase(managerEmpId)
                .orElseThrow(() -> new RuntimeException("Manager not found"));
        User employee = repo.findByEmpIdIgnoreCase(employeeEmpId)
                .orElseThrow(() -> new RuntimeException("Employee not found"));

        if (manager.getRole() != Role.MANAGER) {
            throw new RuntimeException("Selected manager ID does not belong to a manager");
        }

        if (employee.getRole() != Role.EMPLOYEE) {
            throw new RuntimeException("Selected employee ID does not belong to an employee");
        }

        employee.setManagerId(manager.getId());
        return repo.save(employee);
    }

    public User requestRemoval(Long managerId, Long employeeId) {
        User manager = getUserById(managerId);
        User employee = getUserById(employeeId);

        if (manager.getRole() != Role.MANAGER) {
            throw new RuntimeException("Only managers can request employee removal");
        }

        if (!manager.getId().equals(employee.getManagerId())) {
            throw new RuntimeException("This employee is not assigned to the selected manager");
        }

        employee.setRemovalRequested(Boolean.TRUE);
        return repo.save(employee);
    }

    public void approveRemoval(Long employeeId) {
        User employee = getUserById(employeeId);
        repo.delete(employee);
    }

    public List<User> getManagerTeam(Long managerId) {
        return repo.findByApprovedTrueAndRoleAndManagerId(Role.EMPLOYEE, managerId);
    }

    public User getProfile(Long id) {
        return getUserById(id);
    }

    public User getManagerForEmployee(Long employeeId) {
        User employee = getUserById(employeeId);
        if (employee.getManagerId() == null) {
            return null;
        }
        return getUserById(employee.getManagerId());
    }

    public List<User> getTeamForEmployee(Long employeeId) {
        User employee = getUserById(employeeId);
        if (employee.getManagerId() == null) {
            return Collections.emptyList();
        }
        return repo.findByApprovedTrueAndRoleAndManagerId(Role.EMPLOYEE, employee.getManagerId());
    }

    // Pagination + Search
    public Page<User> getAll(int page, int size, String search) {

        Pageable pageable = PageRequest.of(page, size, Sort.by("firstName"));

        if (search != null && !search.isEmpty()) {
            return repo
                    .findByEmpIdContainingIgnoreCaseOrFirstNameContainingIgnoreCaseOrLastNameContainingIgnoreCaseOrLocationContainingIgnoreCaseOrUsernameContainingIgnoreCase(
                            search, search, search, search, search, pageable);
        }

        return repo.findAll(pageable);
    }
    

    // get by role
    public List<User> getByRole(Role role, Long userId) {

    // HR → all users
    if (role == Role.HR) {
        return repo.findAll();
    }

    // Manager → all employees
    else if (role == Role.MANAGER) {
        return repo.findByRole(Role.EMPLOYEE);
    }

    // Employee → all employees
    else if (role == Role.EMPLOYEE) {
        return repo.findByRole(Role.EMPLOYEE);
    }

    // fallback
    return Collections.emptyList();
}
// ======================================================================


    // user update
    public User update(Long id, User emp) {
        // find then okay otherswise error return karo
        User user = repo.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        validateUniqueFields(emp, id);

        if (emp.getEmpId() != null && !emp.getEmpId().isBlank()) {
            user.setEmpId(emp.getEmpId());
        }
        if (emp.getUsername() != null && !emp.getUsername().isBlank()) {
            user.setUsername(emp.getUsername());
        }
        user.setFirstName(emp.getFirstName());
        user.setLastName(emp.getLastName());
        user.setEmail(emp.getEmail());
        user.setDob(emp.getDob());
        user.setLocation(emp.getLocation());
        user.setContactNumber(emp.getContactNumber());
        user.setGender(emp.getGender());
        user.setProfilePic(emp.getProfilePic());
        if (emp.getRole() != null) {
            user.setRole(emp.getRole());
        }
        user.setManagerId(emp.getManagerId());
        if (emp.getApproved() != null) {
            user.setApproved(emp.getApproved());
        }
        if (emp.getRemovalRequested() != null) {
            user.setRemovalRequested(emp.getRemovalRequested());
        }
        if (emp.getPassword() != null && !emp.getPassword().isBlank()) {
            user.setPassword(emp.getPassword());
        }

        return repo.save(user);
    }
// ======================================================================

    // delete logic
    public void delete(Long id) {

        User emp = repo.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        System.out.println("Deleting user: " + emp.getFirstName() + " " + emp.getLastName());
        repo.delete(emp);
    }

    private User getUserById(Long id) {
        return repo.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
    }

    private boolean matchesSearch(User user, String search) {
        if (search == null || search.isBlank()) {
            return true;
        }

        String query = search.toLowerCase(Locale.ROOT);
        return contains(user.getFirstName(), query)
                || contains(user.getLastName(), query)
                || contains(user.getUsername(), query)
                || contains(user.getEmail(), query);
    }

    private boolean contains(String value, String query) {
        return value != null && value.toLowerCase(Locale.ROOT).contains(query);
    }

    private void validateUniqueFields(User user, Long currentUserId) {
        if (user.getEmpId() != null && !user.getEmpId().isBlank()) {
            repo.findByEmpIdIgnoreCase(user.getEmpId())
                    .filter(existing -> !existing.getId().equals(currentUserId))
                    .ifPresent(existing -> {
                        throw new DuplicateResourceException("User already exists with this employee ID");
                    });
        }

        if (user.getUsername() != null && !user.getUsername().isBlank()) {
            repo.findByUsernameIgnoreCase(user.getUsername())
                    .filter(existing -> !existing.getId().equals(currentUserId))
                    .ifPresent(existing -> {
                        throw new DuplicateResourceException("User already exists with this username");
                    });
        }

        if (user.getEmail() != null && !user.getEmail().isBlank()) {
            repo.findByEmailIgnoreCase(user.getEmail())
                    .filter(existing -> !existing.getId().equals(currentUserId))
                    .ifPresent(existing -> {
                        throw new DuplicateResourceException("User already exists with this email");
                    });
        }
    }


// ======================================================================


}
