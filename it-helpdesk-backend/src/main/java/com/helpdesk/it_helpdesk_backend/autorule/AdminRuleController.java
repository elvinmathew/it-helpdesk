package com.helpdesk.it_helpdesk_backend.autorule;

import com.helpdesk.it_helpdesk_backend.common.ApiException;
import org.springframework.data.domain.Sort;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/rules")
@PreAuthorize("hasRole('ADMIN')")
public class AdminRuleController {

    private final AutoRuleRepository autoRuleRepository;

    public AdminRuleController(AutoRuleRepository autoRuleRepository) {
        this.autoRuleRepository = autoRuleRepository;
    }

    @GetMapping
    @Transactional(readOnly = true)
    public List<AutoRuleResponse> list() {
        return autoRuleRepository.findAll(Sort.by("id")).stream()
                .map(AutoRuleResponse::from)
                .toList();
    }

    @PatchMapping("/{id}")
    @Transactional
    public AutoRuleResponse update(@PathVariable Long id, @RequestBody AutoRuleUpdateRequest request) {
        AutoRule rule = autoRuleRepository.findById(id)
                .orElseThrow(() -> new ApiException(404, "Rule not found."));

        if (request.afterHours() != null) {
            if (request.afterHours() < 1 || request.afterHours() > 168) {
                throw new ApiException(400, "Please check the information entered and try again.",
                        Map.of("afterHours", "Hours must be between 1 and 168."));
            }
            rule.setAfterHours(request.afterHours());
        }

        if (request.enabled() != null) {
            rule.setEnabled(request.enabled());
        }

        return AutoRuleResponse.from(autoRuleRepository.save(rule));
    }
}
