package com.campusconnect.service;

import com.campusconnect.dao.SkillPostDao;
import com.campusconnect.dao.SkillRequestDao;
import com.campusconnect.exception.BusinessRuleException;
import com.campusconnect.exception.DuplicateResourceException;
import com.campusconnect.exception.PendingRequestLimitException;
import com.campusconnect.exception.ResourceNotFoundException;
import com.campusconnect.exception.SelfRequestException;
import com.campusconnect.model.SkillPost;
import com.campusconnect.model.SkillRequest;
import com.campusconnect.model.enums.RequestStatus;
import org.springframework.stereotype.Service;

import java.util.Comparator;
import java.util.List;

/**
 * Service enforcing SkillRequest business rules in Java:
 * 1. A student cannot request their own post.
 * 2. A student can have at most 5 pending requests.
 */
@Service
public class SkillRequestService {

    public static final int MAX_PENDING_REQUESTS = 5;

    private final SkillRequestDao requestDao;
    private final SkillPostDao postDao;

    public SkillRequestService(SkillRequestDao requestDao, SkillPostDao postDao) {
        this.requestDao = requestDao;
        this.postDao = postDao;
    }

    public List<SkillRequest> findAll(RequestStatus statusFilter) {
        return requestDao.findAll().stream()
                .filter(r -> statusFilter == null || r.getStatus() == statusFilter)
                .sorted(Comparator.comparing(SkillRequest::getCreatedAt,
                        Comparator.nullsLast(Comparator.reverseOrder())))
                .toList();
    }

    public SkillRequest findById(int id) {
        return requestDao.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("SkillRequest", id));
    }

    public SkillRequest createRequest(int postId, int fromStudentId, String message) {
        SkillPost post = postDao.findById(postId)
                .orElseThrow(() -> new ResourceNotFoundException("SkillPost", postId));

        if (!post.isOpen()) {
            throw new BusinessRuleException("POST_CLOSED", "Cannot send a request to a closed skill post.");
        }
        if (post.getAuthorId() == fromStudentId) {
            throw new SelfRequestException("You cannot send a skill request on your own post.");
        }
        if (requestDao.existsByPostAndStudent(postId, fromStudentId)) {
            throw new DuplicateResourceException("You have already sent a request for this skill post.");
        }
        int pendingCount = requestDao.countPendingByStudent(fromStudentId);
        if (pendingCount >= MAX_PENDING_REQUESTS) {
            throw new PendingRequestLimitException(MAX_PENDING_REQUESTS);
        }

        SkillRequest request = new SkillRequest(null, postId, fromStudentId, message, RequestStatus.PENDING, null);
        return requestDao.save(request);
    }

    public SkillRequest updateStatus(int requestId, int actingAsId, RequestStatus newStatus) {
        SkillRequest existing = findById(requestId);
        if (existing.getStatus() != RequestStatus.PENDING) {
            throw new BusinessRuleException("INVALID_STATUS_TRANSITION",
                    "Only pending requests can be confirmed, declined, or cancelled.");
        }
        if (newStatus == RequestStatus.CONFIRMED) {
            if (existing.getPostAuthorId() != actingAsId) {
                throw new BusinessRuleException("FORBIDDEN", "Only the post author can confirm this request.", 403);
            }
            if ("closed".equalsIgnoreCase(existing.getPostStatus())) {
                throw new BusinessRuleException("POST_CLOSED", "Cannot confirm a request for a closed skill post.");
            }
        } else if (newStatus == RequestStatus.DECLINED) {
            if (existing.getPostAuthorId() != actingAsId) {
                throw new BusinessRuleException("FORBIDDEN", "Only the post author can decline this request.", 403);
            }
        } else if (newStatus == RequestStatus.CANCELLED) {
            if (existing.getFromStudentId() != actingAsId) {
                throw new BusinessRuleException("FORBIDDEN", "Only the requester can cancel this request.", 403);
            }
        } else {
            throw new BusinessRuleException("INVALID_STATUS_TRANSITION", "Cannot transition request to " + newStatus);
        }
        existing.setStatus(newStatus);
        requestDao.update(existing);
        return findById(requestId);
    }

    public void delete(int id) {
        if (!requestDao.deleteById(id)) {
            throw new ResourceNotFoundException("SkillRequest", id);
        }
    }
}
