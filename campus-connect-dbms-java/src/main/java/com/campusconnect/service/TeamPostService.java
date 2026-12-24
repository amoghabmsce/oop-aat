package com.campusconnect.service;

import com.campusconnect.dao.JdbcUtils;
import com.campusconnect.dao.TeamPostDao;
import com.campusconnect.exception.BusinessRuleException;
import com.campusconnect.exception.DuplicateResourceException;
import com.campusconnect.exception.ResourceNotFoundException;
import com.campusconnect.exception.SelfRequestException;
import com.campusconnect.exception.TeamFullException;
import com.campusconnect.model.Page;
import com.campusconnect.model.TeamMember;
import com.campusconnect.model.TeamPost;
import com.campusconnect.model.enums.PostStatus;
import com.campusconnect.model.enums.TeamMemberStatus;
import org.springframework.stereotype.Service;

import javax.sql.DataSource;
import java.sql.Connection;
import java.sql.SQLException;
import java.time.LocalDate;
import java.util.List;

/**
 * Service for TeamPost and TeamMember business rules in Java:
 * - Host cannot apply to their own team.
 * - Admitting a member cannot exceed team_size.
 */
@Service
public class TeamPostService {

    private final DataSource dataSource;
    private final TeamPostDao teamPostDao;

    public TeamPostService(DataSource dataSource, TeamPostDao teamPostDao) {
        this.dataSource = dataSource;
        this.teamPostDao = teamPostDao;
    }

    public List<TeamPost> findAll() {
        return teamPostDao.findAll();
    }

    public Page<TeamPost> search(String query, int page, int size) {
        return teamPostDao.search(query == null ? "" : query, page, size);
    }

    public TeamPost findById(int id) {
        return teamPostDao.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("TeamPost", id));
    }

    public TeamPost create(TeamPost post) {
        Connection conn = null;
        try {
            conn = dataSource.getConnection();
            conn.setAutoCommit(false);
            TeamPost saved = teamPostDao.save(conn, post);
            conn.commit();
            return findById(saved.getId());
        } catch (SQLException e) {
            if (conn != null) {
                try {
                    conn.rollback();
                } catch (SQLException ignored) {
                }
            }
            throw JdbcUtils.translateSqlException(e, "creating team post");
        } finally {
            if (conn != null) {
                try {
                    conn.setAutoCommit(true);
                    conn.close();
                } catch (SQLException ignored) {
                }
            }
        }
    }

    public TeamPost update(int id, int actingAsId, TeamPost updated) {
        TeamPost existing = findById(id);
        if (existing.getAuthorId() != actingAsId) {
            throw new BusinessRuleException("FORBIDDEN", "Only the team host can edit this team post.", 403);
        }
        updated.setId(id);
        teamPostDao.update(updated);
        return findById(id);
    }

    public TeamPost setStatus(int id, int actingAsId, PostStatus status) {
        TeamPost existing = findById(id);
        if (existing.getAuthorId() != actingAsId) {
            throw new BusinessRuleException("FORBIDDEN", "Only the team host can change team status.", 403);
        }
        existing.setStatus(status);
        teamPostDao.update(existing);
        return findById(id);
    }

    public void delete(int id, int actingAsId) {
        TeamPost existing = findById(id);
        if (actingAsId > 0 && existing.getAuthorId() != actingAsId) {
            throw new BusinessRuleException("FORBIDDEN", "Only the team host can delete this team post.", 403);
        }
        if (!teamPostDao.deleteById(id)) {
            throw new ResourceNotFoundException("TeamPost", id);
        }
    }

    public List<TeamMember> getMembers(int teamPostId) {
        findById(teamPostId);
        return teamPostDao.findMembers(teamPostId);
    }

    public TeamMember apply(int teamPostId, int studentId) {
        TeamPost team = findById(teamPostId);
        if (!team.isOpen()) {
            throw new BusinessRuleException("TEAM_CLOSED", "This team post is closed for applications.");
        }
        if (team.getAuthorId() == studentId) {
            throw new SelfRequestException("The team host cannot apply to their own team.");
        }
        int currentAdmitted = teamPostDao.countAdmittedMembers(teamPostId);
        if (1 + currentAdmitted >= team.getTeamSize()) {
            throw new TeamFullException(teamPostId, team.getTeamSize());
        }
        if (teamPostDao.findMember(teamPostId, studentId).isPresent()) {
            throw new DuplicateResourceException("You have already applied to this team.");
        }
        return teamPostDao.applyToTeam(teamPostId, studentId);
    }

    public void admitMember(int teamPostId, int actingAsId, int studentId) {
        TeamPost team = findById(teamPostId);
        if (actingAsId > 0 && team.getAuthorId() != actingAsId) {
            throw new BusinessRuleException("FORBIDDEN", "Only the team host can admit applicants.", 403);
        }
        if (!team.isOpen()) {
            throw new BusinessRuleException("TEAM_CLOSED", "Cannot admit members to a closed team.");
        }
        TeamMember member = teamPostDao.findMember(teamPostId, studentId)
                .orElseThrow(() -> new ResourceNotFoundException("TeamMember", teamPostId + ":" + studentId));
        if (member.getStatus() != TeamMemberStatus.PENDING) {
            throw new BusinessRuleException("INVALID_STATUS_TRANSITION", "Only pending applications can be admitted.");
        }
        int currentAdmitted = teamPostDao.countAdmittedMembers(teamPostId);
        // Host takes 1 seat, so occupied seats = 1 + admitted members
        if (1 + currentAdmitted >= team.getTeamSize()) {
            throw new TeamFullException(teamPostId, team.getTeamSize());
        }
        teamPostDao.updateMemberStatus(teamPostId, studentId, TeamMemberStatus.MEMBER);
    }

    public void declineMember(int teamPostId, int actingAsId, int studentId) {
        TeamPost team = findById(teamPostId);
        if (actingAsId > 0 && team.getAuthorId() != actingAsId) {
            throw new BusinessRuleException("FORBIDDEN", "Only the team host can decline applicants.", 403);
        }
        TeamMember member = teamPostDao.findMember(teamPostId, studentId)
                .orElseThrow(() -> new ResourceNotFoundException("TeamMember", teamPostId + ":" + studentId));
        if (member.getStatus() != TeamMemberStatus.PENDING) {
            throw new BusinessRuleException("INVALID_STATUS_TRANSITION", "Only pending applications can be declined.");
        }
        teamPostDao.updateMemberStatus(teamPostId, studentId, TeamMemberStatus.DECLINED);
    }

    public void withdrawApplication(int teamPostId, int actingAsId, int studentId) {
        if (actingAsId != studentId) {
            throw new BusinessRuleException("FORBIDDEN", "You can only withdraw your own application.", 403);
        }
        TeamMember member = teamPostDao.findMember(teamPostId, studentId)
                .orElseThrow(() -> new ResourceNotFoundException("TeamMember", teamPostId + ":" + studentId));
        if (member.getStatus() != TeamMemberStatus.PENDING) {
            throw new BusinessRuleException("INVALID_STATUS_TRANSITION",
                    "Only pending applications can be withdrawn.");
        }
        teamPostDao.deleteMember(teamPostId, studentId);
    }

    public int closeExpiredTeams() {
        return teamPostDao.closeExpiredTeams(LocalDate.now());
    }
}
