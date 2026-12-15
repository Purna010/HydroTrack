package com.watermng.platform.repository;

import com.watermng.platform.model.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.Optional;

@Repository
public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByUsername(String username);
    Optional<User> findByUsernameIgnoreCase(String username);
    Optional<User> findByEmailIgnoreCase(String email);
    boolean existsByUsername(String username);
    boolean existsByEmail(String email);
    Optional<User> findByHouseholdId(Long householdId);
    java.util.List<User> findByRole(com.watermng.platform.model.Role role);
    java.util.List<User> findByRoleIn(java.util.List<com.watermng.platform.model.Role> roles);
}
