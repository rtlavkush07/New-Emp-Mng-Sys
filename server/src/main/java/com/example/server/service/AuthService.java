package com.example.server.service;

import com.example.server.exception.DuplicateResourceException;
import com.example.server.exception.ResourceNotFoundException;
import com.example.server.model.User;
import com.example.server.repository.UserRepository;
import java.util.HashMap;
import java.util.Map;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

@Service
public class AuthService {

    @Autowired
    private UserRepository repo;

    public User register(User user) {
        validateUniqueFields(user, null);
        if (user.getApproved() == null) {
            user.setApproved(
                    user.getRole() != null && user.getRole().name().equals("EMPLOYEE") ? Boolean.FALSE : Boolean.TRUE);
        }
        if (user.getRemovalRequested() == null) {
            user.setRemovalRequested(Boolean.FALSE);
        }
        return repo.save(user);
    }

    public Map<String, Object> login(String identifier, String password) {

        String normalizedIdentifier = identifier == null ? "" : identifier.trim();
        User user = repo.findFirstByUsernameIgnoreCaseOrEmailIgnoreCase(normalizedIdentifier, normalizedIdentifier)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        if (Boolean.FALSE.equals(user.getApproved())) {
            throw new RuntimeException("Your account is waiting for HR approval");
        }

        if (!user.getPassword().equals(password)) {
            throw new RuntimeException("Invalid Credentials");
        }

        Map<String, Object> response = new HashMap<>();
        response.put("message", "Login successful");
        response.put("id", user.getId());
        response.put("firstName", user.getFirstName());
        response.put("lastName", user.getLastName());
        response.put("username", user.getUsername());
        response.put("email", user.getEmail());
        response.put("empId", user.getEmpId());
        response.put("role", user.getRole());
        response.put("approved", user.getApproved());
        response.put("gender", user.getGender());
        response.put("profilePic", user.getProfilePic());
        return response;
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

}
