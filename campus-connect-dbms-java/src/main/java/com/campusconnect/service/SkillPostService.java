package com.campusconnect.service;

import com.campusconnect.dao.JdbcUtils;
import com.campusconnect.dao.SkillPostDao;
import com.campusconnect.exception.BusinessRuleException;
import com.campusconnect.exception.ResourceNotFoundException;
import com.campusconnect.model.Page;
import com.campusconnect.model.SkillPost;
import com.campusconnect.model.enums.PostStatus;
import org.springframework.stereotype.Service;

import javax.sql.DataSource;
import java.sql.Connection;
import java.sql.SQLException;
import java.util.List;

/**
 * Service for SkillPost CRUD.
 * Demonstrates explicit JDBC transaction management (setAutoCommit(false), commit, rollback).
 */
@Service
public class SkillPostService {

    private final DataSource dataSource;
    private final SkillPostDao skillPostDao;

    public SkillPostService(DataSource dataSource, SkillPostDao skillPostDao) {
        this.dataSource = dataSource;
        this.skillPostDao = skillPostDao;
    }

    public List<SkillPost> findAll() {
        return skillPostDao.findAll();
    }

    public Page<SkillPost> search(String query, int page, int size) {
        return skillPostDao.search(query == null ? "" : query, page, size);
    }

    public SkillPost findById(int id) {
        return skillPostDao.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("SkillPost", id));
    }

    /**
     * Inserts into skill_posts and skill_post_skills atomically in one JDBC transaction.
     */
    public SkillPost create(SkillPost post) {
        if (post.getSkillIds().size() > 5) {
            throw new BusinessRuleException("MAX_SKILLS_EXCEEDED", "A skill post can have at most 5 skills.");
        }
        Connection conn = null;
        try {
            conn = dataSource.getConnection();
            conn.setAutoCommit(false);
            SkillPost saved = skillPostDao.save(conn, post);
            conn.commit();
            return findById(saved.getId());
        } catch (SQLException e) {
            rollbackQuietly(conn);
            throw JdbcUtils.translateSqlException(e, "creating skill post");
        } finally {
            closeQuietly(conn);
        }
    }

    public SkillPost update(int id, int actingAsId, SkillPost updated) {
        SkillPost existing = findById(id);
        if (existing.getAuthorId() != actingAsId) {
            throw new BusinessRuleException("FORBIDDEN", "Only the post author can edit this skill post.", 403);
        }
        if (updated.getSkillIds().size() > 5) {
            throw new BusinessRuleException("MAX_SKILLS_EXCEEDED", "A skill post can have at most 5 skills.");
        }
        updated.setId(id);
        Connection conn = null;
        try {
            conn = dataSource.getConnection();
            conn.setAutoCommit(false);
            skillPostDao.update(conn, updated);
            conn.commit();
            return findById(id);
        } catch (SQLException e) {
            rollbackQuietly(conn);
            throw JdbcUtils.translateSqlException(e, "updating skill post");
        } finally {
            closeQuietly(conn);
        }
    }

    public SkillPost setStatus(int id, int actingAsId, PostStatus status) {
        SkillPost existing = findById(id);
        if (existing.getAuthorId() != actingAsId) {
            throw new BusinessRuleException("FORBIDDEN", "Only the post author can change post status.", 403);
        }
        existing.setStatus(status);
        skillPostDao.update(existing);
        return findById(id);
    }

    public void delete(int id, int actingAsId) {
        SkillPost existing = findById(id);
        if (actingAsId > 0 && existing.getAuthorId() != actingAsId) {
            throw new BusinessRuleException("FORBIDDEN", "Only the post author can delete this skill post.", 403);
        }
        if (!skillPostDao.deleteById(id)) {
            throw new ResourceNotFoundException("SkillPost", id);
        }
    }

    private void rollbackQuietly(Connection conn) {
        if (conn != null) {
            try {
                conn.rollback();
            } catch (SQLException ignored) {
            }
        }
    }

    private void closeQuietly(Connection conn) {
        if (conn != null) {
            try {
                conn.setAutoCommit(true);
                conn.close();
            } catch (SQLException ignored) {
            }
        }
    }
}
