package com.campusconnect.dao;

import com.campusconnect.model.SkillRequest;
import com.campusconnect.model.enums.RequestStatus;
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
 * Plain JDBC implementation of {@link Repository} for {@link SkillRequest}.
 */
@Component
public class SkillRequestDao implements Repository<SkillRequest, Integer> {

    private final DataSource dataSource;

    public SkillRequestDao(DataSource dataSource) {
        this.dataSource = dataSource;
    }

    @Override
    public Optional<SkillRequest> findById(Integer id) {
        String sql = """
                SELECT sr.request_id, sr.post_id, sr.from_student_id, sr.message, sr.status, sr.created_at,
                       sp.title AS post_title, sp.status AS post_status, sp.author_id AS post_author_id,
                       sa.full_name AS post_author_name, sf.full_name AS from_student_name,
                       EXISTS(SELECT 1 FROM skill_sessions ss WHERE ss.request_id = sr.request_id) AS has_session
                FROM skill_requests sr
                JOIN skill_posts sp ON sp.post_id = sr.post_id
                JOIN students sa ON sa.student_id = sp.author_id
                JOIN students sf ON sf.student_id = sr.from_student_id
                WHERE sr.request_id = ?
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
            throw JdbcUtils.translateSqlException(e, "finding skill request");
        }
    }

    @Override
    public List<SkillRequest> findAll() {
        String sql = """
                SELECT sr.request_id, sr.post_id, sr.from_student_id, sr.message, sr.status, sr.created_at,
                       sp.title AS post_title, sp.status AS post_status, sp.author_id AS post_author_id,
                       sa.full_name AS post_author_name, sf.full_name AS from_student_name,
                       EXISTS(SELECT 1 FROM skill_sessions ss WHERE ss.request_id = sr.request_id) AS has_session
                FROM skill_requests sr
                JOIN skill_posts sp ON sp.post_id = sr.post_id
                JOIN students sa ON sa.student_id = sp.author_id
                JOIN students sf ON sf.student_id = sr.from_student_id
                ORDER BY sr.created_at DESC
                """;
        JdbcUtils.recordSql(sql);
        List<SkillRequest> list = new ArrayList<>();
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql);
             ResultSet rs = ps.executeQuery()) {
            while (rs.next()) {
                list.add(mapRow(rs));
            }
            return list;
        } catch (SQLException e) {
            throw JdbcUtils.translateSqlException(e, "listing skill requests");
        }
    }

    public int countPendingByStudent(int studentId) {
        String sql = "SELECT COUNT(*) FROM skill_requests WHERE from_student_id = ? AND status = 'pending'";
        JdbcUtils.recordSql(sql);
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setInt(1, studentId);
            try (ResultSet rs = ps.executeQuery()) {
                return rs.next() ? rs.getInt(1) : 0;
            }
        } catch (SQLException e) {
            throw JdbcUtils.translateSqlException(e, "counting pending requests");
        }
    }

    public boolean existsByPostAndStudent(int postId, int studentId) {
        String sql = "SELECT 1 FROM skill_requests WHERE post_id = ? AND from_student_id = ? LIMIT 1";
        JdbcUtils.recordSql(sql);
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setInt(1, postId);
            ps.setInt(2, studentId);
            try (ResultSet rs = ps.executeQuery()) {
                return rs.next();
            }
        } catch (SQLException e) {
            throw JdbcUtils.translateSqlException(e, "checking duplicate skill request");
        }
    }

    public java.util.Set<Integer> findRequestedPostIdsByStudent(int studentId) {
        String sql = "SELECT post_id FROM skill_requests WHERE from_student_id = ?";
        JdbcUtils.recordSql(sql);
        java.util.Set<Integer> ids = new java.util.HashSet<>();
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setInt(1, studentId);
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    ids.add(rs.getInt("post_id"));
                }
            }
            return ids;
        } catch (SQLException e) {
            throw JdbcUtils.translateSqlException(e, "listing requested post ids");
        }
    }

    @Override
    public SkillRequest save(SkillRequest request) {
        String sql = """
                INSERT INTO skill_requests (post_id, from_student_id, message, status)
                VALUES (?, ?, ?, ?)
                """;
        JdbcUtils.recordSql(sql);
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)) {
            ps.setInt(1, request.getPostId());
            ps.setInt(2, request.getFromStudentId());
            ps.setString(3, request.getMessage());
            ps.setString(4, request.getStatus().getDbValue());
            ps.executeUpdate();
            try (ResultSet keys = ps.getGeneratedKeys()) {
                if (keys.next()) {
                    request.setRequestId(keys.getInt(1));
                }
            }
            return findById(request.getRequestId()).orElse(request);
        } catch (SQLException e) {
            throw JdbcUtils.translateSqlException(e, "creating skill request");
        }
    }

    @Override
    public boolean update(SkillRequest request) {
        String sql = "UPDATE skill_requests SET message = ?, status = ? WHERE request_id = ?";
        JdbcUtils.recordSql(sql);
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, request.getMessage());
            ps.setString(2, request.getStatus().getDbValue());
            ps.setInt(3, request.getRequestId());
            return ps.executeUpdate() > 0;
        } catch (SQLException e) {
            throw JdbcUtils.translateSqlException(e, "updating skill request");
        }
    }

    @Override
    public boolean deleteById(Integer id) {
        String sql = "DELETE FROM skill_requests WHERE request_id = ?";
        JdbcUtils.recordSql(sql);
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setInt(1, id);
            return ps.executeUpdate() > 0;
        } catch (SQLException e) {
            throw JdbcUtils.translateSqlException(e, "deleting skill request");
        }
    }

    private SkillRequest mapRow(ResultSet rs) throws SQLException {
        Timestamp ts = rs.getTimestamp("created_at");
        SkillRequest req = new SkillRequest(
                rs.getInt("request_id"),
                rs.getInt("post_id"),
                rs.getInt("from_student_id"),
                rs.getString("message"),
                RequestStatus.fromDbValue(rs.getString("status")),
                ts != null ? ts.toLocalDateTime() : null
        );
        req.setPostTitle(rs.getString("post_title"));
        req.setPostStatus(rs.getString("post_status"));
        req.setPostAuthorId(rs.getInt("post_author_id"));
        req.setPostAuthorName(rs.getString("post_author_name"));
        req.setFromStudentName(rs.getString("from_student_name"));
        req.setHasSession(rs.getBoolean("has_session"));
        return req;
    }
}
