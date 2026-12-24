package com.campusconnect.dao;

import com.campusconnect.model.Page;
import com.campusconnect.model.Student;
import com.campusconnect.model.enums.YearOfStudy;
import org.springframework.stereotype.Component;

import javax.sql.DataSource;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.sql.Timestamp;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

/**
 * Plain JDBC implementation of {@link Repository} and {@link Searchable} for {@link Student}.
 */
@Component
public class StudentDao implements Repository<Student, Integer>, Searchable<Student> {

    private final DataSource dataSource;

    public StudentDao(DataSource dataSource) {
        this.dataSource = dataSource;
    }

    @Override
    public Optional<Student> findById(Integer id) {
        String sql = """
                SELECT s.student_id, s.department_id, s.full_name, s.email,
                       s.year_of_study, s.headline, s.created_at, d.name AS department_name
                FROM students s
                JOIN departments d ON d.department_id = s.department_id
                WHERE s.student_id = ?
                """;
        JdbcUtils.recordSql(sql);
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setInt(1, id);
            try (ResultSet rs = ps.executeQuery()) {
                if (rs.next()) {
                    return Optional.of(mapRow(rs));
                }
                return Optional.empty();
            }
        } catch (SQLException e) {
            throw JdbcUtils.translateSqlException(e, "finding student");
        }
    }

    @Override
    public List<Student> findAll() {
        String sql = """
                SELECT s.student_id, s.department_id, s.full_name, s.email,
                       s.year_of_study, s.headline, s.created_at, d.name AS department_name
                FROM students s
                JOIN departments d ON d.department_id = s.department_id
                ORDER BY s.full_name ASC
                """;
        JdbcUtils.recordSql(sql);
        List<Student> list = new ArrayList<>();
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql);
             ResultSet rs = ps.executeQuery()) {
            while (rs.next()) {
                list.add(mapRow(rs));
            }
            return list;
        } catch (SQLException e) {
            throw JdbcUtils.translateSqlException(e, "listing students");
        }
    }

    @Override
    public Page<Student> search(String query, int page, int size) {
        int safePage = Math.max(1, page);
        int safeSize = Math.min(Math.max(1, size), 50);
        int offset = (safePage - 1) * safeSize;
        String likePattern = "%" + JdbcUtils.escapeLike(query) + "%";

        String countSql = """
                SELECT COUNT(*) FROM students s
                JOIN departments d ON d.department_id = s.department_id
                WHERE s.full_name LIKE ? ESCAPE '\\\\'
                   OR s.email LIKE ? ESCAPE '\\\\'
                   OR d.name LIKE ? ESCAPE '\\\\'
                """;
        String dataSql = """
                SELECT s.student_id, s.department_id, s.full_name, s.email,
                       s.year_of_study, s.headline, s.created_at, d.name AS department_name
                FROM students s
                JOIN departments d ON d.department_id = s.department_id
                WHERE s.full_name LIKE ? ESCAPE '\\\\'
                   OR s.email LIKE ? ESCAPE '\\\\'
                   OR d.name LIKE ? ESCAPE '\\\\'
                ORDER BY s.student_id DESC
                LIMIT ? OFFSET ?
                """;
        JdbcUtils.recordSql(dataSql);
        try (Connection conn = dataSource.getConnection()) {
            long total = 0;
            try (PreparedStatement cps = conn.prepareStatement(countSql)) {
                cps.setString(1, likePattern);
                cps.setString(2, likePattern);
                cps.setString(3, likePattern);
                try (ResultSet crs = cps.executeQuery()) {
                    if (crs.next()) {
                        total = crs.getLong(1);
                    }
                }
            }
            List<Student> items = new ArrayList<>();
            try (PreparedStatement dps = conn.prepareStatement(dataSql)) {
                dps.setString(1, likePattern);
                dps.setString(2, likePattern);
                dps.setString(3, likePattern);
                dps.setInt(4, safeSize);
                dps.setInt(5, offset);
                try (ResultSet rs = dps.executeQuery()) {
                    while (rs.next()) {
                        items.add(mapRow(rs));
                    }
                }
            }
            return new Page<>(items, safePage, safeSize, total);
        } catch (SQLException e) {
            throw JdbcUtils.translateSqlException(e, "searching students");
        }
    }

    @Override
    public Student save(Student student) {
        String sql = """
                INSERT INTO students (department_id, full_name, email, year_of_study, headline)
                VALUES (?, ?, ?, ?, ?)
                """;
        JdbcUtils.recordSql(sql);
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)) {
            ps.setInt(1, student.getDepartmentId());
            ps.setString(2, student.getFullName());
            ps.setString(3, student.getEmail());
            ps.setString(4, student.getYearOfStudy().getDbValue());
            ps.setString(5, student.getHeadline());
            ps.executeUpdate();
            try (ResultSet keys = ps.getGeneratedKeys()) {
                if (keys.next()) {
                    student.setStudentId(keys.getInt(1));
                }
            }
            return findById(student.getStudentId()).orElse(student);
        } catch (SQLException e) {
            throw JdbcUtils.translateSqlException(e, "creating student");
        }
    }

    @Override
    public boolean update(Student student) {
        String sql = """
                UPDATE students
                SET department_id = ?, full_name = ?, email = ?, year_of_study = ?, headline = ?
                WHERE student_id = ?
                """;
        JdbcUtils.recordSql(sql);
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setInt(1, student.getDepartmentId());
            ps.setString(2, student.getFullName());
            ps.setString(3, student.getEmail());
            ps.setString(4, student.getYearOfStudy().getDbValue());
            ps.setString(5, student.getHeadline());
            ps.setInt(6, student.getStudentId());
            return ps.executeUpdate() > 0;
        } catch (SQLException e) {
            throw JdbcUtils.translateSqlException(e, "updating student");
        }
    }

    @Override
    public boolean deleteById(Integer id) {
        String sql = "DELETE FROM students WHERE student_id = ?";
        JdbcUtils.recordSql(sql);
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setInt(1, id);
            return ps.executeUpdate() > 0;
        } catch (SQLException e) {
            throw JdbcUtils.translateSqlException(e, "deleting student");
        }
    }

    private Student mapRow(ResultSet rs) throws SQLException {
        Timestamp ts = rs.getTimestamp("created_at");
        Student s = new Student(
                rs.getInt("student_id"),
                rs.getInt("department_id"),
                rs.getString("full_name"),
                rs.getString("email"),
                YearOfStudy.fromDbValue(rs.getString("year_of_study")),
                rs.getString("headline"),
                ts != null ? ts.toLocalDateTime() : null
        );
        s.setDepartmentName(rs.getString("department_name"));
        return s;
    }
}
