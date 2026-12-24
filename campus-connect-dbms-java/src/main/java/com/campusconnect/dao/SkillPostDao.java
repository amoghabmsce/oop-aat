package com.campusconnect.dao;

import com.campusconnect.model.Page;
import com.campusconnect.model.SkillPost;
import com.campusconnect.model.enums.PostStatus;
import com.campusconnect.model.enums.PostType;
import org.springframework.stereotype.Component;

import javax.sql.DataSource;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.sql.Timestamp;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;

/**
 * Plain JDBC implementation of {@link Repository} and {@link Searchable} for {@link SkillPost}.
 */
@Component
public class SkillPostDao implements Repository<SkillPost, Integer>, Searchable<SkillPost> {

    private final DataSource dataSource;

    public SkillPostDao(DataSource dataSource) {
        this.dataSource = dataSource;
    }

    @Override
    public Optional<SkillPost> findById(Integer id) {
        String sql = """
                SELECT sp.post_id, sp.author_id, sp.category_id, sp.post_type, sp.title,
                       sp.description, sp.availability, sp.status, sp.created_at,
                       s.full_name AS author_name, c.name AS category_name
                FROM skill_posts sp
                JOIN students s ON s.student_id = sp.author_id
                JOIN skill_categories c ON c.category_id = sp.category_id
                WHERE sp.post_id = ?
                """;
        JdbcUtils.recordSql(sql);
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setInt(1, id);
            try (ResultSet rs = ps.executeQuery()) {
                if (rs.next()) {
                    SkillPost post = mapRow(rs);
                    loadSkills(conn, post);
                    return Optional.of(post);
                }
                return Optional.empty();
            }
        } catch (SQLException e) {
            throw JdbcUtils.translateSqlException(e, "finding skill post");
        }
    }

    @Override
    public List<SkillPost> findAll() {
        String sql = """
                SELECT sp.post_id, sp.author_id, sp.category_id, sp.post_type, sp.title,
                       sp.description, sp.availability, sp.status, sp.created_at,
                       s.full_name AS author_name, c.name AS category_name
                FROM skill_posts sp
                JOIN students s ON s.student_id = sp.author_id
                JOIN skill_categories c ON c.category_id = sp.category_id
                ORDER BY sp.created_at DESC
                """;
        JdbcUtils.recordSql(sql);
        List<SkillPost> list = new ArrayList<>();
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql);
             ResultSet rs = ps.executeQuery()) {
            while (rs.next()) {
                SkillPost post = mapRow(rs);
                loadSkills(conn, post);
                list.add(post);
            }
            return list;
        } catch (SQLException e) {
            throw JdbcUtils.translateSqlException(e, "listing skill posts");
        }
    }

    @Override
    public Page<SkillPost> search(String query, int page, int size) {
        int safePage = Math.max(1, page);
        int safeSize = Math.min(Math.max(1, size), 50);
        int offset = (safePage - 1) * safeSize;
        String likePattern = "%" + JdbcUtils.escapeLike(query) + "%";

        String countSql = """
                SELECT COUNT(*) FROM skill_posts sp
                JOIN skill_categories c ON c.category_id = sp.category_id
                WHERE sp.title LIKE ? ESCAPE '\\\\'
                   OR sp.description LIKE ? ESCAPE '\\\\'
                   OR c.name LIKE ? ESCAPE '\\\\'
                """;
        String dataSql = """
                SELECT sp.post_id, sp.author_id, sp.category_id, sp.post_type, sp.title,
                       sp.description, sp.availability, sp.status, sp.created_at,
                       s.full_name AS author_name, c.name AS category_name
                FROM skill_posts sp
                JOIN students s ON s.student_id = sp.author_id
                JOIN skill_categories c ON c.category_id = sp.category_id
                WHERE sp.title LIKE ? ESCAPE '\\\\'
                   OR sp.description LIKE ? ESCAPE '\\\\'
                   OR c.name LIKE ? ESCAPE '\\\\'
                ORDER BY sp.created_at DESC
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
            List<SkillPost> items = new ArrayList<>();
            try (PreparedStatement dps = conn.prepareStatement(dataSql)) {
                dps.setString(1, likePattern);
                dps.setString(2, likePattern);
                dps.setString(3, likePattern);
                dps.setInt(4, safeSize);
                dps.setInt(5, offset);
                try (ResultSet rs = dps.executeQuery()) {
                    while (rs.next()) {
                        SkillPost post = mapRow(rs);
                        loadSkills(conn, post);
                        items.add(post);
                    }
                }
            }
            return new Page<>(items, safePage, safeSize, total);
        } catch (SQLException e) {
            throw JdbcUtils.translateSqlException(e, "searching skill posts");
        }
    }

    @Override
    public SkillPost save(SkillPost post) {
        try (Connection conn = dataSource.getConnection()) {
            return save(conn, post);
        } catch (SQLException e) {
            throw JdbcUtils.translateSqlException(e, "saving skill post");
        }
    }

    /**
     * Transactional insert using an externally managed Connection.
     */
    public SkillPost save(Connection conn, SkillPost post) throws SQLException {
        String sql = """
                INSERT INTO skill_posts (author_id, category_id, post_type, title, description, availability, status)
                VALUES (?, ?, ?, ?, ?, ?, ?)
                """;
        JdbcUtils.recordSql(sql);
        try (PreparedStatement ps = conn.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)) {
            ps.setInt(1, post.getAuthorId());
            ps.setInt(2, post.getCategoryId());
            ps.setString(3, post.getPostType().getDbValue());
            ps.setString(4, post.getTitle());
            ps.setString(5, post.getDescription());
            ps.setString(6, post.getAvailability());
            ps.setString(7, post.getStatus().getDbValue());
            ps.executeUpdate();
            try (ResultSet keys = ps.getGeneratedKeys()) {
                if (keys.next()) {
                    post.setId(keys.getInt(1));
                }
            }
        }
        replacePostSkills(conn, post.getId(), post.getSkillIds());
        return post;
    }

    @Override
    public boolean update(SkillPost post) {
        try (Connection conn = dataSource.getConnection()) {
            return update(conn, post);
        } catch (SQLException e) {
            throw JdbcUtils.translateSqlException(e, "updating skill post");
        }
    }

    /**
     * Transactional update using an externally managed Connection.
     */
    public boolean update(Connection conn, SkillPost post) throws SQLException {
        String sql = """
                UPDATE skill_posts
                SET category_id = ?, post_type = ?, title = ?, description = ?, availability = ?, status = ?
                WHERE post_id = ?
                """;
        JdbcUtils.recordSql(sql);
        int updated;
        try (PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setInt(1, post.getCategoryId());
            ps.setString(2, post.getPostType().getDbValue());
            ps.setString(3, post.getTitle());
            ps.setString(4, post.getDescription());
            ps.setString(5, post.getAvailability());
            ps.setString(6, post.getStatus().getDbValue());
            ps.setInt(7, post.getId());
            updated = ps.executeUpdate();
        }
        if (updated > 0) {
            replacePostSkills(conn, post.getId(), post.getSkillIds());
        }
        return updated > 0;
    }

    @Override
    public boolean deleteById(Integer id) {
        String sql = "DELETE FROM skill_posts WHERE post_id = ?";
        JdbcUtils.recordSql(sql);
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setInt(1, id);
            return ps.executeUpdate() > 0;
        } catch (SQLException e) {
            throw JdbcUtils.translateSqlException(e, "deleting skill post");
        }
    }

    private void replacePostSkills(Connection conn, int postId, Set<Integer> skillIds) throws SQLException {
        String delSql = "DELETE FROM skill_post_skills WHERE post_id = ?";
        try (PreparedStatement dps = conn.prepareStatement(delSql)) {
            dps.setInt(1, postId);
            dps.executeUpdate();
        }
        if (skillIds == null || skillIds.isEmpty()) {
            return;
        }
        String insSql = "INSERT INTO skill_post_skills (post_id, skill_id) VALUES (?, ?)";
        try (PreparedStatement ips = conn.prepareStatement(insSql)) {
            for (Integer skillId : skillIds) {
                ips.setInt(1, postId);
                ips.setInt(2, skillId);
                ips.addBatch();
            }
            ips.executeBatch();
        }
    }

    private void loadSkills(Connection conn, SkillPost post) throws SQLException {
        String sql = """
                SELECT sk.skill_id, sk.name
                FROM skill_post_skills sps
                JOIN skills sk ON sk.skill_id = sps.skill_id
                WHERE sps.post_id = ?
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
        post.setSkillIds(ids);
        post.setSkillNames(names);
    }

    private SkillPost mapRow(ResultSet rs) throws SQLException {
        Timestamp ts = rs.getTimestamp("created_at");
        SkillPost post = new SkillPost(
                rs.getInt("post_id"),
                rs.getInt("author_id"),
                rs.getInt("category_id"),
                PostType.fromDbValue(rs.getString("post_type")),
                rs.getString("title"),
                rs.getString("description"),
                rs.getString("availability"),
                PostStatus.fromDbValue(rs.getString("status")),
                ts != null ? ts.toLocalDateTime() : null,
                Set.of()
        );
        post.setAuthorName(rs.getString("author_name"));
        post.setCategoryName(rs.getString("category_name"));
        return post;
    }
}
