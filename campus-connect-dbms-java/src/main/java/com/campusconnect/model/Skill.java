package com.campusconnect.model;

public class Skill {
    private Integer skillId;
    private String name;

    public Skill() {
    }

    public Skill(Integer skillId, String name) {
        if (name == null || name.trim().length() < 2) {
            throw new IllegalArgumentException("Skill name must be at least 2 characters");
        }
        this.skillId = skillId;
        this.name = name.trim();
    }

    public Integer getSkillId() {
        return skillId;
    }

    public void setSkillId(Integer skillId) {
        this.skillId = skillId;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }
}
