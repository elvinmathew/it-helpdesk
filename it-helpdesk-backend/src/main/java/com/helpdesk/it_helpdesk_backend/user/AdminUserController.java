package com.helpdesk.it_helpdesk_backend.user;

import com.helpdesk.it_helpdesk_backend.common.ApiException;
import org.springframework.data.domain.Sort;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/admin/users")
public class AdminUserController {

    private final UserRepository userRepository;

    public AdminUserController(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    public record RoleRequest(String role) {}
    public record ActiveRequest(Boolean active) {}

    @GetMapping
    public List<UserResponse> list() {
        return userRepository.findAll(Sort.by("id")).stream()
                .map(UserResponse::from)
                .toList();
    }

    @PatchMapping("/{id}/role")
    public UserResponse changeRole(@PathVariable Long id,
                                   @RequestBody RoleRequest request,
                                   @AuthenticationPrincipal User currentUser) {
        User user = findUser(id);

        if (request.role() == null || request.role().isBlank()) {
            throw new ApiException(400, "Please check the information entered and try again.",
                    Map.of("role", "Role is required."));
        }

        Role newRole;
        try {
            newRole = Role.valueOf(request.role().trim().toUpperCase());
        } catch (IllegalArgumentException ex) {
            throw new ApiException(400, "Please check the information entered and try again.",
                    Map.of("role", "Role must be employee, agent or admin."));
        }

        if (user.getId().equals(currentUser.getId())) {
            throw new ApiException(400, "You cannot change your own role.");
        }

        if (user.getRole() == Role.ADMIN && user.isActive() && newRole != Role.ADMIN
                && activeAdminCount() <= 1) {
            throw new ApiException(400, "At least one active admin must remain.");
        }

        user.setRole(newRole);
        userRepository.save(user);
        return UserResponse.from(user);
    }

    @PatchMapping("/{id}/active")
    public UserResponse changeActive(@PathVariable Long id,
                                     @RequestBody ActiveRequest request,
                                     @AuthenticationPrincipal User currentUser) {
        if (request.active() == null) {
            throw new ApiException(400, "Please check the information entered and try again.",
                    Map.of("active", "Active is required."));
        }

        User user = findUser(id);
        boolean newActive = request.active();

        if (!newActive && user.getId().equals(currentUser.getId())) {
            throw new ApiException(400, "You cannot deactivate your own account.");
        }

        if (!newActive && user.getRole() == Role.ADMIN && user.isActive()
                && activeAdminCount() <= 1) {
            throw new ApiException(400, "At least one active admin must remain.");
        }

        user.setActive(newActive);
        userRepository.save(user);
        return UserResponse.from(user);
    }

    private User findUser(Long id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new ApiException(404, "User not found."));
    }

    private int activeAdminCount() {
        return userRepository.findByRoleAndActiveTrue(Role.ADMIN).size();
    }
}
