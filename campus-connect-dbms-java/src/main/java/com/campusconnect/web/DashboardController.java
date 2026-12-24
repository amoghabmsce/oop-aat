package com.campusconnect.web;

import com.campusconnect.config.WebConfig;
import com.campusconnect.dao.JdbcUtils;
import com.campusconnect.model.DashboardStats;
import com.campusconnect.service.DashboardService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/dashboard")
public class DashboardController {

    private final DashboardService dashboardService;
    private final WebConfig webConfig;

    public DashboardController(DashboardService dashboardService, WebConfig webConfig) {
        this.dashboardService = dashboardService;
        this.webConfig = webConfig;
    }

    @GetMapping
    public Map<String, Object> getDashboard() {
        DashboardStats stats = dashboardService.getDashboardStats();
        Map<String, Object> response = new LinkedHashMap<>();
        response.put("stats", stats);
        response.put("showSql", webConfig.isShowSql());
        if (webConfig.isShowSql()) {
            response.put("lastSql", JdbcUtils.consumeLastSql());
        } else {
            JdbcUtils.consumeLastSql();
        }
        return response;
    }
}
