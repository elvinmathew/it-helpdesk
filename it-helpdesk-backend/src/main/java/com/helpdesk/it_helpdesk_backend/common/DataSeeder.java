package com.helpdesk.it_helpdesk_backend.common;

import com.helpdesk.it_helpdesk_backend.autorule.AutoRule;
import com.helpdesk.it_helpdesk_backend.autorule.AutoRuleRepository;
import com.helpdesk.it_helpdesk_backend.category.Category;
import com.helpdesk.it_helpdesk_backend.category.CategoryRepository;
import com.helpdesk.it_helpdesk_backend.status.Status;
import com.helpdesk.it_helpdesk_backend.status.StatusRepository;
import com.helpdesk.it_helpdesk_backend.user.Role;
import com.helpdesk.it_helpdesk_backend.user.User;
import com.helpdesk.it_helpdesk_backend.user.UserRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Component
public class DataSeeder implements CommandLineRunner {

    private final UserRepository userRepository;
    private final StatusRepository statusRepository;
    private final CategoryRepository categoryRepository;
    private final AutoRuleRepository autoRuleRepository;
    private final BCryptPasswordEncoder passwordEncoder = new BCryptPasswordEncoder();

    public DataSeeder(UserRepository userRepository,
                      StatusRepository statusRepository,
                      CategoryRepository categoryRepository,
                      AutoRuleRepository autoRuleRepository) {
        this.userRepository = userRepository;
        this.statusRepository = statusRepository;
        this.categoryRepository = categoryRepository;
        this.autoRuleRepository = autoRuleRepository;
    }

    @Override
    @Transactional
    public void run(String... args) {
        seedStatuses();
        seedCategories();
        seedUsers();
        seedAutoRules();   // must run after statuses exist
    }

    private void seedStatuses() {
        if (statusRepository.count() > 0) return;
        statusRepository.saveAll(List.of(
                new Status("Open"),
                new Status("In progress"),
                new Status("Resolved"),
                new Status("Closed")
        ));
    }

    private void seedCategories() {
        if (categoryRepository.count() > 0) return;
        categoryRepository.saveAll(List.of(
                new Category("Hardware"),
                new Category("Software"),
                new Category("Network"),
                new Category("VPN / Remote Access"),
                new Category("Email and Collaboration"),
                new Category("Account and Access"),
                new Category("Printer and Scanner"),
                new Category("Security"),
                new Category("New Request"),
                new Category("Other")
        ));
    }

    private void seedUsers() {
        if (userRepository.count() > 0) return;
        String hash = passwordEncoder.encode("password");
        userRepository.saveAll(List.of(
                new User("Employee", "employee@helpdesk.local", hash, Role.EMPLOYEE),
                new User("Agent", "agent@helpdesk.local", hash, Role.AGENT),
                new User("Admin", "admin@helpdesk.local", hash, Role.ADMIN)
        ));
    }

    private void seedAutoRules() {
        if (autoRuleRepository.count() > 0) return;

        Status open = statusRepository.findByName("Open").orElseThrow();
        Status resolved = statusRepository.findByName("Resolved").orElseThrow();
        Status closed = statusRepository.findByName("Closed").orElseThrow();

        autoRuleRepository.saveAll(List.of(
                new AutoRule(resolved, closed, 48),   // Resolved 48h -> Closed
                new AutoRule(open, null, 24)          // Open unassigned 24h -> overdue
        ));
    }
}
