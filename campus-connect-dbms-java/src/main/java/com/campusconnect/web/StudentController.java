package com.campusconnect.web;

import com.campusconnect.model.Page;
import com.campusconnect.model.Student;
import com.campusconnect.model.enums.YearOfStudy;
import com.campusconnect.service.StudentService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/students")
public class StudentController {

    private final StudentService studentService;

    public StudentController(StudentService studentService) {
        this.studentService = studentService;
    }

    public record StudentPayload(
            @Min(1) int departmentId,
            @NotBlank @Size(min = 2, max = 120) String fullName,
            @NotBlank @Email @Size(max = 160) String email,
            @NotBlank String yearOfStudy,
            @Size(max = 200) String headline
    ) {}

    @GetMapping
    public Page<Student> search(
            @RequestParam(defaultValue = "") String q,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "12") int size) {
        return studentService.search(q, page, size);
    }

    @GetMapping("/all")
    public List<Student> listAll() {
        return studentService.findAll();
    }

    @GetMapping("/{id}")
    public Student getOne(@PathVariable int id) {
        return studentService.findById(id);
    }

    @PostMapping
    public Student create(@Valid @RequestBody StudentPayload payload) {
        Student student = new Student(
                null,
                payload.departmentId(),
                payload.fullName(),
                payload.email(),
                YearOfStudy.fromDbValue(payload.yearOfStudy()),
                payload.headline(),
                null
        );
        return studentService.create(student);
    }

    @PutMapping("/{id}")
    public Student update(@PathVariable int id, @Valid @RequestBody StudentPayload payload) {
        Student student = new Student(
                id,
                payload.departmentId(),
                payload.fullName(),
                payload.email(),
                YearOfStudy.fromDbValue(payload.yearOfStudy()),
                payload.headline(),
                null
        );
        return studentService.update(id, student);
    }

    @DeleteMapping("/{id}")
    public void delete(@PathVariable int id) {
        studentService.delete(id);
    }
}
