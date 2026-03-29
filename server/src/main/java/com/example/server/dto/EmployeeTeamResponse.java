package com.example.server.dto;

import com.example.server.model.User;
import java.util.List;

public class EmployeeTeamResponse {
    private User manager;
    private List<User> teamMembers;

    public class LoginRequest {
        private String identifier; // email OR username
        private String password;
    }

    public EmployeeTeamResponse(User manager, List<User> teamMembers) {
        this.manager = manager;
        this.teamMembers = teamMembers;
    }

    public User getManager() {
        return manager;
    }

    public List<User> getTeamMembers() {
        return teamMembers;
    }

}
