package com.helpdesk.it_helpdesk_backend.category;

import com.helpdesk.it_helpdesk_backend.common.ApiException;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/admin/categories")
public class AdminCategoryController {

    private static final int NAME_MAX_LENGTH = 80;

    private final CategoryRepository categoryRepository;

    public AdminCategoryController(CategoryRepository categoryRepository) {
        this.categoryRepository = categoryRepository;
    }

    public record CategoryRequest(String name) {}
    public record CategoryUpdateRequest(String name, Boolean active) {}

    @PostMapping
    public CategoryResponse create(@RequestBody CategoryRequest request) {
        String name = cleanName(request.name());

        if (categoryRepository.findByNameIgnoreCase(name).isPresent()) {
            throw new ApiException(409, "A category with this name already exists.",
                    Map.of("name", "Name already exists."));
        }

        Category category = new Category(name);
        return CategoryResponse.from(categoryRepository.save(category));
    }

    @PatchMapping("/{id}")
    public CategoryResponse update(@PathVariable Long id, @RequestBody CategoryUpdateRequest request) {
        Category category = categoryRepository.findById(id)
                .orElseThrow(() -> new ApiException(404, "Category not found."));

        if (request.name() != null) {
            String name = cleanName(request.name());
            Optional<Category> existing = categoryRepository.findByNameIgnoreCase(name);
            if (existing.isPresent() && !existing.get().getId().equals(id)) {
                throw new ApiException(409, "A category with this name already exists.",
                        Map.of("name", "Name already exists."));
            }
            category.setName(name);
        }

        if (request.active() != null) {
            category.setActive(request.active());
        }

        return CategoryResponse.from(categoryRepository.save(category));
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
