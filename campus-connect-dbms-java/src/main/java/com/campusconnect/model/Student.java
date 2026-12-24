package com.campusconnect.model;

import com.campusconnect.model.enums.YearOfStudy;

import java.time.LocalDateTime;
import java.util.Objects;

/**
 * Encapsulated Student domain entity with constructor validation.
 */
public class Student {

    private Integer studentId;
    private int departmentId;
    private String fullName;
    private String email;
    private YearOfStudy yearOfStudy;
    private String headline;
    private LocalDateTime createdAt;

    // Optional display field from department join
    private String departmentName;

    public Student() {
    }

    public Student(Integer studentId, int departmentId, String fullName, String email,
                   YearOfStudy yearOfStudy, String headline, LocalDateTime createdAt) {
        if (departmentId <= 0) {
            throw new IllegalArgumentException("departmentId must be positive");
        }
        if (fullName == null || fullName.trim().length() < 2) {
            throw new IllegalArgumentException("fullName must be at least 2 characters");
        }
        if (email == null || !email.contains("@")) {
            throw new IllegalArgumentException("email must be a valid address");
        }
        this.studentId = studentId;
        this.departmentId = departmentId;
        this.fullName = fullName.trim();
        this.email = email.trim().toLowerCase();
        this.yearOfStudy = Objects.requireNonNull(yearOfStudy, "yearOfStudy is required");
        this.headline = headline != null ? headline.trim() : "";
        this.createdAt = createdAt != null ? createdAt : LocalDateTime.now();
    }

    public Integer getStudentId() {
        return studentId;
    }

    public void setStudentId(Integer studentId) {
        this.studentId = studentId;
    }

    public int getDepartmentId() {
        return departmentId;
    }

    public void setDepartmentId(int departmentId) {
        this.departmentId = departmentId;
    }

    public String getFullName() {
        return fullName;
    }

    public void setFullName(String fullName) {
        this.fullName = fullName;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public YearOfStudy getYearOfStudy() {
        return yearOfStudy;
    }

    public void setYearOfStudy(YearOfStudy yearOfStudy) {
        this.yearOfStudy = yearOfStudy;
    }

    public String getHeadline() {
        return headline;
    }

    public void setHeadline(String headline) {
        this.headline = headline;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }

    public String getDepartmentName() {
        return departmentName;
    }

    public void setDepartmentName(String departmentName) {
        this.departmentName = departmentName;
    }
}
