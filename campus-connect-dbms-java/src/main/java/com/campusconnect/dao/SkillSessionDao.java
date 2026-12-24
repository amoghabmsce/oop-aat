package com.campusconnect.dao;

import com.campusconnect.model.SkillSession;
import com.campusconnect.model.enums.SessionStatus;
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
 * Plain JDBC implementation of {@link Repository} for {@link SkillSession}.
 */
@Component
public class SkillSessionDao implements Repository<SkillSession, Integer> {

    private final DataSource dataSource;

    public SkillSessionDao(DataSource dataSource) {
        this.dataSource = dataSource;
    }

    @Override
    public Optional<SkillSession> findById(Integer id) {
        String sql = """
                SELECT ss.session_id, ss.request_id, ss.start_at, ss.end_at, ss.place, ss.status,
                       sp.title AS post_title, sp.author_id AS post_author_id, sr.from_student_id,
                       CONCAT(sa.full_name, ' & ', sf.full_name) AS participant_names
                FROM skill_sessions ss
                JOIN skill_requests sr ON sr.request_id = ss.request_id
                JOIN skill_posts sp ON sp.post_id = sr.post_id
                JOIN students sa ON sa.student_id = sp.author_id
                JOIN students sf ON sf.student_id = sr.from_student_id
                WHERE ss.session_id = ?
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
            throw JdbcUtils.translateSqlException(e, "finding skill session");
        }
    }

    @Override
    public List<SkillSession> findAll() {
        String sql = """
                SELECT ss.session_id, ss.request_id, ss.start_at, ss.end_at, ss.place, ss.status,
                       sp.title AS post_title, sp.author_id AS post_author_id, sr.from_student_id,
                       CONCAT(sa.full_name, ' & ', sf.full_name) AS participant_names
                FROM skill_sessions ss
                JOIN skill_requests sr ON sr.request_id = ss.request_id
                JOIN skill_posts sp ON sp.post_id = sr.post_id
                JOIN students sa ON sa.student_id = sp.author_id
                JOIN students sf ON sf.student_id = sr.from_student_id
                ORDER BY ss.start_at DESC
                """;
        JdbcUtils.recordSql(sql);
        List<SkillSession> list = new ArrayList<>();
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql);
             ResultSet rs = ps.executeQuery()) {
            while (rs.next()) {
                list.add(mapRow(rs));
            }
            return list;
        } catch (SQLException e) {
            throw JdbcUtils.translateSqlException(e, "listing skill sessions");
        }
    }

    @Override
    public SkillSession save(SkillSession session) {
        String sql = """
                INSERT INTO skill_sessions (request_id, start_at, end_at, place, status)
                VALUES (?, ?, ?, ?, ?)
                """;
        JdbcUtils.recordSql(sql);
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)) {
            ps.setInt(1, session.getRequestId());
            ps.setTimestamp(2, Timestamp.valueOf(session.getStartAt()));
            ps.setTimestamp(3, Timestamp.valueOf(session.getEndAt()));
            ps.setString(4, session.getPlace());
            ps.setString(5, session.getStatus().getDbValue());
            ps.executeUpdate();
            try (ResultSet keys = ps.getGeneratedKeys()) {
                if (keys.next()) {
                    session.setSessionId(keys.getInt(1));
                }
            }
            return findById(session.getSessionId()).orElse(session);
        } catch (SQLException e) {
            throw JdbcUtils.translateSqlException(e, "creating skill session");
        }
    }

    @Override
    public boolean update(SkillSession session) {
        String sql = """
                UPDATE skill_sessions
                SET start_at = ?, end_at = ?, place = ?, status = ?
                WHERE session_id = ?
                """;
        JdbcUtils.recordSql(sql);
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setTimestamp(1, Timestamp.valueOf(session.getStartAt()));
            ps.setTimestamp(2, Timestamp.valueOf(session.getEndAt()));
            ps.setString(3, session.getPlace());
            ps.setString(4, session.getStatus().getDbValue());
            ps.setInt(5, session.getSessionId());
            return ps.executeUpdate() > 0;
        } catch (SQLException e) {
            throw JdbcUtils.translateSqlException(e, "updating skill session");
        }
    }

    @Override
    public boolean deleteById(Integer id) {
        String sql = "DELETE FROM skill_sessions WHERE session_id = ?";
        JdbcUtils.recordSql(sql);
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setInt(1, id);
            return ps.executeUpdate() > 0;
        } catch (SQLException e) {
            throw JdbcUtils.translateSqlException(e, "deleting skill session");
        }
    }

    public boolean existsByRequestId(int requestId) {
        String sql = "SELECT 1 FROM skill_sessions WHERE request_id = ? LIMIT 1";
        JdbcUtils.recordSql(sql);
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setInt(1, requestId);
            try (ResultSet rs = ps.executeQuery()) {
                return rs.next();
            }
        } catch (SQLException e) {
            throw JdbcUtils.translateSqlException(e, "checking existing session");
        }
    }

    private SkillSession mapRow(ResultSet rs) throws SQLException {
        SkillSession session = new SkillSession(
                rs.getInt("session_id"),
                rs.getInt("request_id"),
                rs.getTimestamp("start_at").toLocalDateTime(),
                rs.getTimestamp("end_at").toLocalDateTime(),
                rs.getString("place"),
                SessionStatus.fromDbValue(rs.getString("status"))
        );
        session.setPostTitle(rs.getString("post_title"));
        session.setParticipantNames(rs.getString("participant_names"));
        session.setPostAuthorId(rs.getInt("post_author_id"));
        session.setFromStudentId(rs.getInt("from_student_id"));
        return session;
    }
}
