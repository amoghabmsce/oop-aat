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
import org.springframework.stereotype.Service;

import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * Computes Dashboard counts and 3 statistics purely in Java using Streams & Lambdas.
 */
@Service
public class DashboardService {

    private final StudentDao studentDao;
    private final SkillPostDao skillPostDao;
    private final SkillRequestDao skillRequestDao;
    private final SkillSessionDao skillSessionDao;
    private final TeamPostDao teamPostDao;

    public DashboardService(StudentDao studentDao,
                            SkillPostDao skillPostDao,
                            SkillRequestDao skillRequestDao,
                            SkillSessionDao skillSessionDao,
                            TeamPostDao teamPostDao) {
        this.studentDao = studentDao;
        this.skillPostDao = skillPostDao;
        this.skillRequestDao = skillRequestDao;
        this.skillSessionDao = skillSessionDao;
        this.teamPostDao = teamPostDao;
    }

    public DashboardStats getDashboardStats() {
        long studentCount = studentDao.findAll().size();
        List<SkillPost> posts = skillPostDao.findAll();
        List<SkillRequest> requests = skillRequestDao.findAll();
        long sessionCount = skillSessionDao.findAll().size();
        List<TeamPost> teams = teamPostDao.findAll();

        Map<Integer, SkillPost> postById = posts.stream()
                .collect(Collectors.toMap(SkillPost::getId, Function.identity(), (a, b) -> a));

        // Statistic 1: Top 5 most requested skills (via Java Streams)
        List<Map.Entry<String, Long>> topRequestedSkills = requests.stream()
                .map(req -> postById.get(req.getPostId()))
                .filter(post -> post != null && post.getSkillNames() != null)
                .flatMap(post -> post.getSkillNames().stream())
                .collect(Collectors.groupingBy(Function.identity(), Collectors.counting()))
                .entrySet().stream()
                .sorted(Map.Entry.<String, Long>comparingByValue(Comparator.reverseOrder())
                        .thenComparing(Map.Entry.comparingByKey()))
                .limit(5)
                .toList();

        // Statistic 2: Requests per category (via Java Streams)
        Map<String, Long> requestsPerCategory = requests.stream()
                .map(req -> postById.get(req.getPostId()))
                .filter(post -> post != null && post.getCategoryName() != null)
                .collect(Collectors.groupingBy(SkillPost::getCategoryName, Collectors.counting()))
                .entrySet().stream()
                .sorted(Map.Entry.comparingByValue(Comparator.reverseOrder()))
                .collect(Collectors.toMap(
                        Map.Entry::getKey,
                        Map.Entry::getValue,
                        (a, b) -> a,
                        LinkedHashMap::new
                ));

        // Statistic 3: Average team fill percentage (via Java Streams, host takes 1 seat)
        double averageTeamFillPercent = teams.stream()
                .filter(t -> t.getTeamSize() > 0)
                .mapToDouble(t -> Math.min(100.0, (t.getOccupiedSeats() * 100.0) / t.getTeamSize()))
                .average()
                .orElse(0.0);

        return new DashboardStats(
                studentCount,
                posts.size(),
                requests.size(),
                sessionCount,
                teams.size(),
                topRequestedSkills,
                requestsPerCategory,
                Math.round(averageTeamFillPercent * 10.0) / 10.0
        );
    }
}
