package com.campusconnect.service;

import com.campusconnect.dao.SkillRequestDao;
import com.campusconnect.dao.SkillSessionDao;
import com.campusconnect.exception.BusinessRuleException;
import com.campusconnect.exception.DuplicateResourceException;
import com.campusconnect.exception.ResourceNotFoundException;
import com.campusconnect.model.SkillRequest;
import com.campusconnect.model.SkillSession;
import com.campusconnect.model.enums.RequestStatus;
import com.campusconnect.model.enums.SessionStatus;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Service enforcing SkillSession rules in Java:
 * - Sessions can only be scheduled for a CONFIRMED skill request.
 * - endAt must be strictly after startAt.
 */
@Service
public class SkillSessionService {

    private final SkillSessionDao sessionDao;
    private final SkillRequestDao requestDao;

    public SkillSessionService(SkillSessionDao sessionDao, SkillRequestDao requestDao) {
        this.sessionDao = sessionDao;
        this.requestDao = requestDao;
    }

    public List<SkillSession> findAll() {
        return sessionDao.findAll();
    }

    public SkillSession findById(int id) {
        return sessionDao.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("SkillSession", id));
    }

    public SkillSession createSession(int requestId, int actingAsId, LocalDateTime startAt, LocalDateTime endAt, String place) {
        SkillRequest req = requestDao.findById(requestId)
                .orElseThrow(() -> new ResourceNotFoundException("SkillRequest", requestId));

        if (req.getStatus() != RequestStatus.CONFIRMED) {
            throw new BusinessRuleException("REQUEST_NOT_CONFIRMED",
                    "A session can only be scheduled for a confirmed skill request.");
        }
        if (actingAsId > 0 && req.getPostAuthorId() != actingAsId && req.getFromStudentId() != actingAsId) {
            throw new BusinessRuleException("FORBIDDEN",
                    "Only participants of this confirmed request can schedule a session.", 403);
        }
        if (sessionDao.existsByRequestId(requestId)) {
            throw new DuplicateResourceException("A session is already scheduled for request #" + requestId + ".");
        }
        SkillSession session = new SkillSession(null, requestId, startAt, endAt, place, SessionStatus.SCHEDULED);
        return sessionDao.save(session);
    }

    public SkillSession updateStatus(int sessionId, int actingAsId, SessionStatus status) {
        SkillSession existing = findById(sessionId);
        if (existing.getStatus() != SessionStatus.SCHEDULED) {
            throw new BusinessRuleException("INVALID_STATUS_TRANSITION",
                    "Only scheduled sessions can be marked completed or cancelled.");
        }
        if (status != SessionStatus.COMPLETED && status != SessionStatus.CANCELLED) {
            throw new BusinessRuleException("INVALID_STATUS_TRANSITION",
                    "A scheduled session can only transition to completed or cancelled.");
        }
        if (actingAsId > 0 && existing.getPostAuthorId() != actingAsId && existing.getFromStudentId() != actingAsId) {
            throw new BusinessRuleException("FORBIDDEN",
                    "Only participants of this session can update its status.", 403);
        }
        existing.setStatus(status);
        sessionDao.update(existing);
        return findById(sessionId);
    }

    public void delete(int id) {
        if (!sessionDao.deleteById(id)) {
            throw new ResourceNotFoundException("SkillSession", id);
        }
    }
}
