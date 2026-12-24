package com.campusconnect.db;

import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;

import javax.sql.DataSource;
import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.sql.Connection;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.stream.Collectors;

/**
 * Executes SQL scripts (schema.sql, seed.sql) using plain JDBC try-with-resources.
 */
@Component
public class SchemaRunner {

    private final DataSource dataSource;

    public SchemaRunner(DataSource dataSource) {
        this.dataSource = dataSource;
    }

    public void runScript(String classpathLocation) throws IOException, SQLException {
        String content = readResource(classpathLocation);
        String[] statements = content.split(";\\s*(\\r?\\n|$)");
        try (Connection conn = dataSource.getConnection();
             Statement stmt = conn.createStatement()) {
            for (String raw : statements) {
                String sql = stripComments(raw).trim();
                if (!sql.isEmpty()) {
                    stmt.execute(sql);
                }
            }
        }
    }

    private String readResource(String path) throws IOException {
        ClassPathResource resource = new ClassPathResource(path);
        try (BufferedReader reader = new BufferedReader(
                new InputStreamReader(resource.getInputStream(), StandardCharsets.UTF_8))) {
            return reader.lines().collect(Collectors.joining("\n"));
        }
    }

    private String stripComments(String sql) {
        StringBuilder sb = new StringBuilder();
        for (String line : sql.split("\\r?\\n")) {
            String trimmed = line.trim();
            if (!trimmed.startsWith("--")) {
                sb.append(line).append('\n');
            }
        }
        return sb.toString();
    }
}
