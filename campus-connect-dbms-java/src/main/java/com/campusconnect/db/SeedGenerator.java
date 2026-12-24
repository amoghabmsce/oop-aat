package com.campusconnect.db;

import org.springframework.stereotype.Component;

import javax.sql.DataSource;
import java.sql.Connection;
import java.sql.Date;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Random;

/**
 * Repeatable fictional data generator using a fixed Random seed.
 * Generates ~60 students, 80 skill posts, 150 requests, and 25 team posts.
 * Uses only @example.invalid emails and respects all domain constraints.
 */
@Component
public class SeedGenerator {

    private static final long FIXED_SEED = 20261219L;
    private static final String[] FIRST_NAMES = {
            "Aarav", "Aditi", "Akash", "Ananya", "Arjun", "Bhavana", "Deepika", "Dev",
            "Divya", "Esha", "Farhan", "Gaurav", "Harini", "Ishaan", "Kabir", "Lakshmi",
            "Manav", "Meera", "Nikhil", "Pallavi", "Pranav", "Priya", "Rahul", "Rhea",
            "Sana", "Siddharth", "Tanvi", "Tarun", "Uday", "Varun", "Vidya"
    };
    private static final String[] LAST_NAMES = {
            "Bhat", "Bose", "Chatterjee", "Das", "Deshmukh", "Gupta", "Iyer", "Joshi",
            "Kapoor", "Kulkarni", "Malhotra", "Menon", "Nair", "Patel", "Pillai", "Rao",
            "Reddy", "Sharma", "Verma"
    };
    private static final String[] YEARS = {"1st", "2nd", "3rd", "4th", "Postgraduate"};
    private static final String[] TOPICS = {
            "Java Streams & Collections", "SQL Query Tuning", "Spring Boot REST APIs",
            "React Component Design", "Python Data Pipelines", "Docker & Containers",
            "Arduino Sensor Labs", "Figma Prototyping", "Git Branching Workflows",
            "Dynamic Programming Practice"
    };

    private final DataSource dataSource;

    public SeedGenerator(DataSource dataSource) {
        this.dataSource = dataSource;
    }

    public void generate() throws SQLException {
        Random random = new Random(FIXED_SEED);
        try (Connection conn = dataSource.getConnection()) {
            conn.setAutoCommit(false);
            try {
                List<Integer> deptIds = fetchIds(conn, "SELECT department_id FROM departments");
                List<Integer> catIds = fetchIds(conn, "SELECT category_id FROM skill_categories");
                List<Integer> skillIds = fetchIds(conn, "SELECT skill_id FROM skills");

                // 1. Add up to 60 students
                List<Integer> studentIds = fetchIds(conn, "SELECT student_id FROM students");
                int targetStudents = 60;
                String insStudent = "INSERT IGNORE INTO students (department_id, full_name, email, year_of_study, headline) VALUES (?, ?, ?, ?, ?)";
                try (PreparedStatement ps = conn.prepareStatement(insStudent, Statement.RETURN_GENERATED_KEYS)) {
                    for (int i = studentIds.size() + 1; i <= targetStudents; i++) {
                        String fn = FIRST_NAMES[random.nextInt(FIRST_NAMES.length)];
                        String ln = LAST_NAMES[random.nextInt(LAST_NAMES.length)];
                        String fullName = fn + " " + ln;
                        String email = fn.toLowerCase() + "." + ln.toLowerCase() + "." + (100 + i) + "@example.invalid";
                        ps.setInt(1, deptIds.get(random.nextInt(deptIds.size())));
                        ps.setString(2, fullName);
                        ps.setString(3, email);
                        ps.setString(4, YEARS[random.nextInt(YEARS.length)]);
                        ps.setString(5, "Peer learner interested in campus projects");
                        ps.executeUpdate();
                        try (ResultSet keys = ps.getGeneratedKeys()) {
                            if (keys.next()) {
                                studentIds.add(keys.getInt(1));
                            }
                        }
                    }
                }

                // 2. Generate 80 skill posts + 1-3 skills each
                List<Integer> postIds = new ArrayList<>();
                List<Integer> postAuthors = new ArrayList<>();
                String insPost = "INSERT INTO skill_posts (author_id, category_id, post_type, title, description, availability, status) VALUES (?, ?, ?, ?, ?, ?, ?)";
                String insPostSkill = "INSERT IGNORE INTO skill_post_skills (post_id, skill_id) VALUES (?, ?)";
                try (PreparedStatement pps = conn.prepareStatement(insPost, Statement.RETURN_GENERATED_KEYS);
                     PreparedStatement sps = conn.prepareStatement(insPostSkill)) {
                    for (int i = 1; i <= 80; i++) {
                        int authorId = studentIds.get(random.nextInt(studentIds.size()));
                        String type = random.nextBoolean() ? "teach" : "learn";
                        String topic = TOPICS[random.nextInt(TOPICS.length)];
                        pps.setInt(1, authorId);
                        pps.setInt(2, catIds.get(random.nextInt(catIds.size())));
                        pps.setString(3, type);
                        pps.setString(4, (type.equals("teach") ? "Mentor: " : "Learn: ") + topic + " #" + i);
                        pps.setString(5, "Structured peer session covering practical examples and exercises.");
                        pps.setString(6, "Weekdays 5-7 PM");
                        pps.setString(7, random.nextInt(10) == 0 ? "closed" : "open");
                        pps.executeUpdate();
                        try (ResultSet keys = pps.getGeneratedKeys()) {
                            if (keys.next()) {
                                int postId = keys.getInt(1);
                                postIds.add(postId);
                                postAuthors.add(authorId);
                                int skillCount = 1 + random.nextInt(3);
                                for (int k = 0; k < skillCount; k++) {
                                    sps.setInt(1, postId);
                                    sps.setInt(2, skillIds.get(random.nextInt(skillIds.size())));
                                    sps.executeUpdate();
                                }
                            }
                        }
                    }
                }

                // 3. Generate ~150 skill requests (avoiding self-requests & respecting max 5 pending)
                int[] pendingCounts = new int[studentIds.stream().mapToInt(Integer::intValue).max().orElse(100) + 1];
                String insReq = "INSERT IGNORE INTO skill_requests (post_id, from_student_id, message, status) VALUES (?, ?, ?, ?)";
                String[] reqStatuses = {"pending", "confirmed", "declined", "cancelled"};
                try (PreparedStatement rps = conn.prepareStatement(insReq)) {
                    int created = 0;
                    int attempts = 0;
                    while (created < 150 && attempts < 1000) {
                        attempts++;
                        int idx = random.nextInt(postIds.size());
                        int postId = postIds.get(idx);
                        int authorId = postAuthors.get(idx);
                        int fromStudentId = studentIds.get(random.nextInt(studentIds.size()));
                        if (fromStudentId == authorId) {
                            continue;
                        }
                        String status = reqStatuses[random.nextInt(reqStatuses.length)];
                        if ("pending".equals(status) && pendingCounts[fromStudentId] >= 5) {
                            status = "confirmed";
                        }
                        rps.setInt(1, postId);
                        rps.setInt(2, fromStudentId);
                        rps.setString(3, "Would love to collaborate on this topic.");
                        rps.setString(4, status);
                        if (rps.executeUpdate() > 0) {
                            created++;
                            if ("pending".equals(status)) {
                                pendingCounts[fromStudentId]++;
                            }
                        }
                    }
                }

                // 4. Generate 25 team posts + members
                String insTeam = "INSERT INTO team_posts (host_id, title, event_name, event_date, event_location, description, team_size, apply_by, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)";
                String insTeamSkill = "INSERT IGNORE INTO team_post_skills (team_post_id, skill_id) VALUES (?, ?)";
                String insMember = "INSERT IGNORE INTO team_members (team_post_id, student_id, status) VALUES (?, ?, ?)";
                try (PreparedStatement tps = conn.prepareStatement(insTeam, Statement.RETURN_GENERATED_KEYS);
                     PreparedStatement tsps = conn.prepareStatement(insTeamSkill);
                     PreparedStatement mps = conn.prepareStatement(insMember)) {
                    LocalDate baseDate = LocalDate.now().plusDays(15);
                    for (int i = 1; i <= 25; i++) {
                        int hostId = studentIds.get(random.nextInt(studentIds.size()));
                        int teamSize = 2 + random.nextInt(4);
                        LocalDate eventDate = baseDate.plusDays(i);
                        LocalDate applyBy = eventDate.minusDays(3);
                        tps.setInt(1, hostId);
                        tps.setString(2, "Hackathon Squad #" + i);
                        tps.setString(3, "Campus Tech Fest " + (2026 + (i % 2)));
                        tps.setDate(4, Date.valueOf(eventDate));
                        tps.setString(5, "Main Auditorium");
                        tps.setString(6, "Looking for motivated teammates for a 24-hour build sprint.");
                        tps.setInt(7, teamSize);
                        tps.setDate(8, Date.valueOf(applyBy));
                        tps.setString(9, "open");
                        tps.executeUpdate();
                        try (ResultSet keys = tps.getGeneratedKeys()) {
                            if (keys.next()) {
                                int teamId = keys.getInt(1);
                                tsps.setInt(1, teamId);
                                tsps.setInt(2, skillIds.get(random.nextInt(skillIds.size())));
                                tsps.executeUpdate();

                                int admitted = 0;
                                for (int m = 0; m < 3; m++) {
                                    int cand = studentIds.get(random.nextInt(studentIds.size()));
                                    if (cand == hostId) continue;
                                    String st = (admitted < teamSize - 1 && random.nextBoolean()) ? "member" : "pending";
                                    mps.setInt(1, teamId);
                                    mps.setInt(2, cand);
                                    mps.setString(3, st);
                                    if (mps.executeUpdate() > 0 && "member".equals(st)) {
                                        admitted++;
                                    }
                                }
                            }
                        }
                    }
                }

                conn.commit();
            } catch (SQLException e) {
                conn.rollback();
                throw e;
            } finally {
                conn.setAutoCommit(true);
            }
        }
    }

    private List<Integer> fetchIds(Connection conn, String sql) throws SQLException {
        List<Integer> ids = new ArrayList<>();
        try (PreparedStatement ps = conn.prepareStatement(sql);
             ResultSet rs = ps.executeQuery()) {
            while (rs.next()) {
                ids.add(rs.getInt(1));
            }
        }
        return ids;
    }
}
