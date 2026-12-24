package com.campusconnect.task;

import com.campusconnect.service.TeamPostService;
import jakarta.annotation.PostConstruct;
import jakarta.annotation.PreDestroy;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;

/**
 * Demonstrates Multithreading using {@link ScheduledExecutorService}.
 * Periodically closes team posts whose apply_by date has passed.
 */
@Component
public class TeamExpirationScheduler {

    private static final Logger log = LoggerFactory.getLogger(TeamExpirationScheduler.class);

    private final TeamPostService teamPostService;
    private ScheduledExecutorService executor;

    public TeamExpirationScheduler(TeamPostService teamPostService) {
        this.teamPostService = teamPostService;
    }

    @PostConstruct
    public void start() {
        executor = Executors.newSingleThreadScheduledExecutor(r -> {
            Thread t = new Thread(r, "team-expiration-worker");
            t.setDaemon(true);
            return t;
        });
        executor.scheduleAtFixedRate(this::runSafely, 1, 60, TimeUnit.MINUTES);
    }

    void runSafely() {
        try {
            int closed = teamPostService.closeExpiredTeams();
            if (closed > 0) {
                log.info("TeamExpirationScheduler closed {} expired team post(s).", closed);
            }
        } catch (Exception ex) {
            log.warn("TeamExpirationScheduler skipped run: {}", ex.getMessage());
        }
    }

    @PreDestroy
    public void stop() {
        if (executor != null) {
            executor.shutdownNow();
        }
    }
}
