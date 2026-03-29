package com.example.server.repository;

import com.example.server.model.Role;
import com.example.server.model.User;

import java.util.Optional;

import org.springframework.data.domain.*;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface UserRepository extends JpaRepository<User, Long> {

        // for LOGIN METHOD (IMPORTANT) to checkking the user
        Optional<User> findByUsername(String username);
        Optional<User> findByUsernameIgnoreCase(String username);
        Optional<User> findByEmail(String username);
        Optional<User> findByEmailIgnoreCase(String email);
        Optional<User> findFirstByUsernameIgnoreCaseOrEmailIgnoreCase(String username, String email);
        Optional<User> findByEmpId(String empId);
        Optional<User> findByEmpIdIgnoreCase(String empId);
        Optional<User> findFirstByEmpIdIgnoreCaseOrUsernameIgnoreCaseOrEmailIgnoreCase(String empId, String username, String email);
        

        // search multiple fields
        Page<User> findByEmpIdContainingIgnoreCaseOrFirstNameContainingIgnoreCaseOrLastNameContainingIgnoreCaseOrLocationContainingIgnoreCaseOrUsernameContainingIgnoreCase(
                        String empId,
                        String firstName,
                        String lastName,
                        String location,
                        String username,
                        Pageable pageable);

        // for manager
        // List<User> findByManagerId(List<Role> manager);
        List<User> findByRole(Role employee);
        List<User> findByApprovedTrueAndRole(Role role);
        List<User> findByApprovedFalse();
        List<User> findByRemovalRequestedTrue();
        List<User> findByManagerId(Long managerId);
        List<User> findByApprovedTrueAndRoleAndManagerId(Role role, Long managerId);
        List<User> findByApprovedTrue();

        
}
