package com.campusconnect.service;

import com.campusconnect.dao.TeamPostDao;
import com.campusconnect.exception.BusinessRuleException;
import com.campusconnect.exception.SelfRequestException;
import com.campusconnect.exception.TeamFullException;
import com.campusconnect.model.TeamMember;
import com.campusconnect.model.TeamPost;
import com.campusconnect.model.enums.PostStatus;
import com.campusconnect.model.enums.TeamMemberStatus;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import javax.sql.DataSource;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Optional;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class TeamPostServiceTest {

    @Mock
    private DataSource dataSource;

    @Mock
    private TeamPostDao teamPostDao;

    @InjectMocks
    private TeamPostService service;

    private TeamPost sampleTeam(int teamId, int hostId, int teamSize, PostStatus status) {
        return new TeamPost(teamId, hostId, "AI Hackathon Squad", "Campus Hack 2026",
                LocalDate.now().plusDays(10), LocalDate.now().plusDays(5), "Auditorium",
                "Looking for Java and UI teammates for 24h hackathon.", teamSize,
                status, LocalDateTime.now(), Set.of(1));
    }

    @Test
    void apply_rejectsHostApplyingToOwnTeam() {
        when(teamPostDao.findById(5)).thenReturn(Optional.of(sampleTeam(5, 1, 4, PostStatus.OPEN)));

        assertThrows(SelfRequestException.class, () -> service.apply(5, 1));
        verify(teamPostDao, never()).applyToTeam(anyInt(), anyInt());
    }

    @Test
    void apply_rejectsClosedTeam() {
        when(teamPostDao.findById(5)).thenReturn(Optional.of(sampleTeam(5, 1, 4, PostStatus.CLOSED)));

        BusinessRuleException ex = assertThrows(BusinessRuleException.class, () -> service.apply(5, 2));
        assertEquals("TEAM_CLOSED", ex.getErrorCode());
    }

    @Test
    void admitMember_rejectsWhenTeamIsFullIncludingHostSeat() {
        // team_size = 3 -> host (1) + 2 admitted members = 3 (FULL)
        when(teamPostDao.findById(5)).thenReturn(Optional.of(sampleTeam(5, 1, 3, PostStatus.OPEN)));
        when(teamPostDao.findMember(5, 4)).thenReturn(
                Optional.of(new TeamMember(5, 4, TeamMemberStatus.PENDING, LocalDateTime.now())));
        when(teamPostDao.countAdmittedMembers(5)).thenReturn(2);

        assertThrows(TeamFullException.class, () -> service.admitMember(5, 1, 4));
        verify(teamPostDao, never()).updateMemberStatus(anyInt(), anyInt(), any());
    }

    @Test
    void admitMember_succeedsWhenCapacityAvailable() {
        // team_size = 3 -> host (1) + 1 admitted member = 2 (< 3, 1 seat left)
        when(teamPostDao.findById(5)).thenReturn(Optional.of(sampleTeam(5, 1, 3, PostStatus.OPEN)));
        when(teamPostDao.findMember(5, 4)).thenReturn(
                Optional.of(new TeamMember(5, 4, TeamMemberStatus.PENDING, LocalDateTime.now())));
        when(teamPostDao.countAdmittedMembers(5)).thenReturn(1);
        when(teamPostDao.updateMemberStatus(5, 4, TeamMemberStatus.MEMBER)).thenReturn(true);

        assertDoesNotThrow(() -> service.admitMember(5, 1, 4));
        verify(teamPostDao).updateMemberStatus(5, 4, TeamMemberStatus.MEMBER);
    }

    @Test
    void withdrawApplication_succeedsForPendingApplicant() {
        when(teamPostDao.findMember(5, 2)).thenReturn(
                Optional.of(new TeamMember(5, 2, TeamMemberStatus.PENDING, LocalDateTime.now())));
        when(teamPostDao.deleteMember(5, 2)).thenReturn(true);

        assertDoesNotThrow(() -> service.withdrawApplication(5, 2, 2));
        verify(teamPostDao).deleteMember(5, 2);
    }

    @Test
    void apply_succeedsForNonHostOnOpenTeamWithSpace() {
        when(teamPostDao.findById(5)).thenReturn(Optional.of(sampleTeam(5, 1, 4, PostStatus.OPEN)));
        when(teamPostDao.countAdmittedMembers(5)).thenReturn(1);
        when(teamPostDao.findMember(5, 2)).thenReturn(Optional.empty());
        TeamMember expected = new TeamMember(5, 2, TeamMemberStatus.PENDING, LocalDateTime.now());
        when(teamPostDao.applyToTeam(5, 2)).thenReturn(expected);

        TeamMember actual = service.apply(5, 2);
        assertEquals(TeamMemberStatus.PENDING, actual.getStatus());
    }
}
