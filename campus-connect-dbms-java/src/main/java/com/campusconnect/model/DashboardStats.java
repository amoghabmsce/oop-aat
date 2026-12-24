package com.campusconnect.model;

import java.util.List;
import java.util.Map;

/**
 * Holds Dashboard entity counts and 3 Java Stream-computed statistics.
 */
public record DashboardStats(
        long studentCount,
        long skillPostCount,
        long requestCount,
        long sessionCount,
        long teamPostCount,
        List<Map.Entry<String, Long>> topRequestedSkills,
        Map<String, Long> requestsPerCategory,
        double averageTeamFillPercent
) {
}
