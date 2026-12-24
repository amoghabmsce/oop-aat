package com.campusconnect.service;

import com.campusconnect.dao.LookupDao;
import com.campusconnect.exception.ResourceNotFoundException;
import com.campusconnect.model.Department;
import com.campusconnect.model.Skill;
import com.campusconnect.model.SkillCategory;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class LookupService {

    private final LookupDao lookupDao;

    public LookupService(LookupDao lookupDao) {
        this.lookupDao = lookupDao;
    }

    public List<Department> getAllDepartments() {
        return lookupDao.findAllDepartments();
    }

    public Department createDepartment(String name) {
        return lookupDao.saveDepartment(new Department(null, name));
    }

    public void deleteDepartment(int id) {
        if (!lookupDao.deleteDepartment(id)) {
            throw new ResourceNotFoundException("Department", id);
        }
    }

    public List<SkillCategory> getAllCategories() {
        return lookupDao.findAllCategories();
    }

    public SkillCategory createCategory(String name) {
        return lookupDao.saveCategory(new SkillCategory(null, name));
    }

    public void deleteCategory(int id) {
        if (!lookupDao.deleteCategory(id)) {
            throw new ResourceNotFoundException("SkillCategory", id);
        }
    }

    public List<Skill> getAllSkills() {
        return lookupDao.findAllSkills();
    }

    public Skill createSkill(String name) {
        return lookupDao.saveSkill(new Skill(null, name));
    }

    public void deleteSkill(int id) {
        if (!lookupDao.deleteSkill(id)) {
            throw new ResourceNotFoundException("Skill", id);
        }
    }
}
