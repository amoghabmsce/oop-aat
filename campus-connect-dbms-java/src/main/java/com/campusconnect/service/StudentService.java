package com.campusconnect.service;

import com.campusconnect.dao.StudentDao;
import com.campusconnect.exception.ResourceNotFoundException;
import com.campusconnect.model.Page;
import com.campusconnect.model.Student;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class StudentService {

    private final StudentDao studentDao;

    public StudentService(StudentDao studentDao) {
        this.studentDao = studentDao;
    }

    public List<Student> findAll() {
        return studentDao.findAll();
    }

    public Page<Student> search(String query, int page, int size) {
        return studentDao.search(query == null ? "" : query, page, size);
    }

    public Student findById(int id) {
        return studentDao.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Student", id));
    }

    public Student create(Student student) {
        return studentDao.save(student);
    }

    public Student update(int id, Student updated) {
        findById(id);
        updated.setStudentId(id);
        studentDao.update(updated);
        return findById(id);
    }

    public void delete(int id) {
        if (!studentDao.deleteById(id)) {
            throw new ResourceNotFoundException("Student", id);
        }
    }
}
