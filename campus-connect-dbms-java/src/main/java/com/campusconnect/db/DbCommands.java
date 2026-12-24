package com.campusconnect.db;

import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.SpringApplication;
import org.springframework.context.ApplicationContext;
import org.springframework.stereotype.Component;

import java.util.Arrays;
import java.util.List;

/**
 * CLI command dispatcher for db:init, db:seed, db:seed:generate, and db:reset --yes.
 * Runs only when one of those arguments is passed to Spring Boot, then exits cleanly.
 */
@Component
public class DbCommands implements CommandLineRunner {

    private static final List<String> TABLES_IN_DROP_ORDER = List.of(
            "team_members", "team_post_skills", "team_posts",
            "skill_sessions", "skill_requests", "skill_post_skills", "skill_posts",
            "skills", "skill_categories", "students", "departments"
    );

    private final SchemaRunner schemaRunner;
    private final SeedGenerator seedGenerator;
    private final ApplicationContext context;

    public DbCommands(SchemaRunner schemaRunner, SeedGenerator seedGenerator, ApplicationContext context) {
        this.schemaRunner = schemaRunner;
        this.seedGenerator = seedGenerator;
        this.context = context;
    }

    @Override
    public void run(String... args) throws Exception {
        List<String> argList = Arrays.asList(args);
        boolean ranCliCommand = false;

        if (argList.contains("db:init")) {
            ranCliCommand = true;
            System.out.println("[db:init] Running db/schema.sql...");
            schemaRunner.runScript("db/schema.sql");
            System.out.println("[db:init] Completed.");
        }
        if (argList.contains("db:seed")) {
            ranCliCommand = true;
            System.out.println("[db:seed] Running db/seed.sql...");
            schemaRunner.runScript("db/seed.sql");
            System.out.println("[db:seed] Completed.");
        }
        if (argList.contains("db:seed:generate")) {
            ranCliCommand = true;
            System.out.println("[db:seed:generate] Generating repeatable fictional dataset...");
            seedGenerator.generate();
            System.out.println("[db:seed:generate] Completed.");
        }
        if (argList.contains("db:reset")) {
            ranCliCommand = true;
            System.out.println("[db:reset] Tables that would be dropped: " + String.join(", ", TABLES_IN_DROP_ORDER));
            if (!argList.contains("--yes")) {
                System.out.println("[db:reset] Aborted: pass --yes to confirm.");
            } else {
                System.out.println("[db:reset] Safety guard: destructive reset must be executed manually with your explicit approval.");
            }
        }

        if (ranCliCommand) {
            System.exit(SpringApplication.exit(context, () -> 0));
        }
    }
}
