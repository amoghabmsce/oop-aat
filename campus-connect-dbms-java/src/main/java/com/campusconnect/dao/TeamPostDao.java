package com.campusconnect.dao;

import com.campusconnect.model.Page;
import com.campusconnect.model.TeamMember;
import com.campusconnect.model.TeamPost;
import com.campusconnect.model.enums.PostStatus;
import com.campusconnect.model.enums.TeamMemberStatus;
import org.springframework.stereotype.Component;

import javax.sql.DataSource;
import java.sql.Connection;
import java.sql.Date;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.sql.Timestamp;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;

/**
 * Plain JDBC implementation of {@link Repository} and {@link Searchable} for {@link TeamPost},
 * plus team_members operations.
 */
@Component
public class TeamPostDao implements Repository<TeamPost, Integer>, Searchable<TeamPost> {

    private final DataSource dataSource;

    public TeamPostDao(DataSource dataSource) {
        this.dataSource = dataSource;
    }

    @Override
    public Optional<TeamPost> findById(Integer id) {
        String sql = """
                SELECT tp.team_post_id, tp.host_id, tp.title, tp.event_name, tp.event_date,
                       tp.event_location, tp.description, tp.team_size, tp.apply_by, tp.status, tp.created_at,
                       s.full_name AS host_name,
                       (SELECT COUNT(*) FROM team_members tm
                        WHERE tm.team_post_id = tp.team_post_id AND tm.status = 'member') AS admitted_count
                FROM team_posts tp
                JOIN students s ON s.student_id = tp.host_id
                WHERE tp.team_post_id = ?
                """;
        JdbcUtils.recordSql(sql);
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setInt(1, id);
            try (ResultSet rs = ps.executeQuery()) {
                if (rs.next()) {
                    TeamPost post = mapRow(rs);
                    loadSkills(conn, post);
                    return Optional.of(post);
                }
                return Optional.empty();
            }
        } catch (SQLException e) {
            throw JdbcUtils.translateSqlException(e, "finding team post");
        }
    }

    @Override
    public List<TeamPost> findAll() {
        String sql = """
                SELECT tp.team_post_id, tp.host_id, tp.title, tp.event_name, tp.event_date,
                       tp.event_location, tp.description, tp.team_size, tp.apply_by, tp.status, tp.created_at,
                       s.full_name AS host_name,
                       (SELECT COUNT(*) FROM team_members tm
                        WHERE tm.team_post_id = tp.team_post_id AND tm.status = 'member') AS admitted_count
                FROM team_posts tp
                JOIN students s ON s.student_id = tp.host_id
                ORDER BY tp.event_date ASC
                """;
        JdbcUtils.recordSql(sql);
        List<TeamPost> list = new ArrayList<>();
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql);
             ResultSet rs = ps.executeQuery()) {
            while (rs.next()) {
                TeamPost post = mapRow(rs);
                loadSkills(conn, post);
                list.add(post);
            }
            return list;
        } catch (SQLException e) {
            throw JdbcUtils.translateSqlException(e, "listing team posts");
        }
    }

    @Override
    public Page<TeamPost> search(String query, int page, int size) {
        int safePage = Math.max(1, page);
        int safeSize = Math.min(Math.max(1, size), 50);
        int offset = (safePage - 1) * safeSize;
        String likePattern = "%" + JdbcUtils.escapeLike(query) + "%";

        String countSql = """
                SELECT COUNT(*) FROM team_posts tp
                WHERE tp.title LIKE ? ESCAPE '\\\\'
                   OR tp.event_name LIKE ? ESCAPE '\\\\'
                """;
        String dataSql = """
                SELECT tp.team_post_id, tp.host_id, tp.title, tp.event_name, tp.event_date,
                       tp.event_location, tp.description, tp.team_size, tp.apply_by, tp.status, tp.created_at,
                       s.full_name AS host_name,
                       (SELECT COUNT(*) FROM team_members tm
                        WHERE tm.team_post_id = tp.team_post_id AND tm.status = 'member') AS admitted_count
                FROM team_posts tp
                JOIN students s ON s.student_id = tp.host_id
                WHERE tp.title LIKE ? ESCAPE '\\\\'
                   OR tp.event_name LIKE ? ESCAPE '\\\\'
                ORDER BY tp.event_date ASC
                LIMIT ? OFFSET ?
                """;
        JdbcUtils.recordSql(dataSql);
        try (Connection conn = dataSource.getConnection()) {
            long total = 0;
            try (PreparedStatement cps = conn.prepareStatement(countSql)) {
                cps.setString(1, likePattern);
                cps.setString(2, likePattern);
                try (ResultSet crs = cps.executeQuery()) {
                    if (crs.next()) {
                        total = crs.getLong(1);
                    }
                }
            }
            List<TeamPost> items = new ArrayList<>();
            try (PreparedStatement dps = conn.prepareStatement(dataSql)) {
                dps.setString(1, likePattern);
                dps.setString(2, likePattern);
                dps.setInt(3, safeSize);
                dps.setInt(4, offset);
                try (ResultSet rs = dps.executeQuery()) {
                    while (rs.next()) {
                        TeamPost post = mapRow(rs);
                        loadSkills(conn, post);
                        items.add(post);
                    }
                }
            }
            return new Page<>(items, safePage, safeSize, total);
        } catch (SQLException e) {
            throw JdbcUtils.translateSqlException(e, "searching team posts");
        }
    }

    @Override
    public TeamPost save(TeamPost post) {
        try (Connection conn = dataSource.getConnection()) {
            return save(conn, post);
        } catch (SQLException e) {
            throw JdbcUtils.translateSqlException(e, "saving team post");
        }
    }

    public TeamPost save(Connection conn, TeamPost post) throws SQLException {
        String sql = """
                INSERT INTO team_posts (host_id, title, event_name, event_date, event_location,
                                        description, team_size, apply_by, status)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                """;
        JdbcUtils.recordSql(sql);
        try (PreparedStatement ps = conn.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)) {
            ps.setInt(1, post.getAuthorId());
            ps.setString(2, post.getTitle());
            ps.setString(3, post.getEventName());
            ps.setDate(4, Date.valueOf(post.getEventDate()));
            ps.setString(5, post.getEventLocation());
            ps.setString(6, post.getDescription());
            ps.setInt(7, post.getTeamSize());
            ps.setDate(8, Date.valueOf(post.getApplyBy()));
            ps.setString(9, post.getStatus().getDbValue());
            ps.executeUpdate();
            try (ResultSet keys = ps.getGeneratedKeys()) {
                if (keys.next()) {
                    post.setId(keys.getInt(1));
                }
            }
        }
        replaceTeamSkills(conn, post.getId(), post.getRequiredSkillIds());
        return post;
    }

    @Override
    public boolean update(TeamPost post) {
        try (Connection conn = dataSource.getConnection()) {
            return update(conn, post);
        } catch (SQLException e) {
            throw JdbcUtils.translateSqlException(e, "updating team post");
        }
    }

    public boolean update(Connection conn, TeamPost post) throws SQLException {
        String sql = """
                UPDATE team_posts
                SET title = ?, event_name = ?, event_date = ?, event_location = ?,
                    description = ?, team_size = ?, apply_by = ?, status = ?
                WHERE team_post_id = ?
                """;
        JdbcUtils.recordSql(sql);
        int updated;
        try (PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, post.getTitle());
            ps.setString(2, post.getEventName());
            ps.setDate(3, Date.valueOf(post.getEventDate()));
            ps.setString(4, post.getEventLocation());
            ps.setString(5, post.getDescription());
            ps.setInt(6, post.getTeamSize());
            ps.setDate(7, Date.valueOf(post.getApplyBy()));
            ps.setString(8, post.getStatus().getDbValue());
            ps.setInt(9, post.getId());
            updated = ps.executeUpdate();
        }
        if (updated > 0) {
            replaceTeamSkills(conn, post.getId(), post.getRequiredSkillIds());
        }
        return updated > 0;
    }

    @Override
    public boolean deleteById(Integer id) {
        String sql = "DELETE FROM team_posts WHERE team_post_id = ?";
        JdbcUtils.recordSql(sql);
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setInt(1, id);
            return ps.executeUpdate() > 0;
        } catch (SQLException e) {
            throw JdbcUtils.translateSqlException(e, "deleting team post");
        }
    }

    // --- Team Members ---

    public List<TeamMember> findMembers(int teamPostId) {
        String sql = """
                SELECT tm.team_post_id, tm.student_id, tm.status, tm.applied_at,
                       s.full_name AS student_name, d.name AS department_name
                FROM team_members tm
                JOIN students s ON s.student_id = tm.student_id
                JOIN departments d ON d.department_id = s.department_id
                WHERE tm.team_post_id = ?
                ORDER BY tm.applied_at ASC
                """;
        JdbcUtils.recordSql(sql);
        List<TeamMember> list = new ArrayList<>();
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setInt(1, teamPostId);
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    Timestamp ts = rs.getTimestamp("applied_at");
                    TeamMember member = new TeamMember(
                            rs.getInt("team_post_id"),
                            rs.getInt("student_id"),
                            TeamMemberStatus.fromDbValue(rs.getString("status")),
                            ts != null ? ts.toLocalDateTime() : null
                    );
                    member.setStudentName(rs.getString("student_name"));
                    member.setDepartmentName(rs.getString("department_name"));
                    list.add(member);
                }
            }
            return list;
        } catch (SQLException e) {
            throw JdbcUtils.translateSqlException(e, "listing team members");
        }
    }

    public int countAdmittedMembers(int teamPostId) {
        String sql = "SELECT COUNT(*) FROM team_members WHERE team_post_id = ? AND status = 'member'";
        JdbcUtils.recordSql(sql);
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setInt(1, teamPostId);
            try (ResultSet rs = ps.executeQuery()) {
                return rs.next() ? rs.getInt(1) : 0;
            }
        } catch (SQLException e) {
            throw JdbcUtils.translateSqlException(e, "counting admitted team members");
        }
    }

    public TeamMember applyToTeam(int teamPostId, int studentId) {
        String sql = "INSERT INTO team_members (team_post_id, student_id, status) VALUES (?, ?, 'pending')";
        JdbcUtils.recordSql(sql);
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setInt(1, teamPostId);
            ps.setInt(2, studentId);
            ps.executeUpdate();
            return new TeamMember(teamPostId, studentId, TeamMemberStatus.PENDING, null);
        } catch (SQLException e) {
            throw JdbcUtils.translateSqlException(e, "applying to team");
        }
    }

    public boolean updateMemberStatus(int teamPostId, int studentId, TeamMemberStatus status) {
        String sql = "UPDATE team_members SET status = ? WHERE team_post_id = ? AND student_id = ?";
        JdbcUtils.recordSql(sql);
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, status.getDbValue());
            ps.setInt(2, teamPostId);
            ps.setInt(3, studentId);
            return ps.executeUpdate() > 0;
        } catch (SQLException e) {
            throw JdbcUtils.translateSqlException(e, "updating team member status");
        }
    }

    public Optional<TeamMember> findMember(int teamPostId, int studentId) {
        String sql = """
                SELECT tm.team_post_id, tm.student_id, tm.status, tm.applied_at,
                       s.full_name AS student_name, d.name AS department_name
                FROM team_members tm
                JOIN students s ON s.student_id = tm.student_id
                JOIN departments d ON d.department_id = s.department_id
                WHERE tm.team_post_id = ? AND tm.student_id = ?
                """;
        JdbcUtils.recordSql(sql);
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setInt(1, teamPostId);
            ps.setInt(2, studentId);
            try (ResultSet rs = ps.executeQuery()) {
                if (rs.next()) {
                    Timestamp ts = rs.getTimestamp("applied_at");
                    TeamMember member = new TeamMember(
                            rs.getInt("team_post_id"),
                            rs.getInt("student_id"),
                            TeamMemberStatus.fromDbValue(rs.getString("status")),
                            ts != null ? ts.toLocalDateTime() : null
                    );
                    member.setStudentName(rs.getString("student_name"));
                    member.setDepartmentName(rs.getString("department_name"));
                    return Optional.of(member);
                }
                return Optional.empty();
            }
        } catch (SQLException e) {
            throw JdbcUtils.translateSqlException(e, "finding team member");
        }
    }

    public boolean deleteMember(int teamPostId, int studentId) {
        String sql = "DELETE FROM team_members WHERE team_post_id = ? AND student_id = ?";
        JdbcUtils.recordSql(sql);
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setInt(1, teamPostId);
            ps.setInt(2, studentId);
            return ps.executeUpdate() > 0;
        } catch (SQLException e) {
            throw JdbcUtils.translateSqlException(e, "withdrawing team application");
        }
    }

    public java.util.Map<Integer, TeamMemberStatus> findApplicationStatusesByStudent(int studentId) {
        String sql = "SELECT team_post_id, status FROM team_members WHERE student_id = ?";
        JdbcUtils.recordSql(sql);
        java.util.Map<Integer, TeamMemberStatus> map = new java.util.HashMap<>();
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setInt(1, studentId);
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    map.put(rs.getInt("team_post_id"), TeamMemberStatus.fromDbValue(rs.getString("status")));
                }
            }
            return map;
        } catch (SQLException e) {
            throw JdbcUtils.translateSqlException(e, "listing student team applications");
        }
    }

    public int closeExpiredTeams(LocalDate today) {
        String sql = "UPDATE team_posts SET status = 'closed' WHERE status = 'open' AND apply_by < ?";
        JdbcUtils.recordSql(sql);
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setDate(1, Date.valueOf(today));
            return ps.executeUpdate();
        } catch (SQLException e) {
            throw JdbcUtils.translateSqlException(e, "closing expired team posts");
        }
    }

    private void replaceTeamSkills(Connection conn, int teamPostId, Set<Integer> skillIds) throws SQLException {
        String delSql = "DELETE FROM team_post_skills WHERE team_post_id = ?";
        try (PreparedStatement dps = conn.prepareStatement(delSql)) {
            dps.setInt(1, teamPostId);
            dps.executeUpdate();
        }
        if (skillIds == null || skillIds.isEmpty()) {
            return;
        }
        String insSql = "INSERT INTO team_post_skills (team_post_id, skill_id) VALUES (?, ?)";
        try (PreparedStatement ips = conn.prepareStatement(insSql)) {
            for (Integer skillId : skillIds) {
                ips.setInt(1, teamPostId);
                ips.setInt(2, skillId);
                ips.addBatch();
            }
            ips.executeBatch();
        }
    }

    private void loadSkills(Connection conn, TeamPost post) throws SQLException {
        String sql = """
                SELECT sk.skill_id, sk.name
                FROM team_post_skills tps
                JOIN skills sk ON sk.skill_id = tps.skill_id
                WHERE tps.team_post_id = ?
                ORDER BY sk.name ASC
                """;
        Set<Integer> ids = new LinkedHashSet<>();
        Set<String> names = new LinkedHashSet<>();
        try (PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setInt(1, post.getId());
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    ids.add(rs.getInt("skill_id"));
                    names.add(rs.getString("name"));
                }
            }
        }
        post.setRequiredSkillIds(ids);
        post.setRequiredSkillNames(names);
    }

    private TeamPost mapRow(ResultSet rs) throws SQLException {
        Timestamp ts = rs.getTimestamp("created_at");
        TeamPost post = new TeamPost(
                rs.getInt("team_post_id"),
                rs.getInt("host_id"),
                rs.getString("title"),
                rs.getString("event_name"),
                rs.getDate("event_date").toLocalDate(),
                rs.getDate("apply_by").toLocalDate(),
                rs.getString("event_location"),
                rs.getString("description"),
                rs.getInt("team_size"),
                PostStatus.fromDbValue(rs.getString("status")),
                ts != null ? ts.toLocalDateTime() : null,
                Set.of()
        );
        post.setHostName(rs.getString("host_name"));
        post.setAdmittedCount(rs.getInt("admitted_count"));
        return post;
    }
}
