package com.helpdesk.it_helpdesk_backend.status;

import com.helpdesk.it_helpdesk_backend.common.ApiException;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/admin/statuses")
public class AdminStatusController {

    private static final int NAME_MAX_LENGTH = 60;

    private final StatusRepository statusRepository;

    public AdminStatusController(StatusRepository statusRepository) {
        this.statusRepository = statusRepository;
    }

    public record StatusRequest(String name) {}
    public record StatusUpdateRequest(String name, Boolean active) {}

    @PostMapping
    public StatusResponse create(@RequestBody StatusRequest request) {
        String name = cleanName(request.name());

        if (statusRepository.findByNameIgnoreCase(name).isPresent()) {
            throw new ApiException(409, "A status with this name already exists.",
                    Map.of("name", "Name already exists."));
        }

        Status status = new Status(name);
        return StatusResponse.from(statusRepository.save(status));
    }

    @PatchMapping("/{id}")
    public StatusResponse update(@PathVariable Long id, @RequestBody StatusUpdateRequest request) {
        Status status = statusRepository.findById(id)
                .orElseThrow(() -> new ApiException(404, "Status not found."));

        if (request.name() != null) {
            String name = cleanName(request.name());
            Optional<Status> existing = statusRepository.findByNameIgnoreCase(name);
            if (existing.isPresent() && !existing.get().getId().equals(id)) {
                throw new ApiException(409, "A status with this name already exists.",
                        Map.of("name", "Name already exists."));
            }
            status.setName(name);
        }

        if (request.active() != null) {
            status.setActive(request.active());
        }

        return StatusResponse.from(statusRepository.save(status));
    }

    private String cleanName(String raw) {
        String name = raw == null ? "" : raw.trim();
        if (name.isEmpty()) {
            throw new ApiException(400, "Please check the information entered and try again.",
                    Map.of("name", "Name is required."));
        }
        if (name.length() > NAME_MAX_LENGTH) {
            throw new ApiException(400, "Please check the information entered and try again.",
                    Map.of("name", "Name must be at most " + NAME_MAX_LENGTH + " characters."));
        }
        return name;
    }
}
