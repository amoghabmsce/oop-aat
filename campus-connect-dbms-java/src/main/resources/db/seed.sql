-- ============================================================================
-- Campus Connect — Initial Fictional Seed Data
-- 6 departments, 8 categories, 13 skills, 8 sample students (@example.invalid)
-- ============================================================================

INSERT IGNORE INTO departments (department_id, name) VALUES
  (1, 'Computer Science'),
  (2, 'Electronics & Communication'),
  (3, 'Mechanical Engineering'),
  (4, 'Civil Engineering'),
  (5, 'Biotechnology'),
  (6, 'Humanities & Design');

INSERT IGNORE INTO skill_categories (category_id, name) VALUES
  (1, 'Web Development'),
  (2, 'Data & AI'),
  (3, 'Cloud & DevOps'),
  (4, 'Embedded & IoT'),
  (5, 'CAD & Hardware'),
  (6, 'UI/UX & Design'),
  (7, 'Research & Writing'),
  (8, 'Competitive Coding');

INSERT IGNORE INTO skills (skill_id, name) VALUES
  (1, 'Java'),
  (2, 'SQL'),
  (3, 'HTML & CSS'),
  (4, 'JavaScript'),
  (5, 'Python'),
  (6, 'Machine Learning'),
  (7, 'Docker'),
  (8, 'Git & GitHub'),
  (9, 'Arduino'),
  (10, 'AutoCAD'),
  (11, 'Figma'),
  (12, 'Technical Writing'),
  (13, 'Data Structures');

INSERT IGNORE INTO students (student_id, department_id, full_name, email, year_of_study, headline, created_at) VALUES
  (1, 1, 'Rahul Reddy', 'rahul.reddy.1@example.invalid', '2nd', 'Interested in sustainable tech and campus hackathons', '2026-08-24 19:33:00'),
  (2, 1, 'Nikhil Joshi', 'nikhil.joshi.2@example.invalid', '3rd', 'Focused on Java backend systems and SQL analytics', '2026-08-19 09:05:00'),
  (3, 2, 'Priya Pillai', 'priya.pillai.3@example.invalid', '1st', 'Exploring embedded systems and Arduino prototypes', '2026-08-17 16:04:00'),
  (4, 2, 'Farhan Verma', 'farhan.verma.4@example.invalid', 'Postgraduate', 'Happy to mentor juniors in core lab tools', '2026-08-23 18:25:00'),
  (5, 3, 'Manav Joshi', 'manav.joshi.5@example.invalid', '4th', 'Building interdisciplinary CAD & robotics prototypes', '2026-08-28 08:23:00'),
  (6, 4, 'Ananya Deshmukh', 'ananya.deshmukh.6@example.invalid', '2nd', 'Interested in smart campus infrastructure', '2026-08-10 19:38:00'),
  (7, 5, 'Harini Patel', 'harini.patel.7@example.invalid', '4th', 'Focused on bioinformatics and reproducible research', '2026-08-05 12:40:00'),
  (8, 6, 'Meera Nair', 'meera.nair.8@example.invalid', '3rd', 'Designing accessible UI systems and Figma prototypes', '2026-08-02 16:10:00');
