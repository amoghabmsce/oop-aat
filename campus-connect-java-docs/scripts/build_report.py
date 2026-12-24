import os
import docx
from docx import Document
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.section import WD_SECTION
from docx.oxml import OxmlElement, parse_xml
from docx.oxml.ns import qn, nsdecls

BASE = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
FIG_DIR = os.path.join(BASE, "figures")
OUT_DOCX = os.path.join(BASE, "Campus_Connect_Java_Report.docx")

TEAL_HEX = "16766D"
DARK_TEAL = RGBColor(0x17, 0x4C, 0x49)
MUTED = RGBColor(0x5B, 0x72, 0x70)


def setup_section(section):
    section.page_width = Inches(8.5)
    section.page_height = Inches(11.0)
    section.top_margin = Inches(0.96)
    section.bottom_margin = Inches(0.83)
    section.left_margin = Inches(0.5)
    section.right_margin = Inches(0.5)


def set_page_number_format(section, fmt="decimal", start=None):
    sectPr = section._sectPr
    pgNumType = sectPr.find(qn("w:pgNumType"))
    if pgNumType is None:
        pgNumType = OxmlElement("w:pgNumType")
        sectPr.append(pgNumType)
    pgNumType.set(qn("w:fmt"), fmt)
    if start is not None:
        pgNumType.set(qn("w:start"), str(start))


def add_page_number_footer(section):
    section.footer.is_linked_to_previous = False
    p = section.footer.paragraphs[0]
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = p.add_run()
    run.font.name = "Times New Roman"
    run.font.size = Pt(11)
    fldChar1 = parse_xml(r'<w:fldChar %s w:fldCharType="begin"/>' % nsdecls("w"))
    instrText = parse_xml(r'<w:instrText %s xml:space="preserve"> PAGE </w:instrText>' % nsdecls("w"))
    fldChar2 = parse_xml(r'<w:fldChar %s w:fldCharType="separate"/>' % nsdecls("w"))
    fldChar3 = parse_xml(r'<w:fldChar %s w:fldCharType="end"/>' % nsdecls("w"))
    run._r.append(fldChar1)
    run._r.append(instrText)
    run._r.append(fldChar2)
    run._r.append(fldChar3)


def add_toc_field(doc):
    p = doc.add_paragraph()
    run = p.add_run()
    fldChar1 = parse_xml(r'<w:fldChar %s w:fldCharType="begin"/>' % nsdecls("w"))
    instrText = parse_xml(r'<w:instrText %s xml:space="preserve"> TOC \o "1-3" \h \z \u </w:instrText>' % nsdecls("w"))
    fldChar2 = parse_xml(r'<w:fldChar %s w:fldCharType="separate"/>' % nsdecls("w"))
    fldChar3 = parse_xml(r'<w:fldChar %s w:fldCharType="end"/>' % nsdecls("w"))
    run._r.append(fldChar1)
    run._r.append(instrText)
    run._r.append(fldChar2)
    run._r.append(fldChar3)
    note = doc.add_paragraph("(Right-click the Table of Contents and select 'Update Field' in Word to refresh page numbers.)")
    note.runs[0].italic = True
    note.runs[0].font.size = Pt(10)


def style_doc(doc):
    normal = doc.styles["Normal"]
    normal.font.name = "Times New Roman"
    normal.font.size = Pt(12)
    normal.paragraph_format.line_spacing = 1.15
    normal.paragraph_format.space_after = Pt(6)

    for name, size in [("Heading 1", 16), ("Heading 2", 14), ("Heading 3", 12)]:
        st = doc.styles[name]
        st.font.name = "Times New Roman"
        st.font.size = Pt(size)
        st.font.bold = True
        st.font.color.rgb = DARK_TEAL
        st.paragraph_format.space_before = Pt(10)
        st.paragraph_format.space_after = Pt(4)


def add_center(doc, text, size=12, bold=False, italic=False, space_after=4, color=None):
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_after = Pt(space_after)
    r = p.add_run(text)
    r.font.name = "Times New Roman"
    r.font.size = Pt(size)
    r.bold = bold
    r.italic = italic
    if color:
        r.font.color.rgb = color
    return p


def add_figure(doc, filename, caption, width_in=6.4):
    path = os.path.join(FIG_DIR, filename)
    if not os.path.exists(path):
        p = doc.add_paragraph(f"[Missing Figure: {filename}]")
        return
    p_img = doc.add_paragraph()
    p_img.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_img.paragraph_format.space_before = Pt(6)
    p_img.paragraph_format.space_after = Pt(2)
    p_img.add_run().add_picture(path, width=Inches(width_in))

    p_cap = doc.add_paragraph()
    p_cap.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_cap.paragraph_format.space_after = Pt(10)
    r = p_cap.add_run(caption)
    r.font.name = "Times New Roman"
    r.font.size = Pt(10.5)
    r.italic = True
    r.bold = True


def add_table(doc, headers, rows, caption=None):
    if caption:
        p = doc.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p.paragraph_format.space_before = Pt(6)
        p.paragraph_format.space_after = Pt(3)
        r = p.add_run(caption)
        r.bold = True
        r.font.size = Pt(11)

    tbl = doc.add_table(rows=1 + len(rows), cols=len(headers))
    tbl.style = "Table Grid"
    for j, h in enumerate(headers):
        cell = tbl.rows[0].cells[j]
        cell.text = h
        for p in cell.paragraphs:
            for r in p.runs:
                r.bold = True
                r.font.name = "Times New Roman"
                r.font.size = Pt(11)
        shading = parse_xml(f'<w:shd {nsdecls("w")} w:fill="E3F1E7"/>')
        cell._tc.get_or_add_tcPr().append(shading)

    for i, row in enumerate(rows, start=1):
        for j, val in enumerate(row):
            cell = tbl.rows[i].cells[j]
            cell.text = str(val)
            for p in cell.paragraphs:
                p.paragraph_format.space_after = Pt(2)
                for r in p.runs:
                    r.font.name = "Times New Roman"
                    r.font.size = Pt(10.5)
    doc.add_paragraph().paragraph_format.space_after = Pt(4)


def add_code_block(doc, title, code_text):
    p_t = doc.add_paragraph()
    p_t.paragraph_format.space_before = Pt(4)
    p_t.paragraph_format.space_after = Pt(2)
    rt = p_t.add_run(title)
    rt.bold = True
    rt.font.size = Pt(10.5)

    tbl = doc.add_table(rows=1, cols=1)
    tbl.style = "Table Grid"
    cell = tbl.cell(0, 0)
    shading = parse_xml(f'<w:shd {nsdecls("w")} w:fill="F4F9F8"/>')
    cell._tc.get_or_add_tcPr().append(shading)
    p = cell.paragraphs[0]
    p.paragraph_format.space_after = Pt(2)
    r = p.add_run(code_text.strip())
    r.font.name = "Courier New"
    r.font.size = Pt(9)
    doc.add_paragraph().paragraph_format.space_after = Pt(4)


def build():
    doc = Document()
    style_doc(doc)

    # --- SECTION 1: Title, Certificate, Declaration (No page numbers) ---
    sec1 = doc.sections[0]
    setup_section(sec1)

    # Title Page
    vtu_logo = os.path.join(FIG_DIR, "logos", "logo_1.jpeg")
    bms_logo = os.path.join(FIG_DIR, "logos", "logo_2.png")
    add_center(doc, "VISVESVARAYA TECHNOLOGICAL UNIVERSITY", 15, bold=True)
    add_center(doc, "“Jnana Sangama”, Belgaum - 590014, Karnataka.", 11, space_after=8)
    if os.path.exists(vtu_logo):
        p = doc.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p.add_run().add_picture(vtu_logo, width=Inches(1.1))

    add_center(doc, "Java Programming Project Report", 14, bold=True, space_after=2)
    add_center(doc, "On", 12, space_after=2)
    add_center(doc, "“Campus Connect”", 18, bold=True, color=DARK_TEAL, space_after=10)

    add_center(doc, "Submitted by", 12, italic=True, space_after=4)
    add_center(doc, "[Student 1 Name] ([Student 1 USN])", 12, bold=True, space_after=2)
    add_center(doc, "[Student 2 Name] ([Student 2 USN])", 12, bold=True, space_after=2)
    add_center(doc, "[Student 3 Name] ([Student 3 USN])", 12, bold=True, space_after=2)
    add_center(doc, "[Student 4 Name] ([Student 4 USN])", 12, bold=True, space_after=10)

    add_center(doc, "Under the Guidance of", 12, italic=True, space_after=2)
    add_center(doc, "[Guide Name]", 12, bold=True, space_after=1)
    add_center(doc, "[Guide Designation]", 11, space_after=10)

    add_center(doc, "in partial fulfillment for the award of the degree of", 11, space_after=2)
    add_center(doc, "BACHELOR OF ENGINEERING", 13, bold=True, space_after=2)
    add_center(doc, "in", 11, space_after=2)
    add_center(doc, "[Department]", 13, bold=True, space_after=8)
    if os.path.exists(bms_logo):
        p = doc.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p.add_run().add_picture(bms_logo, width=Inches(1.05))
    add_center(doc, "[College Name]", 13, bold=True, space_after=2)
    add_center(doc, "(Autonomous Institution under VTU)", 11, space_after=2)
    add_center(doc, "[Academic Year]", 12, bold=True)

    doc.add_page_break()

    # Certificate
    add_center(doc, "[College Name]", 14, bold=True, space_after=2)
    add_center(doc, "(Affiliated to Visvesvaraya Technological University, Belgaum)", 11, space_after=2)
    add_center(doc, "[Department]", 13, bold=True, space_after=12)
    add_center(doc, "CERTIFICATE", 16, bold=True, space_after=12)
    p = doc.add_paragraph(
        "This is to certify that the project work entitled “Campus Connect” carried out by "
        "[Student 1 Name] ([Student 1 USN]), [Student 2 Name] ([Student 2 USN]), "
        "[Student 3 Name] ([Student 3 USN]), and [Student 4 Name] ([Student 4 USN]), "
        "bonafide students of [College Name], in partial fulfillment for the award of Bachelor of Engineering "
        "in [Department] of Visvesvaraya Technological University, Belgaum during the year [Academic Year]. "
        "The project report has been approved as it satisfies the academic requirements in respect of "
        "[Course Code & Title] prescribed for the said degree."
    )
    p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
    doc.add_paragraph("\n\n")
    add_table(doc, ["Signature of the Guide", "Signature of the HOD"],
              [["[Guide Name]\n[Guide Designation]", "[HOD Name]\nProf & Head, [Department]"]])
    doc.add_paragraph("\nExternal Viva\nName of the Examiner\t\t\t\tSignature with date\n1)\n2)")

    doc.add_page_break()

    # Declaration
    add_center(doc, "[College Name]", 14, bold=True, space_after=2)
    add_center(doc, "[Department]", 13, bold=True, space_after=12)
    add_center(doc, "DECLARATION", 16, bold=True, space_after=12)
    p = doc.add_paragraph(
        "We, [Student 1 Name] ([Student 1 USN]), [Student 2 Name] ([Student 2 USN]), "
        "[Student 3 Name] ([Student 3 USN]), and [Student 4 Name] ([Student 4 USN]), students of "
        "[Department], [College Name], hereby declare that this project entitled “Campus Connect” "
        "has been carried out by us under the guidance of [Guide Name], [Guide Designation], "
        "during [Academic Year]. We also declare that to the best of our knowledge and belief, "
        "the work reported here does not form part of any other report by any other students."
    )
    p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
    doc.add_paragraph("Date: [Submission Date]\nPlace: Bengaluru\n\nSignatures:\n1. [Student 1 Name]\n2. [Student 2 Name]\n3. [Student 3 Name]\n4. [Student 4 Name]")

    # --- SECTION 2: Roman Numerals (Acknowledgement, Abstract, TOC, LOF, LOT) ---
    sec2 = doc.add_section(WD_SECTION.NEW_PAGE)
    setup_section(sec2)
    set_page_number_format(sec2, "lowerRoman", start=1)
    add_page_number_footer(sec2)

    add_center(doc, "ACKNOWLEDGEMENT", 16, bold=True, space_after=10)
    doc.add_paragraph(
        "We express our sincere gratitude to our project guide [Guide Name], [Guide Designation], "
        "for their continuous guidance, constructive feedback, and encouragement throughout the "
        "development of Campus Connect. We also thank [HOD Name], Head of [Department], and the "
        "management of [College Name] for providing the laboratory infrastructure and academic environment "
        "needed to complete this Java project."
    )
    doc.add_page_break()

    add_center(doc, "ABSTRACT", 16, bold=True, space_after=10)
    doc.add_paragraph(
        "Campus Connect is a localhost Java 17 and Spring Boot 3 application designed to demonstrate "
        "core Object-Oriented Programming (OOP) principles and plain JDBC persistence on MySQL 8. "
        "The platform enables students to share peer-learning offers (Skill Share), recruit teammates "
        "for campus events (Find Teammate), manage connection requests and scheduled sessions, and inspect "
        "live Java Stream-computed insights. Rather than relying on an ORM, all SQL queries are executed "
        "explicitly through parameterized PreparedStatement calls inside a layered DAO architecture. "
        "Business rules—such as preventing self-requests, capping pending requests at 5 per student, "
        "enforcing team capacity including the host seat, and validating session schedules—are enforced "
        "directly in the Java service layer using custom exceptions and verified with 19 JUnit 5 and Mockito unit tests."
    )
    doc.add_page_break()

    add_center(doc, "TABLE OF CONTENTS", 16, bold=True, space_after=10)
    add_toc_field(doc)
    doc.add_page_break()

    add_center(doc, "LIST OF FIGURES", 16, bold=True, space_after=10)
    fig_list = [
        ("Fig 4.1", "Campus Connect 4-Layer System Architecture", "Ch. 4"),
        ("Fig 4.2", "Java Package Structure (com.campusconnect)", "Ch. 4"),
        ("Fig 4.3", "UML Class Diagram (Inheritance, Interfaces, Generics & Exceptions)", "Ch. 4"),
        ("Fig 4.4", "Entity-Relationship Diagram (Chen Notation)", "Ch. 4"),
        ("Fig 4.5", "Relational Database Schema (11 Tables)", "Ch. 4"),
        ("Fig 4.6", "Sequence Diagram — Send and Confirm Skill Request", "Ch. 4"),
        ("Fig 4.7", "State Transition Diagram — SkillRequest and SkillSession", "Ch. 4"),
        ("Fig 6.1", "Dashboard Page with Acting-As Switcher and Live Counts", "Ch. 6"),
        ("Fig 6.2", "Skill Share Explore Page with Action-Capability Buttons", "Ch. 6"),
        ("Fig 6.3", "Skill Share Request Modal Dialog", "Ch. 6"),
        ("Fig 6.4", "Find Teammate Page Showing Team Cards and Seat Counts", "Ch. 6"),
        ("Fig 6.5", "Find Teammate Inline Roster View", "Ch. 6"),
        ("Fig 6.6", "Requests Page (Incoming / Outgoing Tabs)", "Ch. 6"),
        ("Fig 6.7", "Sessions Page (Empty State / Scheduled Sessions)", "Ch. 6"),
        ("Fig 6.8", "People Directory Page (Search & Pagination)", "Ch. 6"),
        ("Fig 6.9", "Lookups Page (Departments, Categories, Skills)", "Ch. 6"),
        ("Fig 6.10", "Insights Page (3 Java Stream-Computed Statistics)", "Ch. 6"),
        ("Fig 6.11", "Client-Side Validation Error in Add Student Dialog", "Ch. 6"),
        ("Fig 6.12", "Custom Delete Confirmation Dialog Explaining Cascade Rules", "Ch. 6"),
    ]
    add_table(doc, ["Figure No.", "Caption", "Chapter"], fig_list)
    doc.add_page_break()

    add_center(doc, "LIST OF TABLES", 16, bold=True, space_after=10)
    tbl_list = [
        ("Table 3.1", "Hardware Requirements", "Ch. 3"),
        ("Table 3.2", "Software Requirements", "Ch. 3"),
        ("Table 4.1", "Mapping of Java & OOP Concepts to Project Classes", "Ch. 4"),
        ("Table 5.1", "REST API Endpoints and Server Action Flags", "Ch. 5"),
        ("Table 6.1", "Functional & Business-Rule Test Cases", "Ch. 6"),
        ("Table 6.2", "JUnit 5 & Mockito Unit Test Suite Results (mvn test)", "Ch. 6"),
    ]
    add_table(doc, ["Table No.", "Title", "Chapter"], tbl_list)

    # --- SECTION 3: Arabic Numerals starting at 1 (Chapters 1..8) ---
    sec3 = doc.add_section(WD_SECTION.NEW_PAGE)
    setup_section(sec3)
    set_page_number_format(sec3, "decimal", start=1)
    add_page_number_footer(sec3)

    # CHAPTER 1
    doc.add_heading("1. INTRODUCTION", level=1)
    doc.add_heading("1.1 Overview", level=2)
    doc.add_paragraph(
        "Campus Connect is a peer-to-peer campus collaboration application built in Java 17 using Spring Boot 3, "
        "plain JDBC, and MySQL 8. It runs locally for single-user demonstration without external internet dependencies, "
        "authentication servers, or third-party cloud APIs. Identity is simulated cleanly via a global 'Acting as' "
        "student selector in the top bar, persisted in browser localStorage."
    )
    doc.add_heading("1.2 Problem Statement & Motivation", level=2)
    doc.add_paragraph(
        "Students frequently rely on informal messaging groups to find study partners or hackathon teammates. "
        "Opportunities get buried, capacity limits are not tracked, and there is no structured lifecycle from "
        "a peer request to a scheduled learning session. Campus Connect solves this with a structured, rule-enforced "
        "workflow backed by clean Object-Oriented Java design."
    )
    doc.add_heading("1.3 Objectives & Scope", level=2)
    for item in [
        "Demonstrate core Java OOP concepts: encapsulation, abstract inheritance, interfaces, polymorphism, generics, enums, custom exceptions, Java Streams, Java Time API, and ScheduledExecutorService multithreading.",
        "Persist 11 relational tables in MySQL 8 using plain JDBC (Connection, PreparedStatement, ResultSet) with explicit transaction control.",
        "Enforce all domain business rules in the Java service layer and expose server-computed action flags (ActionViews) to a responsive offline Campus Atlas UI."
    ]:
        doc.add_paragraph(item, style="List Bullet")

    # CHAPTER 2
    doc.add_heading("2. TECHNOLOGY SURVEY", level=1)
    doc.add_heading("2.1 Java 17 & Object-Oriented Programming", level=2)
    doc.add_paragraph(
        "Java 17 (LTS) provides records (used for DashboardStats and ActionViews DTOs), sealed-friendly switch/stream expressions, "
        "the java.time API (LocalDate, LocalDateTime), and java.util.concurrent.ScheduledExecutorService for background scheduling."
    )
    doc.add_heading("2.2 Spring Boot 3 (Web & Bean Validation)", level=2)
    doc.add_paragraph(
        "Spring Boot 3.3.5 provides embedded Tomcat hosting, dependency injection for DAOs and services, "
        "Bean Validation (@Valid, @NotBlank, @Min, @Max) on REST payloads, and @RestControllerAdvice for centralized JSON error mapping."
    )
    doc.add_heading("2.3 Plain JDBC & MySQL 8", level=2)
    doc.add_paragraph(
        "Instead of Hibernate/JPA, all database access uses javax.sql.DataSource (configured via MysqlDataSource in DataSourceConfig) "
        "with try-with-resources and parameterized PreparedStatement queries. MySQL 8 InnoDB enforces foreign keys and CHECK constraints."
    )
    doc.add_heading("2.4 Static HTML, CSS & Vanilla JavaScript", level=2)
    doc.add_paragraph(
        "The frontend is served from src/main/resources/static/ with zero build tools or external CDNs, using offline system "
        "fallback fonts (Georgia and system-ui) and plain-text DOM creation to prevent XSS."
    )

    # CHAPTER 3
    doc.add_heading("3. SYSTEM REQUIREMENTS SPECIFICATION", level=1)
    doc.add_heading("3.1 Hardware Requirements", level=2)
    add_table(doc, ["Component", "Minimum Requirement"], [
        ["Processor", "Intel Core i3 / AMD Ryzen 3 or higher"],
        ["RAM", "4 GB (8 GB recommended)"],
        ["Storage", "2 GB free disk space"],
        ["Display", "1366 x 768 resolution or higher"],
    ], caption="Table 3.1: Hardware Requirements")

    doc.add_heading("3.2 Software Requirements", level=2)
    add_table(doc, ["Software", "Version / Purpose"], [
        ["Operating System", "Windows 10/11, Linux, or macOS"],
        ["Java Development Kit", "JDK 17 (Temurin 17.0.20.1 verified)"],
        ["Build Tool", "Apache Maven 3.x"],
        ["Framework", "Spring Boot 3.3.5 (spring-boot-starter-web, validation, test)"],
        ["Database", "MySQL 8.0.16+ (InnoDB, utf8mb4) + mysql-connector-j"],
        ["Browser", "Microsoft Edge / Google Chrome / Firefox (localhost:8080)"],
    ], caption="Table 3.2: Software Requirements")

    doc.add_heading("3.3 Functional Requirements & Business Rules", level=2)
    for rule in [
        "Students cannot send a SkillRequest on their own SkillPost (SelfRequestException).",
        "Students cannot have more than 5 PENDING SkillRequests at a time (PendingRequestLimitException).",
        "Duplicate SkillRequests on the same post by the same student are rejected (DuplicateResourceException).",
        "Only PENDING requests on OPEN posts can be CONFIRMED by the post author.",
        "SkillSessions can only be scheduled 1:1 for a CONFIRMED request, with endAt strictly after startAt.",
        "Team hosts cannot apply to their own team (SelfRequestException); team capacity counts 1 host + admitted members <= team_size (TeamFullException).",
        "Applicants can withdraw their own PENDING team application; expired teams (apply_by < today) are closed automatically by TeamExpirationScheduler."
    ]:
        doc.add_paragraph(rule, style="List Bullet")

    doc.add_heading("3.4 Non-Functional Requirements", level=2)
    doc.add_paragraph(
        "All SQL queries use parameterized PreparedStatement to prevent SQL injection. All UI text is rendered via "
        "textContent (no innerHTML). Tap targets meet 44px minimum height with visible focus rings."
    )

    # CHAPTER 4
    doc.add_heading("4. SYSTEM DESIGN", level=1)
    doc.add_heading("4.1 Layered Architecture", level=2)
    doc.add_paragraph("Figure 4.1 illustrates the 4-layer architecture separating presentation, REST API, service logic, and plain JDBC persistence.")
    add_figure(doc, "Fig_4_1_System_Architecture.png", "Fig 4.1: Campus Connect 4-Layer System Architecture")

    doc.add_heading("4.2 Package Structure", level=2)
    doc.add_paragraph("Figure 4.2 shows the modular package layout under com.campusconnect.")
    add_figure(doc, "Fig_4_2_Package_Diagram.png", "Fig 4.2: Java Package Structure (com.campusconnect)")

    doc.add_heading("4.3 UML Class Diagram & OOP Mapping", level=2)
    add_figure(doc, "Fig_4_3_UML_Class_Diagram.png", "Fig 4.3: UML Class Diagram (Inheritance, Interfaces, Generics & Exceptions)")
    add_table(doc, ["Java / OOP Concept", "Implementation Class / File"], [
        ["Encapsulation & Constructor Validation", "Post, SkillPost, TeamPost, Student, SkillSession (model/)"],
        ["Inheritance & Abstract Classes", "abstract class Post extended by SkillPost and TeamPost"],
        ["Interfaces & Polymorphism", "Repository<T, ID> and Searchable<T> implemented by JDBC DAOs"],
        ["Collections & Generics", "Page<T>, Set<Integer> (LinkedHashSet), Map<String, Long> (LinkedHashMap)"],
        ["Streams & Lambdas", "DashboardService.getDashboardStats(), SkillRequestService.findAll()"],
        ["Custom Exceptions & Try-With-Resources", "BusinessRuleException hierarchy; try-with-resources in all DAOs"],
        ["Explicit JDBC Transactions", "SkillPostService.create()/update(), TeamPostService.create()"],
        ["Enums", "YearOfStudy, PostStatus, PostType, RequestStatus, SessionStatus, TeamMemberStatus"],
        ["Multithreading", "TeamExpirationScheduler (ScheduledExecutorService daemon thread)"],
        ["Java Time API", "LocalDate (TeamPost) and LocalDateTime (Post, Student, SkillSession)"],
    ], caption="Table 4.1: Mapping of Java & OOP Concepts to Project Classes")

    doc.add_heading("4.4 ER Diagram & Relational Schema", level=2)
    add_figure(doc, "Fig_4_4_Chen_ER_Diagram.png", "Fig 4.4: Entity-Relationship Diagram (Chen Notation)")
    add_figure(doc, "Fig_4_5_Relational_Schema.png", "Fig 4.5: Relational Database Schema (11 Tables)")

    doc.add_heading("4.5 Sequence & State Diagrams", level=2)
    add_figure(doc, "Fig_4_6_Sequence_Skill_Request.png", "Fig 4.6: Sequence Diagram — Send and Confirm Skill Request")
    add_figure(doc, "Fig_4_7_State_Skill_Request.png", "Fig 4.7: State Transition Diagram — SkillRequest and SkillSession")

    # CHAPTER 5
    doc.add_heading("5. IMPLEMENTATION", level=1)
    doc.add_heading("5.1 Domain Models, Enums & Custom Exceptions", level=2)
    add_code_block(doc, "Snippet 5.1: Abstract Post & Polymorphic getSummary() (model/Post.java)",
                   "public abstract class Post {\n"
                   "    protected Post(Integer id, int authorId, String title, String description,\n"
                   "                   PostStatus status, LocalDateTime createdAt) {\n"
                   "        if (authorId <= 0) throw new IllegalArgumentException(\"authorId must be positive\");\n"
                   "        if (title == null || title.trim().length() < 3)\n"
                   "            throw new IllegalArgumentException(\"title must be at least 3 characters\");\n"
                   "        ...\n"
                   "    }\n"
                   "    public abstract String getSummary();\n"
                   "}")

    doc.add_heading("5.2 Plain JDBC DAOs & Explicit Transactions", level=2)
    add_code_block(doc, "Snippet 5.2: Atomic SkillPost Insert (service/SkillPostService.java)",
                   "conn = dataSource.getConnection();\n"
                   "conn.setAutoCommit(false);\n"
                   "SkillPost saved = skillPostDao.save(conn, post);\n"
                   "conn.commit();")

    doc.add_heading("5.3 Service Layer, Java Streams & Multithreading", level=2)
    add_code_block(doc, "Snippet 5.3: Stream Aggregation (service/DashboardService.java)",
                   "double averageTeamFillPercent = teams.stream()\n"
                   "        .filter(t -> t.getTeamSize() > 0)\n"
                   "        .mapToDouble(t -> Math.min(100.0, (t.getOccupiedSeats() * 100.0) / t.getTeamSize()))\n"
                   "        .average().orElse(0.0);")
    add_code_block(doc, "Snippet 5.4: Background Scheduler (task/TeamExpirationScheduler.java)",
                   "executor = Executors.newSingleThreadScheduledExecutor(r -> {\n"
                   "    Thread t = new Thread(r, \"team-expiration-worker\");\n"
                   "    t.setDaemon(true);\n"
                   "    return t;\n"
                   "});\n"
                   "executor.scheduleAtFixedRate(this::runSafely, 1, 60, TimeUnit.MINUTES);")

    doc.add_heading("5.4 REST Controllers, ActionViews DTOs & Frontend UI", level=2)
    add_table(doc, ["Module / Controller", "Base Endpoint", "Action Flags Returned"], [
        ["DashboardController", "/api/dashboard", "Counts + 3 Stream-computed stats"],
        ["SkillPostController", "/api/skill-posts", "canRequest, canEdit, canClose, canReopen, canDelete"],
        ["TeamPostController", "/api/teams", "full, occupiedSeats, canApply, canWithdraw, canAdmit, canDecline"],
        ["SkillRequestController", "/api/skill-requests", "canConfirm, canDecline, canCancel, canSchedule, canDelete"],
        ["SkillSessionController", "/api/sessions", "canComplete, canCancel, canDelete"],
        ["StudentController", "/api/students", "Paginated Page<Student> search + CRUD"],
        ["LookupController", "/api/lookups", "Departments, Categories, Skills CRUD"],
    ], caption="Table 5.1: REST API Endpoints and Server Action Flags")

    # CHAPTER 6
    doc.add_heading("6. TESTING & RESULTS", level=1)
    doc.add_heading("6.1 Test Cases Table", level=2)
    add_table(doc, ["TC ID", "Scenario", "Expected Result", "Actual Result"], [
        ["TC-01", "Request own SkillPost", "Throws SelfRequestException (400)", "PASS (Verified in SkillRequestServiceTest)"],
        ["TC-02", "Send 6th pending request", "Throws PendingRequestLimitException (409)", "PASS (Verified in SkillRequestServiceTest)"],
        ["TC-03", "Confirm request on closed post", "Throws BusinessRuleException POST_CLOSED", "PASS (Verified in SkillRequestServiceTest)"],
        ["TC-04", "Admit member when 1+admitted == team_size", "Throws TeamFullException (409)", "PASS (Verified in TeamPostServiceTest)"],
        ["TC-05", "Withdraw pending team application", "Deletes pending team_members row", "PASS (Verified in TeamPostServiceTest)"],
        ["TC-06", "Schedule session with endAt < startAt", "Throws IllegalArgumentException", "PASS (Verified in SkillSessionServiceTest)"],
        ["TC-07", "Participant completes SCHEDULED session", "Transitions status to COMPLETED", "PASS (Verified in SkillSessionServiceTest)"],
        ["TC-08", "Compute 3 Dashboard Stream statistics", "Accurate counts & 75.0% avg fill", "PASS (Verified in DashboardServiceTest)"],
    ], caption="Table 6.1: Functional & Business-Rule Test Cases")

    doc.add_heading("6.2 JUnit 5 & Mockito Unit Test Results", level=2)
    doc.add_paragraph(
        "Running mvn test in campus-connect-dbms-java executed 19 unit tests across 4 test classes with 0 failures, "
        "0 errors, and 0 skipped tests (BUILD SUCCESS in 3.754 s)."
    )
    add_table(doc, ["Test Class", "Tests Run", "Failures", "Errors", "Time (s)"], [
        ["DashboardServiceTest", "2", "0", "0", "1.184"],
        ["SkillRequestServiceTest", "7", "0", "0", "0.054"],
        ["SkillSessionServiceTest", "4", "0", "0", "0.017"],
        ["TeamPostServiceTest", "6", "0", "0", "0.114"],
        ["Total", "19", "0", "0", "1.369"],
    ], caption="Table 6.2: JUnit 5 & Mockito Unit Test Suite Results (mvn test)")

    doc.add_heading("6.3 Live Application Screenshots", level=2)
    doc.add_paragraph(
        "Screenshots were captured from the live application at http://localhost:8080 (1366x768) populated with "
        "59 fictional students (@example.invalid), 80 skill posts, 144 requests, and 18 team posts (69.9% average fill)."
    )
    screenshots = [
        ("Fig_6_1_Dashboard.png", "Fig 6.1: Dashboard Page with Acting-As Switcher and Live Counts"),
        ("Fig_6_2_Skill_Share.png", "Fig 6.2: Skill Share Explore Page with Action-Capability Buttons"),
        ("Fig_6_3_Request_Modal.png", "Fig 6.3: Skill Share Request Modal Dialog"),
        ("Fig_6_4_Find_Teammate.png", "Fig 6.4: Find Teammate Page Showing Team Cards and Seat Counts"),
        ("Fig_6_5_Team_Roster.png", "Fig 6.5: Find Teammate Inline Roster View"),
        ("Fig_6_6_Requests.png", "Fig 6.6: Requests Page (Incoming / Outgoing Tabs)"),
        ("Fig_6_7_Sessions.png", "Fig 6.7: Sessions Page"),
        ("Fig_6_8_People.png", "Fig 6.8: People Directory Page (Search & Pagination)"),
        ("Fig_6_9_Lookups.png", "Fig 6.9: Lookups Page (Departments, Categories, Skills)"),
        ("Fig_6_10_Insights.png", "Fig 6.10: Insights Page (3 Java Stream-Computed Statistics)"),
        ("Fig_6_11_Validation_Error.png", "Fig 6.11: Client-Side Validation Error in Add Student Dialog"),
        ("Fig_6_12_Delete_Confirm_Dialog.png", "Fig 6.12: Custom Delete Confirmation Dialog Explaining Cascade Rules"),
    ]
    for fname, cap in screenshots:
        add_figure(doc, fname, cap, width_in=6.2)

    # CHAPTER 7
    doc.add_heading("7. CONCLUSION, LIMITATIONS & FUTURE ENHANCEMENTS", level=1)
    doc.add_heading("7.1 Conclusion", level=2)
    doc.add_paragraph(
        "Campus Connect successfully demonstrates Object-Oriented Java 17 design, custom exception handling, "
        "Java Streams, ScheduledExecutorService multithreading, and plain JDBC persistence on MySQL 8 without an ORM."
    )
    doc.add_heading("7.2 Known Limitations", level=2)
    for lim in [
        "Designed as a localhost single-user demo; authentication and sign-in are intentionally omitted in favor of the 'Acting as' switcher.",
        "All dataset records are fictional (@example.invalid) and generated for demonstration.",
        "Uses a single MysqlDataSource bean rather than a production connection pool."
    ]:
        doc.add_paragraph(lim, style="List Bullet")

    doc.add_heading("7.3 Future Enhancements", level=2)
    doc.add_paragraph(
        "Future iterations can add Spring Security authentication, connection pooling via HikariCP, "
        "and integration tests using Testcontainers MySQL."
    )

    # CHAPTER 8
    doc.add_heading("8. REFERENCES", level=1)
    refs = [
        "[1] Oracle, 'Java SE 17 Documentation & java.time / java.util.concurrent APIs', docs.oracle.com/en/java/javase/17/.",
        "[2] Spring, 'Spring Boot 3.3 Reference Documentation', docs.spring.io/spring-boot/.",
        "[3] MySQL, 'MySQL 8.0 Reference Manual & Connector/J Developer Guide', dev.mysql.com/doc/.",
        "[4] JUnit Team, 'JUnit 5 User Guide', junit.org/junit5/docs/current/user-guide/.",
        "[5] Mockito, 'Mockito Framework Documentation', site.mockito.org/.",
    ]
    for r in refs:
        doc.add_paragraph(r)

    doc.save(OUT_DOCX)
    print("Saved report:", OUT_DOCX)


if __name__ == "__main__":
    build()
