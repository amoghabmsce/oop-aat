package com.campusconnect.service;

import com.campusconnect.dao.SkillRequestDao;
import com.campusconnect.dao.SkillSessionDao;
import com.campusconnect.exception.BusinessRuleException;
import com.campusconnect.model.SkillRequest;
import com.campusconnect.model.SkillSession;
import com.campusconnect.model.enums.RequestStatus;
import com.campusconnect.model.enums.SessionStatus;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDateTime;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class SkillSessionServiceTest {

    @Mock
    private SkillSessionDao sessionDao;

    @Mock
    private SkillRequestDao requestDao;

    @InjectMocks
    private SkillSessionService service;

    @Test
    void createSession_rejectsUnconfirmedRequest() {
        SkillRequest pending = new SkillRequest(1, 10, 2, "Hi", RequestStatus.PENDING, LocalDateTime.now());
        when(requestDao.findById(1)).thenReturn(Optional.of(pending));

        BusinessRuleException ex = assertThrows(BusinessRuleException.class,
                () -> service.createSession(1, 2, LocalDateTime.now().plusDays(1),
                        LocalDateTime.now().plusDays(1).plusHours(1), "Library Room 2"));
        assertEquals("REQUEST_NOT_CONFIRMED", ex.getErrorCode());
        verify(sessionDao, never()).save(any());
    }

    @Test
    void createSession_rejectsInvalidTimeRange() {
        SkillRequest confirmed = new SkillRequest(1, 10, 2, "Hi", RequestStatus.CONFIRMED, LocalDateTime.now());
        confirmed.setPostAuthorId(1);
        when(requestDao.findById(1)).thenReturn(Optional.of(confirmed));
        when(sessionDao.existsByRequestId(1)).thenReturn(false);

        LocalDateTime start = LocalDateTime.now().plusDays(1);
        assertThrows(IllegalArgumentException.class,
                () -> service.createSession(1, 2, start, start.minusMinutes(30), "Library Room 2"));
    }

    @Test
    void createSession_succeedsWhenConfirmedAndValidTime() {
        SkillRequest confirmed = new SkillRequest(1, 10, 2, "Hi", RequestStatus.CONFIRMED, LocalDateTime.now());
        confirmed.setPostAuthorId(1);
        when(requestDao.findById(1)).thenReturn(Optional.of(confirmed));
        when(sessionDao.existsByRequestId(1)).thenReturn(false);

        LocalDateTime start = LocalDateTime.now().plusDays(1);
        LocalDateTime end = start.plusHours(1);
        SkillSession saved = new SkillSession(50, 1, start, end, "Library Room 2", SessionStatus.SCHEDULED);
        when(sessionDao.save(any())).thenReturn(saved);

        SkillSession result = service.createSession(1, 2, start, end, "Library Room 2");
        assertEquals(50, result.getSessionId());
        assertEquals(SessionStatus.SCHEDULED, result.getStatus());
    }

    @Test
    void updateStatus_allowsEitherParticipantWhileScheduled() {
        LocalDateTime start = LocalDateTime.now().plusDays(1);
        SkillSession scheduled = new SkillSession(50, 1, start, start.plusHours(1), "Lab", SessionStatus.SCHEDULED);
        scheduled.setPostAuthorId(1);
        scheduled.setFromStudentId(2);
        when(sessionDao.findById(50)).thenReturn(Optional.of(scheduled));

        SkillSession updated = service.updateStatus(50, 2, SessionStatus.COMPLETED);
        assertEquals(SessionStatus.COMPLETED, updated.getStatus());
    }
}
