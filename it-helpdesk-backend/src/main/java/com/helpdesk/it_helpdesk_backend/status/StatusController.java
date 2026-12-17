package com.helpdesk.it_helpdesk_backend.status;

import org.springframework.data.domain.Sort;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/statuses")
public class StatusController {

    private final StatusRepository statusRepository;

    public StatusController(StatusRepository statusRepository) {
        this.statusRepository = statusRepository;
    }

    @GetMapping
    public List<StatusResponse> list() {
        return statusRepository.findAll(Sort.by("id")).stream()
                .map(StatusResponse::from)
                .toList();
    }
}
