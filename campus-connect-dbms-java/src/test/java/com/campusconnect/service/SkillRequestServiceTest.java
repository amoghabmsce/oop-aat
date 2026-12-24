package com.campusconnect.service;

import com.campusconnect.dao.SkillPostDao;
import com.campusconnect.dao.SkillRequestDao;
import com.campusconnect.exception.BusinessRuleException;
import com.campusconnect.exception.DuplicateResourceException;
import com.campusconnect.exception.PendingRequestLimitException;
import com.campusconnect.exception.SelfRequestException;
import com.campusconnect.model.SkillPost;
import com.campusconnect.model.SkillRequest;
import com.campusconnect.model.enums.PostStatus;
import com.campusconnect.model.enums.PostType;
import com.campusconnect.model.enums.RequestStatus;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class SkillRequestServiceTest {

    @Mock
    private SkillRequestDao requestDao;

    @Mock
    private SkillPostDao postDao;

    @InjectMocks
    private SkillRequestService service;

    private SkillPost sampleOpenPost(int postId, int authorId) {
        return new SkillPost(postId, authorId, 1, PostType.TEACH,
                "Java Streams Workshop", "Hands-on session on Java 17 Streams and Lambdas.",
                "Mon 5pm", PostStatus.OPEN, LocalDateTime.now(), Set.of(1));
    }

    @Test
    void createRequest_rejectsSelfRequest() {
        when(postDao.findById(10)).thenReturn(Optional.of(sampleOpenPost(10, 1)));

        assertThrows(SelfRequestException.class,
                () -> service.createRequest(10, 1, "Can I join?"));
        verify(requestDao, never()).save(any());
    }

    @Test
    void createRequest_rejectsClosedPost() {
        SkillPost closed = sampleOpenPost(10, 1);
        closed.setStatus(PostStatus.CLOSED);
        when(postDao.findById(10)).thenReturn(Optional.of(closed));

        BusinessRuleException ex = assertThrows(BusinessRuleException.class,
                () -> service.createRequest(10, 2, "Interested"));
        assertEquals("POST_CLOSED", ex.getErrorCode());
        verify(requestDao, never()).save(any());
    }

    @Test
    void createRequest_rejectsDuplicateRequest() {
        when(postDao.findById(10)).thenReturn(Optional.of(sampleOpenPost(10, 1)));
        when(requestDao.existsByPostAndStudent(10, 2)).thenReturn(true);

        assertThrows(DuplicateResourceException.class,
                () -> service.createRequest(10, 2, "Duplicate"));
        verify(requestDao, never()).save(any());
    }

    @Test
    void createRequest_rejectsWhenPendingLimitReached() {
        when(postDao.findById(10)).thenReturn(Optional.of(sampleOpenPost(10, 1)));
        when(requestDao.existsByPostAndStudent(10, 2)).thenReturn(false);
        when(requestDao.countPendingByStudent(2)).thenReturn(5);

        assertThrows(PendingRequestLimitException.class,
                () -> service.createRequest(10, 2, "Request #6"));
        verify(requestDao, never()).save(any());
    }

    @Test
    void createRequest_succeedsWhenValid() {
        when(postDao.findById(10)).thenReturn(Optional.of(sampleOpenPost(10, 1)));
        when(requestDao.existsByPostAndStudent(10, 2)).thenReturn(false);
        when(requestDao.countPendingByStudent(2)).thenReturn(2);
        SkillRequest saved = new SkillRequest(99, 10, 2, "Please accept", RequestStatus.PENDING, LocalDateTime.now());
        when(requestDao.save(any())).thenReturn(saved);

        SkillRequest result = service.createRequest(10, 2, "Please accept");
        assertEquals(99, result.getRequestId());
        assertEquals(RequestStatus.PENDING, result.getStatus());
    }

    @Test
    void updateStatus_rejectsConfirmOnClosedPost() {
        SkillRequest pending = new SkillRequest(1, 10, 2, "hi", RequestStatus.PENDING, LocalDateTime.now());
        pending.setPostAuthorId(1);
        pending.setPostStatus("closed");
        when(requestDao.findById(1)).thenReturn(Optional.of(pending));

        BusinessRuleException ex = assertThrows(BusinessRuleException.class,
                () -> service.updateStatus(1, 1, RequestStatus.CONFIRMED));
        assertEquals("POST_CLOSED", ex.getErrorCode());
    }

    @Test
    void findAll_filtersByStatusUsingStreams() {
        SkillRequest r1 = new SkillRequest(1, 10, 2, "m1", RequestStatus.PENDING, LocalDateTime.now());
        SkillRequest r2 = new SkillRequest(2, 11, 3, "m2", RequestStatus.CONFIRMED, LocalDateTime.now());
        when(requestDao.findAll()).thenReturn(List.of(r1, r2));

        List<SkillRequest> confirmed = service.findAll(RequestStatus.CONFIRMED);
        assertEquals(1, confirmed.size());
        assertEquals(2, confirmed.get(0).getRequestId());
    }
}
