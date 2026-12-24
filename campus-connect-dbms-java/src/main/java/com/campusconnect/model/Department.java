package com.campusconnect.model;

public class Department {
    private Integer departmentId;
    private String name;

    public Department() {
    }

    public Department(Integer departmentId, String name) {
        if (name == null || name.trim().length() < 2) {
            throw new IllegalArgumentException("Department name must be at least 2 characters");
        }
        this.departmentId = departmentId;
        this.name = name.trim();
    }

    public Integer getDepartmentId() {
        return departmentId;
    }

    public void setDepartmentId(Integer departmentId) {
        this.departmentId = departmentId;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }
}
