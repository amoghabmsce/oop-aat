package com.campusconnect.model;

public class SkillCategory {
    private Integer categoryId;
    private String name;

    public SkillCategory() {
    }

    public SkillCategory(Integer categoryId, String name) {
        if (name == null || name.trim().length() < 2) {
            throw new IllegalArgumentException("Category name must be at least 2 characters");
        }
        this.categoryId = categoryId;
        this.name = name.trim();
    }

    public Integer getCategoryId() {
        return categoryId;
    }

    public void setCategoryId(Integer categoryId) {
        this.categoryId = categoryId;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }
}
