package com.campusconnect.dao;

import com.campusconnect.model.Department;
import com.campusconnect.model.Skill;
import com.campusconnect.model.SkillCategory;
import org.springframework.stereotype.Component;

import javax.sql.DataSource;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.ArrayList;
import java.util.List;

/**
 * Plain JDBC DAO for lookup tables: departments, skill_categories, skills.
 */
@Component
public class LookupDao {

    private final DataSource dataSource;

    public LookupDao(DataSource dataSource) {
        this.dataSource = dataSource;
    }

    // --- Departments ---

    public List<Department> findAllDepartments() {
        String sql = "SELECT department_id, name FROM departments ORDER BY name ASC";
        JdbcUtils.recordSql(sql);
        List<Department> list = new ArrayList<>();
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql);
             ResultSet rs = ps.executeQuery()) {
            while (rs.next()) {
                list.add(new Department(rs.getInt("department_id"), rs.getString("name")));
            }
            return list;
        } catch (SQLException e) {
            throw JdbcUtils.translateSqlException(e, "listing departments");
        }
    }

    public Department saveDepartment(Department dept) {
        String sql = "INSERT INTO departments (name) VALUES (?)";
        JdbcUtils.recordSql(sql);
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)) {
            ps.setString(1, dept.getName());
            ps.executeUpdate();
            try (ResultSet keys = ps.getGeneratedKeys()) {
                if (keys.next()) {
                    dept.setDepartmentId(keys.getInt(1));
                }
            }
            return dept;
        } catch (SQLException e) {
            throw JdbcUtils.translateSqlException(e, "creating department");
        }
    }

    public boolean deleteDepartment(int id) {
        String sql = "DELETE FROM departments WHERE department_id = ?";
        JdbcUtils.recordSql(sql);
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setInt(1, id);
            return ps.executeUpdate() > 0;
        } catch (SQLException e) {
            throw JdbcUtils.translateSqlException(e, "deleting department");
        }
    }

    // --- Skill Categories ---

    public List<SkillCategory> findAllCategories() {
        String sql = "SELECT category_id, name FROM skill_categories ORDER BY name ASC";
        JdbcUtils.recordSql(sql);
        List<SkillCategory> list = new ArrayList<>();
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql);
             ResultSet rs = ps.executeQuery()) {
            while (rs.next()) {
                list.add(new SkillCategory(rs.getInt("category_id"), rs.getString("name")));
            }
            return list;
        } catch (SQLException e) {
            throw JdbcUtils.translateSqlException(e, "listing categories");
        }
    }

    public SkillCategory saveCategory(SkillCategory category) {
        String sql = "INSERT INTO skill_categories (name) VALUES (?)";
        JdbcUtils.recordSql(sql);
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)) {
            ps.setString(1, category.getName());
            ps.executeUpdate();
            try (ResultSet keys = ps.getGeneratedKeys()) {
                if (keys.next()) {
                    category.setCategoryId(keys.getInt(1));
                }
            }
            return category;
        } catch (SQLException e) {
            throw JdbcUtils.translateSqlException(e, "creating category");
        }
    }

    public boolean deleteCategory(int id) {
        String sql = "DELETE FROM skill_categories WHERE category_id = ?";
        JdbcUtils.recordSql(sql);
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setInt(1, id);
            return ps.executeUpdate() > 0;
        } catch (SQLException e) {
            throw JdbcUtils.translateSqlException(e, "deleting category");
        }
    }

    // --- Skills ---

    public List<Skill> findAllSkills() {
        String sql = "SELECT skill_id, name FROM skills ORDER BY name ASC";
        JdbcUtils.recordSql(sql);
        List<Skill> list = new ArrayList<>();
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql);
             ResultSet rs = ps.executeQuery()) {
            while (rs.next()) {
                list.add(new Skill(rs.getInt("skill_id"), rs.getString("name")));
            }
            return list;
        } catch (SQLException e) {
            throw JdbcUtils.translateSqlException(e, "listing skills");
        }
    }

    public Skill saveSkill(Skill skill) {
        String sql = "INSERT INTO skills (name) VALUES (?)";
        JdbcUtils.recordSql(sql);
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)) {
            ps.setString(1, skill.getName());
            ps.executeUpdate();
            try (ResultSet keys = ps.getGeneratedKeys()) {
                if (keys.next()) {
                    skill.setSkillId(keys.getInt(1));
                }
            }
            return skill;
        } catch (SQLException e) {
            throw JdbcUtils.translateSqlException(e, "creating skill");
        }
    }

    public boolean deleteSkill(int id) {
        String sql = "DELETE FROM skills WHERE skill_id = ?";
        JdbcUtils.recordSql(sql);
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setInt(1, id);
            return ps.executeUpdate() > 0;
        } catch (SQLException e) {
            throw JdbcUtils.translateSqlException(e, "deleting skill");
        }
    }
}
