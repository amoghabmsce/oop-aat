import os
from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN

BASE = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
FIG_DIR = os.path.join(BASE, "figures")
OUT_PPTX = os.path.join(BASE, "Campus_Connect_Java_Presentation.pptx")

BG = RGBColor(0xFA, 0xFB, 0xF5)
SURFACE = RGBColor(0xFF, 0xFF, 0xFF)
TEAL = RGBColor(0x16, 0x76, 0x6D)
DARK_TEAL = RGBColor(0x17, 0x4C, 0x49)
MUTED = RGBColor(0x5B, 0x72, 0x70)
SOFT_GREEN = RGBColor(0xE3, 0xF1, 0xE7)
BORDER = RGBColor(0xD2, 0xDF, 0xDA)


def new_prs():
    prs = Presentation()
    prs.slide_width = Inches(13.333)
    prs.slide_height = Inches(7.5)
    return prs


def add_run(p, text):
    r = p.add_run()
    r.text = text
    return r


def add_bg_and_footer(slide, num, notes_text):
    bg = slide.background
    fill = bg.fill
    fill.solid()
    fill.fore_color.rgb = BG

    # Footer
    tb = slide.shapes.add_textbox(Inches(0.6), Inches(7.0), Inches(12.1), Inches(0.35))
    tf = tb.text_frame
    p = tf.paragraphs[0]
    p.alignment = PP_ALIGN.RIGHT
    r = add_run(p, f"CAMPUS CONNECT (JAVA 17 + PLAIN JDBC)  •  [College Name]  •  {num:02d}")
    r.font.size = Pt(11)
    r.font.color.rgb = MUTED

    notes = slide.notes_slide.notes_text_frame
    notes.text = notes_text


def add_header(slide, eyebrow, title, subtitle=None):
    tb = slide.shapes.add_textbox(Inches(0.7), Inches(0.4), Inches(11.9), Inches(1.3))
    tf = tb.text_frame
    tf.word_wrap = True
    p0 = tf.paragraphs[0]
    r0 = add_run(p0, eyebrow.upper())
    r0.font.size = Pt(13)
    r0.font.bold = True
    r0.font.color.rgb = TEAL

    p1 = tf.add_paragraph()
    r1 = add_run(p1, title)
    r1.font.size = Pt(30)
    r1.font.bold = True
    r1.font.color.rgb = DARK_TEAL

    if subtitle:
        p2 = tf.add_paragraph()
        r2 = add_run(p2, subtitle)
        r2.font.size = Pt(18)
        r2.font.color.rgb = MUTED


def add_card(slide, x, y, w, h, heading, bullets, fill_rgb=SURFACE):
    shape = slide.shapes.add_shape(1, Inches(x), Inches(y), Inches(w), Inches(h))
    shape.fill.solid()
    shape.fill.fore_color.rgb = fill_rgb
    shape.line.color.rgb = BORDER

    tf = shape.text_frame
    tf.word_wrap = True
    tf.margin_left = Inches(0.22)
    tf.margin_right = Inches(0.22)
    tf.margin_top = Inches(0.18)

    p0 = tf.paragraphs[0]
    r0 = add_run(p0, heading)
    r0.font.size = Pt(22)
    r0.font.bold = True
    r0.font.color.rgb = TEAL

    for b in bullets:
        p = tf.add_paragraph()
        p.space_before = Pt(8)
        r = add_run(p, "• " + b)
        r.font.size = Pt(20)
        r.font.color.rgb = DARK_TEAL


def add_bullets_slide(prs, num, eyebrow, title, subtitle, cards, notes):
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    add_bg_and_footer(slide, num, notes)
    add_header(slide, eyebrow, title, subtitle)
    n = len(cards)
    gap = 0.35
    total_w = 11.9
    cw = (total_w - gap * (n - 1)) / n
    for i, (h, bs) in enumerate(cards):
        add_card(slide, 0.7 + i * (cw + gap), 2.0, cw, 4.7, h, bs)


def add_image_slide(prs, num, eyebrow, title, img_name, caption, notes):
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    add_bg_and_footer(slide, num, notes)
    add_header(slide, eyebrow, title)
    path = os.path.join(FIG_DIR, img_name)
    if os.path.exists(path):
        slide.shapes.add_picture(path, Inches(1.1), Inches(1.75), height=Inches(4.75))
    tb = slide.shapes.add_textbox(Inches(0.7), Inches(6.55), Inches(11.9), Inches(0.4))
    p = tb.text_frame.paragraphs[0]
    p.alignment = PP_ALIGN.CENTER
    r = add_run(p, caption)
    r.font.size = Pt(16)
    r.font.italic = True
    r.font.color.rgb = MUTED


def build():
    prs = new_prs()

    # 1. Title Slide
    s1 = prs.slides.add_slide(prs.slide_layouts[6])
    add_bg_and_footer(s1, 1, "Introduce Campus Connect: Java 17, Spring Boot 3, Plain JDBC, and MySQL 8 localhost demo.")
    tb = s1.shapes.add_textbox(Inches(0.9), Inches(1.3), Inches(11.5), Inches(4.8))
    tf = tb.text_frame
    tf.word_wrap = True
    p0 = tf.paragraphs[0]
    r0 = add_run(p0, "JAVA PROGRAMMING PROJECT  •  [Course Code & Title]")
    r0.font.size = Pt(16); r0.font.bold = True; r0.font.color.rgb = TEAL
    p1 = tf.add_paragraph(); p1.space_before = Pt(12)
    r1 = add_run(p1, "Campus Connect")
    r1.font.size = Pt(52); r1.font.bold = True; r1.font.color.rgb = DARK_TEAL
    p2 = tf.add_paragraph(); p2.space_before = Pt(8)
    r2 = add_run(p2, "Peer Skill Sharing & Team Formation in Java 17 + Plain JDBC")
    r2.font.size = Pt(24); r2.font.color.rgb = MUTED
    p3 = tf.add_paragraph(); p3.space_before = Pt(28)
    r3 = add_run(p3, "[Student 1 Name] ([Student 1 USN])  •  [Student 2 Name] ([Student 2 USN])\n"
                     "[Student 3 Name] ([Student 3 USN])  •  [Student 4 Name] ([Student 4 USN])\n"
                     "Guide: [Guide Name]  •  [Department], [College Name]  •  [Academic Year]")
    r3.font.size = Pt(18); r3.font.color.rgb = DARK_TEAL

    # 2. Intro / Gap
    add_bullets_slide(prs, 2, "01 / Introduction", "Campus Collaboration Is Still Scattered",
        "Students need one structured space to share skills and form teams.",
        [
            ("Informal Chat Groups", ["Posts get buried quickly", "No tracking of requests"]),
            ("Skill Discovery Gap", ["Hard to find peer mentors", "No availability matching"]),
            ("Team Formation", ["No capacity guardrails", "Manual admission tracking"]),
        ], "Explain the motivation: moving from scattered chat groups to structured OOP workflows.")

    # 3. Objectives
    add_bullets_slide(prs, 3, "02 / Objectives & Scope", "Core Outcomes & Java Focus",
        "Designed for clean Object-Oriented Java and localhost demonstration.",
        [
            ("Skill Share", ["Teach / Learn posts", "Up to 5 skill tags", "Confirmed -> Session"]),
            ("Find Teammate", ["Team size 2 to 10", "Host takes 1 seat", "Apply / Withdraw / Admit"]),
            ("OOP + Plain JDBC", ["No ORM / Hibernate", "Service-layer business rules", "Offline Campus Atlas UI"]),
        ], "Highlight both functional features and Java OOP learning goals.")

    # 4. SDG Impact
    add_bullets_slide(prs, 4, "03 / Project Impact", "Alignment with UN SDGs",
        "Supports inclusive peer learning and campus collaboration.",
        [
            ("SDG 4: Quality Education", ["Peer-to-peer mentoring", "Structured study sessions"]),
            ("SDG 10: Reduced Inequalities", ["Cross-department teams", "Open skill discovery"]),
            ("SDG 17: Partnerships", ["Interdisciplinary projects", "Shared campus knowledge"]),
        ], "Mention SDGs 4, 10, and 17 as project motivation.")

    # 5. Why Campus Connect
    add_bullets_slide(prs, 5, "04 / Why Campus Connect", "Structured Workflow vs. Informal Groups",
        "Every state transition is validated in Java and reflected in the UI.",
        [
            ("Server Action Flags", ["ActionViews DTOs", "Hide invalid buttons"]),
            ("Safe Transitions", ["Pending -> Confirmed", "Scheduled -> Completed"]),
            ("Localhost Identity", ["Acting-as dropdown", "Persisted in localStorage"]),
        ], "Explain how ActionViews DTOs keep UI and backend rules aligned.")

    # 6. Product Map
    add_bullets_slide(prs, 6, "05 / Product Map", "Eight Focused Localhost Pages",
        "Left sidebar navigation matching the Campus Atlas design system.",
        [
            ("Core Workflows", ["Dashboard", "Skill Share", "Find Teammate", "Requests & Sessions"]),
            ("Directory & Data", ["People (CRUD + Search)", "Lookups (Depts, Skills)", "Insights (3 Stream stats)"]),
        ], "Walk through the 8 sidebar pages.")

    # 7. System Architecture
    add_image_slide(prs, 7, "06 / Architecture", "4-Layer System Architecture",
        "Fig_4_1_System_Architecture.png", "Fig 4.1: Presentation, REST API, Service/Scheduler, Plain JDBC DAO, and MySQL 8.",
        "Walk top-to-bottom from static HTML/JS through Spring Boot controllers, services, DAOs, and MySQL.")

    # 8. Package Structure
    add_image_slide(prs, 8, "07 / Project Structure", "Modular Packages under com.campusconnect",
        "Fig_4_2_Package_Diagram.png", "Fig 4.2: Clean separation across model, exception, dao, service, task, db, web, and config.",
        "Show how packages enforce separation of concerns.")

    # 9. OOP Design (real classes/methods)
    add_bullets_slide(prs, 9, "08 / OOP Design", "Inheritance, Interfaces, Generics & Exceptions",
        "Real classes in com.campusconnect.model, dao, and exception.",
        [
            ("Abstract Inheritance", ["Post.java (abstract getSummary())", "Extended by SkillPost & TeamPost", "Constructor validation"]),
            ("Interfaces & Generics", ["Repository<T, ID>", "Searchable<T> returns Page<T>", "Implemented by 5 JDBC DAOs"]),
            ("Custom Exceptions", ["BusinessRuleException", "SelfRequestException", "PendingRequestLimitException", "TeamFullException"]),
        ], "Point to exact files: Post.java, SkillPost.java, TeamPost.java, Repository.java, Searchable.java, Page.java.")

    # 10. Database Design
    add_image_slide(prs, 10, "09 / Database Design", "11 Relational Tables (Plain JDBC)",
        "Fig_4_5_Relational_Schema.png", "Fig 4.5: 11 MySQL 8 tables accessed via PreparedStatement and explicit transactions.",
        "Note that all SQL is visible in dao/ classes using PreparedStatement and try-with-resources.")

    # 11. Skill Share
    add_bullets_slide(prs, 11, "10 / Core Feature", "Skill Share & Request Guardrails",
        "Enforced in SkillRequestService.java and SkillSessionService.java.",
        [
            ("Post Lifecycle", ["Teach / Learn, Open / Closed", "Atomic post + skills TX"]),
            ("Request Rules", ["No self-requests", "Max 5 pending per student", "No duplicate requests"]),
            ("Session Rules", ["Only for CONFIRMED request", "endAt > startAt validated"]),
        ], "Explain the SkillRequestService guardrails and explicit transaction in SkillPostService.")

    # 12. Find Teammate
    add_bullets_slide(prs, 12, "11 / Core Feature", "Find Teammate & Capacity Rules",
        "Enforced in TeamPostService.java and TeamPost.java.",
        [
            ("Seat Calculation", ["Host takes 1 seat", "occupied = 1 + admitted", "FULL when occupied >= teamSize"]),
            ("Applicant Actions", ["Apply on open, non-full team", "Withdraw PENDING application"]),
            ("Host Actions", ["Admit or Decline PENDING", "Close / Reopen / Edit team"]),
        ], "Emphasize that 1 + admittedCount <= team_size is consistent across service, DTO, and UI.")

    # 13. Sessions, People & Lookups
    add_bullets_slide(prs, 13, "12 / Supporting Modules", "Sessions, People & Lookups",
        "Complete CRUD with cascade-aware delete confirmation dialogs.",
        [
            ("Sessions", ["Either participant can", "Complete or Cancel", "Only while SCHEDULED"]),
            ("People & Lookups", ["Paginated LIKE search", "Fictional @example.invalid", "ON DELETE warnings"]),
        ], "Explain safe LIKE escaping in JdbcUtils and custom confirmation dialogs.")

    # 14. Streams & Multithreading (real classes/methods)
    add_bullets_slide(prs, 14, "13 / Streams & Multithreading", "Java Streams & ScheduledExecutorService",
        "Real implementations in DashboardService.java and TeamExpirationScheduler.java.",
        [
            ("DashboardService.getDashboardStats()", ["topRequestedSkills via flatMap + groupingBy", "requestsPerCategory via groupingBy + counting", "averageTeamFillPercent via mapToDouble + average"]),
            ("TeamExpirationScheduler", ["Executors.newSingleThreadScheduledExecutor", "Daemon thread 'team-expiration-worker'", "Calls teamPostService.closeExpiredTeams()"]),
        ], "Quote the exact methods in DashboardService.java and TeamExpirationScheduler.java.")

    # 15. Demo Screenshots
    s15 = prs.slides.add_slide(prs.slide_layouts[6])
    add_bg_and_footer(s15, 15, "Show real localhost:8080 screenshots: Dashboard, Skill Share, and Find Teammate.")
    add_header(s15, "14 / Live Demo", "Application Screenshots (1366x768)")
    imgs = [
        ("Fig_6_1_Dashboard.png", "Fig 6.1: Dashboard", 0.5),
        ("Fig_6_2_Skill_Share.png", "Fig 6.2: Skill Share", 4.65),
        ("Fig_6_4_Find_Teammate.png", "Fig 6.4: Find Teammate", 8.8),
    ]
    for fn, cap, x in imgs:
        p = os.path.join(FIG_DIR, fn)
        if os.path.exists(p):
            s15.shapes.add_picture(p, Inches(x), Inches(2.0), width=Inches(3.95))
        tb = s15.shapes.add_textbox(Inches(x), Inches(4.5), Inches(3.95), Inches(0.4))
        pr = tb.text_frame.paragraphs[0]
        pr.alignment = PP_ALIGN.CENTER
        rr = add_run(pr, cap)
        rr.font.size = Pt(15); rr.font.italic = True; rr.font.color.rgb = MUTED

    # 16. Testing & Outcomes (real numbers)
    add_bullets_slide(prs, 16, "15 / Testing & Results", "Verified Unit Tests & Live Dataset",
        "Real results from mvn test and http://localhost:8080/api/dashboard.",
        [
            ("JUnit 5 + Mockito (mvn test)", ["19 tests run, 0 failures, 0 errors", "DashboardServiceTest: 2", "SkillRequestServiceTest: 7", "SkillSessionServiceTest: 4 · TeamPostServiceTest: 6"]),
            ("Live Localhost Dataset", ["59 students (@example.invalid)", "80 skill posts · 144 requests", "18 team posts · 69.9% avg fill"]),
        ], "State only verified numbers from mvn test and dashboard_api.json.")

    # 17. Setup & Demo Flow
    add_bullets_slide(prs, 17, "16 / Local Setup & Demo", "Running Locally on MySQL 8",
        "Simple reproducible workflow with zero external services.",
        [
            ("CLI Setup", ["db:init (11 tables)", "db:seed + db:seed:generate", "mvn spring-boot:run"]),
            ("Demo Order", ["1. Switch Acting-as student", "2. Send & confirm Skill Request", "3. Apply & admit in Team", "4. Inspect Java Stream Insights"]),
        ], "Walk through the live demo order.")

    # 18. Thank You
    s18 = prs.slides.add_slide(prs.slide_layouts[6])
    add_bg_and_footer(s18, 18, "Thank the evaluators and invite viva questions.")
    tb = s18.shapes.add_textbox(Inches(1.0), Inches(2.5), Inches(11.3), Inches(2.5))
    tf = tb.text_frame
    p = tf.paragraphs[0]
    p.alignment = PP_ALIGN.CENTER
    r = add_run(p, "Thank You")
    r.font.size = Pt(54); r.font.bold = True; r.font.color.rgb = DARK_TEAL
    p2 = tf.add_paragraph(); p2.alignment = PP_ALIGN.CENTER; p2.space_before = Pt(12)
    r2 = add_run(p2, "Questions & Live Demonstration")
    r2.font.size = Pt(24); r2.font.color.rgb = TEAL

    prs.save(OUT_PPTX)
    print("Saved presentation:", OUT_PPTX)


if __name__ == "__main__":
    build()
