package com.campusconnect.web;

import com.campusconnect.model.Department;
import com.campusconnect.model.Skill;
import com.campusconnect.model.SkillCategory;
import com.campusconnect.service.LookupService;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/lookups")
public class LookupController {

    private final LookupService lookupService;

    public LookupController(LookupService lookupService) {
        this.lookupService = lookupService;
    }

    public record NameRequest(@NotBlank @Size(min = 2, max = 100) String name) {}

    @GetMapping("/all")
    public Map<String, Object> getAllLookups() {
        return Map.of(
                "departments", lookupService.getAllDepartments(),
                "categories", lookupService.getAllCategories(),
                "skills", lookupService.getAllSkills()
        );
    }

    @GetMapping("/departments")
    public List<Department> listDepartments() {
        return lookupService.getAllDepartments();
    }

    @PostMapping("/departments")
    public Department createDepartment(@RequestBody NameRequest req) {
        return lookupService.createDepartment(req.name());
    }

    @DeleteMapping("/departments/{id}")
    public void deleteDepartment(@PathVariable int id) {
        lookupService.deleteDepartment(id);
    }

    @GetMapping("/categories")
    public List<SkillCategory> listCategories() {
        return lookupService.getAllCategories();
    }

    @PostMapping("/categories")
    public SkillCategory createCategory(@RequestBody NameRequest req) {
        return lookupService.createCategory(req.name());
    }

    @DeleteMapping("/categories/{id}")
    public void deleteCategory(@PathVariable int id) {
        lookupService.deleteCategory(id);
    }

    @GetMapping("/skills")
    public List<Skill> listSkills() {
        return lookupService.getAllSkills();
    }

    @PostMapping("/skills")
    public Skill createSkill(@RequestBody NameRequest req) {
        return lookupService.createSkill(req.name());
    }

    @DeleteMapping("/skills/{id}")
    public void deleteSkill(@PathVariable int id) {
        lookupService.deleteSkill(id);
    }
}
