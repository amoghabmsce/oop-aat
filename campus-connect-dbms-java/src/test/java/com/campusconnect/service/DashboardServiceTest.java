package com.campusconnect.service;

import com.campusconnect.dao.SkillPostDao;
import com.campusconnect.dao.SkillRequestDao;
import com.campusconnect.dao.SkillSessionDao;
import com.campusconnect.dao.StudentDao;
import com.campusconnect.dao.TeamPostDao;
import com.campusconnect.model.DashboardStats;
import com.campusconnect.model.SkillPost;
import com.campusconnect.model.SkillRequest;
import com.campusconnect.model.TeamPost;
import com.campusconnect.model.enums.PostStatus;
import com.campusconnect.model.enums.PostType;
import com.campusconnect.model.enums.RequestStatus;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class DashboardServiceTest {

    @Mock private StudentDao studentDao;
    @Mock private SkillPostDao skillPostDao;
    @Mock private SkillRequestDao skillRequestDao;
    @Mock private SkillSessionDao skillSessionDao;
    @Mock private TeamPostDao teamPostDao;

    @InjectMocks
    private DashboardService dashboardService;

    @Test
    void getDashboardStats_computesStreamAggregatesAccurately() {
        SkillPost p1 = new SkillPost(1, 1, 1, PostType.TEACH, "Java OOP",
                "Core Java OOP concepts and patterns", "Mon", PostStatus.OPEN, LocalDateTime.now(), Set.of(1));
        p1.setCategoryName("Web Development");
        p1.setSkillNames(Set.of("Java", "SQL"));

        SkillPost p2 = new SkillPost(2, 2, 2, PostType.LEARN, "Python ML",
                "Intro to machine learning with Python", "Tue", PostStatus.OPEN, LocalDateTime.now(), Set.of(5));
        p2.setCategoryName("Data & AI");
        p2.setSkillNames(Set.of("Python"));

        SkillRequest r1 = new SkillRequest(1, 1, 3, "m1", RequestStatus.PENDING, LocalDateTime.now());
        SkillRequest r2 = new SkillRequest(2, 1, 4, "m2", RequestStatus.CONFIRMED, LocalDateTime.now());
        SkillRequest r3 = new SkillRequest(3, 2, 5, "m3", RequestStatus.PENDING, LocalDateTime.now());

        TeamPost t1 = new TeamPost(1, 1, "Team Alpha", "Hackathon",
                LocalDate.now().plusDays(10), LocalDate.now().plusDays(5), "Lab",
                "Building a campus assistant app", 4, PostStatus.OPEN, LocalDateTime.now(), Set.of(1));
        t1.setAdmittedCount(1); // 1 host + 1 admitted = 2/4 = 50%

        TeamPost t2 = new TeamPost(2, 2, "Team Beta", "Hackathon",
                LocalDate.now().plusDays(10), LocalDate.now().plusDays(5), "Lab",
                "Building an IoT sensor network", 2, PostStatus.OPEN, LocalDateTime.now(), Set.of(2));
        t2.setAdmittedCount(1); // 1 host + 1 admitted = 2/2 = 100%

        when(studentDao.findAll()).thenReturn(List.of());
        when(skillPostDao.findAll()).thenReturn(List.of(p1, p2));
        when(skillRequestDao.findAll()).thenReturn(List.of(r1, r2, r3));
        when(skillSessionDao.findAll()).thenReturn(List.of());
        when(teamPostDao.findAll()).thenReturn(List.of(t1, t2));

        DashboardStats stats = dashboardService.getDashboardStats();

        assertEquals(2, stats.skillPostCount());
        assertEquals(3, stats.requestCount());
        assertEquals(2, stats.teamPostCount());
        assertEquals(2L, stats.requestsPerCategory().get("Web Development"));
        assertEquals(1L, stats.requestsPerCategory().get("Data & AI"));
        assertEquals(75.0, stats.averageTeamFillPercent());
        assertFalse(stats.topRequestedSkills().isEmpty());
    }

    @Test
    void getDashboardStats_handlesEmptyData() {
        when(studentDao.findAll()).thenReturn(List.of());
        when(skillPostDao.findAll()).thenReturn(List.of());
        when(skillRequestDao.findAll()).thenReturn(List.of());
        when(skillSessionDao.findAll()).thenReturn(List.of());
        when(teamPostDao.findAll()).thenReturn(List.of());

        DashboardStats stats = dashboardService.getDashboardStats();

        assertEquals(0, stats.studentCount());
        assertEquals(0.0, stats.averageTeamFillPercent());
        assertTrue(stats.topRequestedSkills().isEmpty());
        assertTrue(stats.requestsPerCategory().isEmpty());
    }
}
