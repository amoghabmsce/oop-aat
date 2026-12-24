import os
import matplotlib.pyplot as plt
import matplotlib.patches as patches

OUT_DIR = os.path.join(os.path.dirname(__file__), "..", "figures")
os.makedirs(OUT_DIR, exist_ok=True)

TEAL = "#16766d"
DARK_TEAL = "#174c49"
SOFT_GREEN = "#e3f1e7"
SKY = "#edf6f8"
BORDER = "#7a9692"
BG = "#ffffff"
WARN_BG = "#fff4e5"
WARN_FG = "#8a4b08"
ERR_BG = "#fef2f2"
ERR_FG = "#b42318"


def new_fig(w=11, h=6.2):
    fig, ax = plt.subplots(figsize=(w, h), dpi=200)
    fig.patch.set_facecolor(BG)
    ax.set_facecolor(BG)
    ax.set_xlim(0, 100)
    ax.set_ylim(0, 100)
    ax.axis("off")
    return fig, ax


def box(ax, x, y, w, h, title, lines=None, fc=SKY, ec=TEAL, title_color=DARK_TEAL, lw=1.6, fs=9.5):
    rect = patches.FancyBboxPatch((x, y), w, h, boxstyle="round,pad=0.6,rounding_size=1.5",
                                  facecolor=fc, edgecolor=ec, linewidth=lw)
    ax.add_patch(rect)
    if lines:
        ax.text(x + w / 2, y + h - 3.2, title, ha="center", va="top",
                fontsize=fs, fontweight="bold", color=title_color, family="sans-serif")
        ax.plot([x + 1, x + w - 1], [y + h - 6.2, y + h - 6.2], color=BORDER, lw=0.8)
        body = "\n".join(lines)
        ax.text(x + w / 2, y + h - 7.5, body, ha="center", va="top",
                fontsize=fs - 1.3, color="#243b39", family="sans-serif", linespacing=1.35)
    else:
        ax.text(x + w / 2, y + h / 2, title, ha="center", va="center",
                fontsize=fs, fontweight="bold", color=title_color, family="sans-serif")


def arrow(ax, x1, y1, x2, y2, label="", color=DARK_TEAL, style="->"):
    ax.annotate("", xy=(x2, y2), xytext=(x1, y1),
                arrowprops=dict(arrowstyle=style, color=color, lw=1.4, shrinkA=2, shrinkB=2))
    if label:
        mx, my = (x1 + x2) / 2, (y1 + y2) / 2
        ax.text(mx, my + 1.5, label, ha="center", va="bottom", fontsize=8,
                color=DARK_TEAL, bbox=dict(boxstyle="round,pad=0.2", fc=BG, ec="none", alpha=0.85))


def save(fig, name):
    path = os.path.join(OUT_DIR, name)
    fig.savefig(path, bbox_inches="tight", pad_inches=0.25, facecolor=BG)
    plt.close(fig)
    print("Generated", name)


def fig_4_1_architecture():
    fig, ax = new_fig(11, 6.5)
    ax.text(50, 96, "Campus Connect — 4-Layer System Architecture", ha="center", va="top",
            fontsize=13, fontweight="bold", color=DARK_TEAL)

    box(ax, 8, 76, 84, 14, "1. Presentation Layer (Static HTML5 / CSS3 / Vanilla JS)",
        ["src/main/resources/static/: index.html, css/styles.css, js/{app,api,dashboard,skill-posts,teams,skill-requests,sessions,students,lookups,insights}.js",
         "Acting-as student switcher (localStorage) · Action-capability flags · Offline Campus Atlas UI (no build step)"], fc=SOFT_GREEN)

    box(ax, 8, 54, 84, 15, "2. Web / API Layer (com.campusconnect.web + config)",
        ["REST Controllers: DashboardController, SkillPostController, TeamPostController, SkillRequestController, SkillSessionController, StudentController, LookupController",
         "ActionViews DTOs (canRequest, canConfirm, canApply, canAdmit, ...) · GlobalExceptionHandler (@RestControllerAdvice)"], fc=SKY)

    box(ax, 8, 30, 84, 17, "3. Service & Background Task Layer (com.campusconnect.service + task + exception)",
        ["SkillPostService, TeamPostService, SkillRequestService, SkillSessionService, StudentService, LookupService, DashboardService",
         "Business rules in Java · Explicit JDBC transactions (setAutoCommit(false)/commit/rollback) · Java Streams",
         "TeamExpirationScheduler (ScheduledExecutorService closes expired team_posts) · BusinessRuleException hierarchy"], fc=SOFT_GREEN)

    box(ax, 8, 10, 40, 14, "4. Plain JDBC DAO Layer (dao + db)",
        ["Repository<T,ID>, Searchable<T>, JdbcUtils",
         "StudentDao, SkillPostDao, TeamPostDao,",
         "SkillRequestDao, SkillSessionDao, LookupDao"], fc=SKY)

    box(ax, 54, 10, 38, 14, "5. MySQL 8 Database (InnoDB)",
        ["11 relational tables (3NF, utf8mb4)",
         "Parameterized PreparedStatement only",
         "ON DELETE CASCADE / RESTRICT + CHECK"], fc=WARN_BG, ec=WARN_FG)

    arrow(ax, 50, 76, 50, 69, "HTTP / JSON (fetch)")
    arrow(ax, 50, 54, 50, 47, "Service Calls & DTOs")
    arrow(ax, 30, 30, 30, 24, "DAO Interfaces")
    arrow(ax, 48, 17, 54, 17, "JDBC / SQL")
    save(fig, "Fig_4_1_System_Architecture.png")


def fig_4_2_packages():
    fig, ax = new_fig(11, 6.2)
    ax.text(50, 96, "Java Package Structure — com.campusconnect", ha="center", va="top",
            fontsize=13, fontweight="bold", color=DARK_TEAL)

    pkgs = [
        (5, 68, 28, 20, "com.campusconnect.web", ["7 REST Controllers", "GlobalExceptionHandler"], SKY),
        (36, 68, 28, 20, "com.campusconnect.config", ["DataSourceConfig", "WebConfig"], SKY),
        (67, 68, 28, 20, "com.campusconnect.task", ["TeamExpirationScheduler", "(ScheduledExecutorService)"], SOFT_GREEN),
        (5, 38, 28, 22, "com.campusconnect.service", ["SkillPostService, TeamPostService", "SkillRequestService, SkillSessionService", "StudentService, LookupService", "DashboardService (Streams)"], SOFT_GREEN),
        (36, 38, 28, 22, "com.campusconnect.exception", ["BusinessRuleException", "SelfRequestException", "PendingRequestLimitException", "TeamFullException, ..."], ERR_BG),
        (67, 38, 28, 22, "com.campusconnect.db", ["DbCommands (CLI)", "SchemaRunner", "SeedGenerator"], SKY),
        (5, 8, 43, 22, "com.campusconnect.dao", ["Repository<T,ID>, Searchable<T>, JdbcUtils", "StudentDao, SkillPostDao, TeamPostDao", "SkillRequestDao, SkillSessionDao, LookupDao"], SKY),
        (52, 8, 43, 22, "com.campusconnect.model + enums", ["Post (abstract), SkillPost, TeamPost, Student", "SkillRequest, SkillSession, TeamMember, Page<T>", "ActionViews, DashboardStats, 6 Enums"], SOFT_GREEN),
    ]
    for x, y, w, h, t, l, fc in pkgs:
        box(ax, x, y, w, h, t, l, fc=fc, fs=9)

    arrow(ax, 19, 68, 19, 60)
    arrow(ax, 81, 68, 33, 56)
    arrow(ax, 19, 38, 26, 30)
    arrow(ax, 33, 45, 36, 49)
    arrow(ax, 48, 19, 52, 19)
    arrow(ax, 81, 38, 48, 25)
    save(fig, "Fig_4_2_Package_Diagram.png")


def fig_4_3_uml():
    fig, ax = new_fig(12, 7.2)
    ax.text(50, 97, "UML Class Diagram — Inheritance, Interfaces, Generics & Exceptions", ha="center", va="top",
            fontsize=13, fontweight="bold", color=DARK_TEAL)

    box(ax, 22, 71, 28, 21, "<<abstract>> Post",
        ["- id: Integer, authorId: int", "- title, description, status: PostStatus", "+ isOpen(): boolean", "+ getSummary(): String {abstract}"], fc=SOFT_GREEN, fs=8.5)
    box(ax, 4, 42, 29, 21, "SkillPost extends Post",
        ["- categoryId: int, postType: PostType", "- availability: String", "- skillIds: Set<Integer>", "+ getSummary(): String"], fc=SKY, fs=8.5)
    box(ax, 36, 42, 31, 21, "TeamPost extends Post",
        ["- eventName: String, teamSize: int", "- eventDate, applyBy: LocalDate", "+ getOccupiedSeats(): int (1+admitted)", "+ isFull(): boolean, isExpired()"], fc=SKY, fs=8.5)

    arrow(ax, 18, 63, 30, 71, "extends", style="-|>")
    arrow(ax, 50, 63, 40, 71, "extends", style="-|>")

    box(ax, 70, 71, 26, 20, "<<interface>> Repository<T,ID>",
        ["+ findById(ID): Optional<T>", "+ findAll(): List<T>", "+ save(T): T, update(T): boolean", "+ deleteById(ID): boolean"], fc=WARN_BG, ec=WARN_FG, fs=8.5)
    box(ax, 70, 46, 26, 17, "<<interface>> Searchable<T>",
        ["+ search(q, page, size): Page<T>", "Returns generic Page<T>"], fc=WARN_BG, ec=WARN_FG, fs=8.5)

    box(ax, 4, 10, 44, 22, "Plain JDBC DAOs (com.campusconnect.dao)",
        ["StudentDao, SkillPostDao, TeamPostDao -> Repository & Searchable",
         "SkillRequestDao, SkillSessionDao -> Repository<T, Integer>",
         "LookupDao -> departments, skill_categories, skills"], fc=SKY, fs=8.5)

    box(ax, 53, 10, 43, 22, "Custom Exceptions (extends RuntimeException)",
        ["BusinessRuleException (errorCode, httpStatus)",
         "|- SelfRequestException  |- PendingRequestLimitException",
         "|- TeamFullException     |- ResourceNotFoundException",
         "|- DuplicateResourceException"], fc=ERR_BG, ec=ERR_FG, fs=8.5)

    arrow(ax, 40, 32, 78, 71, "implements", style="-|>")
    arrow(ax, 45, 32, 78, 46, "implements", style="-|>")
    save(fig, "Fig_4_3_UML_Class_Diagram.png")


def draw_entity(ax, x, y, w, h, name):
    rect = patches.Rectangle((x, y), w, h, facecolor=SKY, edgecolor=DARK_TEAL, lw=1.6)
    ax.add_patch(rect)
    ax.text(x + w / 2, y + h / 2, name, ha="center", va="center", fontsize=8.5, fontweight="bold", color=DARK_TEAL)


def draw_diamond(ax, cx, cy, rx, ry, label):
    poly = patches.Polygon([(cx, cy + ry), (cx + rx, cy), (cx, cy - ry), (cx - rx, cy)],
                           facecolor=SOFT_GREEN, edgecolor=TEAL, lw=1.3)
    ax.add_patch(poly)
    ax.text(cx, cy, label, ha="center", va="center", fontsize=7.5, fontweight="bold", color=DARK_TEAL)


def draw_attr(ax, cx, cy, rx, ry, label, pk=False):
    ell = patches.Ellipse((cx, cy), rx * 2, ry * 2, facecolor=BG, edgecolor=BORDER, lw=1.0)
    ax.add_patch(ell)
    ax.text(cx, cy, label, ha="center", va="center", fontsize=6.8,
            fontweight="bold" if pk else "normal",
            color=DARK_TEAL, style="italic" if pk else "normal")


def fig_4_4_chen_er():
    fig, ax = new_fig(12, 7.2)
    ax.text(50, 97, "Entity-Relationship Diagram (Chen Notation)", ha="center", va="top",
            fontsize=13, fontweight="bold", color=DARK_TEAL)

    # Entities (Rectangles)
    draw_entity(ax, 4, 72, 16, 8, "DEPARTMENT")
    draw_entity(ax, 4, 44, 16, 8, "STUDENT")
    draw_entity(ax, 4, 14, 16, 8, "TEAM_POST")
    draw_entity(ax, 42, 72, 18, 8, "SKILL_CATEGORY")
    draw_entity(ax, 42, 44, 16, 8, "SKILL_POST")
    draw_entity(ax, 42, 14, 16, 8, "SKILL")
    draw_entity(ax, 78, 44, 18, 8, "SKILL_REQUEST")
    draw_entity(ax, 78, 14, 18, 8, "SKILL_SESSION")

    # Relationships (Diamonds)
    draw_diamond(ax, 12, 62, 7, 4, "belongs_to")
    draw_diamond(ax, 30, 48, 7, 4, "authors")
    draw_diamond(ax, 50, 62, 8, 4, "categorized")
    draw_diamond(ax, 50, 31, 7, 4, "tagged_with")
    draw_diamond(ax, 12, 31, 7, 4, "hosts")
    draw_diamond(ax, 29, 18, 7, 4, "requires")
    draw_diamond(ax, 68, 48, 6.5, 4, "receives")
    draw_diamond(ax, 87, 31, 7, 4, "schedules")
    draw_diamond(ax, 29, 32, 7, 4, "applies_to")

    # Connectors + cardinalities
    lines = [
        (12, 72, 12, 66, "1"), (12, 58, 12, 52, "N"),
        (20, 48, 23, 48, "1"), (37, 48, 42, 48, "N"),
        (50, 72, 50, 66, "1"), (50, 58, 50, 52, "N"),
        (50, 44, 50, 35, "M"), (50, 27, 50, 22, "N"),
        (12, 44, 12, 35, "1"), (12, 27, 12, 22, "N"),
        (20, 18, 22, 18, "M"), (36, 18, 42, 18, "N"),
        (58, 48, 61.5, 48, "1"), (74.5, 48, 78, 48, "N"),
        (87, 44, 87, 35, "1"), (87, 27, 87, 22, "1"),
        (18, 44, 24, 34, "M"), (24, 30, 18, 22, "N"),
    ]
    for x1, y1, x2, y2, card in lines:
        ax.plot([x1, x2], [y1, y2], color=DARK_TEAL, lw=1.1)
        ax.text((x1 + x2) / 2 + 1.1, (y1 + y2) / 2, card, fontsize=7.5, fontweight="bold", color=TEAL)

    # Key Attributes (Ellipses)
    attrs = [
        (12, 85, "department_id (PK)"), (30, 85, "name"),
        (28, 60, "student_id (PK)"), (28, 54, "email, year"),
        (51, 85, "category_id (PK)"),
        (64, 60, "post_id (PK)"), (64, 38, "post_type, status"),
        (64, 10, "skill_id (PK)"),
        (87, 58, "request_id (PK)"),
        (87, 6, "session_id (PK)"),
        (12, 6, "team_post_id (PK)"),
    ]
    for cx, cy, lbl in attrs:
        draw_attr(ax, cx, cy, 7.5, 2.7, lbl, pk="PK" in lbl)

    save(fig, "Fig_4_4_Chen_ER_Diagram.png")


def fig_4_5_relational_schema():
    fig, ax = new_fig(12, 7.2)
    ax.text(50, 97, "Relational Database Schema (11 Tables · InnoDB · utf8mb4)", ha="center", va="top",
            fontsize=13, fontweight="bold", color=DARK_TEAL)

    tables = [
        (3, 74, 21, 15, "departments", ["PK department_id", "UQ name"]),
        (3, 47, 23, 21, "students", ["PK student_id", "FK department_id (RESTRICT)", "UQ email, year_of_study", "full_name, headline"]),
        (3, 12, 23, 25, "team_posts", ["PK team_post_id", "FK host_id (CASCADE)", "title, event_name", "event_date, apply_by", "team_size (2-10), status"]),
        (31, 74, 21, 15, "skill_categories", ["PK category_id", "UQ name"]),
        (31, 45, 24, 23, "skill_posts", ["PK post_id", "FK author_id (CASCADE)", "FK category_id (RESTRICT)", "post_type, status", "title, description"]),
        (31, 16, 22, 18, "team_members", ["PK/FK team_post_id (CASC)", "PK/FK student_id (CASC)", "status, applied_at"]),
        (59, 74, 20, 15, "skills", ["PK skill_id", "UQ name"]),
        (59, 49, 20, 16, "skill_post_skills", ["PK/FK post_id (CASCADE)", "PK/FK skill_id (RESTRICT)"]),
        (59, 18, 20, 16, "team_post_skills", ["PK/FK team_post_id (CASC)", "PK/FK skill_id (RESTRICT)"]),
        (82, 47, 16, 22, "skill_requests", ["PK request_id", "FK post_id (CASC)", "FK from_student (CASC)", "status, message"]),
        (82, 14, 16, 22, "skill_sessions", ["PK session_id", "UQ/FK request_id", "start_at, end_at", "place, status"]),
    ]
    for x, y, w, h, name, cols in tables:
        box(ax, x, y, w, h, name, cols, fc=SKY, fs=7.8)

    arrow(ax, 13, 74, 13, 68)
    arrow(ax, 26, 57, 31, 57)
    arrow(ax, 41, 74, 41, 68)
    arrow(ax, 55, 57, 59, 57)
    arrow(ax, 69, 74, 69, 65)
    arrow(ax, 55, 52, 82, 56)
    arrow(ax, 90, 47, 90, 36)
    arrow(ax, 14, 47, 14, 37)
    arrow(ax, 26, 24, 31, 24)
    arrow(ax, 26, 20, 59, 24)
    save(fig, "Fig_4_5_Relational_Schema.png")


def fig_4_6_sequence():
    fig, ax = new_fig(11, 6.4)
    ax.text(50, 96, "Sequence Diagram — Send & Confirm Skill Request", ha="center", va="top",
            fontsize=13, fontweight="bold", color=DARK_TEAL)

    actors = [(10, "Browser\n(Acting as)"), (32, "SkillRequest\nController"), (56, "SkillRequest\nService"), (78, "SkillPostDao /\nRequestDao"), (93, "MySQL 8")]
    for x, lbl in actors:
        box(ax, x - 7, 81, 14, 9, lbl, fc=SOFT_GREEN, fs=8)
        ax.plot([x, x], [81, 8], color=BORDER, ls="--", lw=1.1)

    steps = [
        (74, 10, 32, "1. POST /api/skill-requests {postId, fromStudentId, msg}"),
        (66, 32, 56, "2. createRequest(postId, fromStudentId, msg)"),
        (58, 56, 78, "3. findById(postId) + existsByPostAndStudent()"),
        (50, 78, 93, "4. SELECT (PreparedStatement)"),
        (42, 56, 56, "5. Check: open? !self? !dup? pending < 5?"),
        (33, 56, 78, "6. save(SkillRequest)"),
        (25, 32, 10, "7. 200 OK SkillRequestView (canCancel=true)"),
        (15, 10, 32, "8. Author clicks Confirm -> PATCH /{id}/status"),
    ]
    for y, x1, x2, lbl in steps:
        if x1 == x2:
            ax.text(x1 + 1, y, lbl, ha="left", va="center", fontsize=8, color=WARN_FG,
                    bbox=dict(boxstyle="round,pad=0.3", fc=WARN_BG, ec=WARN_FG, lw=0.8))
        else:
            arrow(ax, x1, y, x2, y, lbl)
    save(fig, "Fig_4_6_Sequence_Skill_Request.png")


def fig_4_7_state():
    fig, ax = new_fig(11, 5.8)
    ax.text(50, 95, "State Transition Diagram — SkillRequest & SkillSession", ha="center", va="top",
            fontsize=13, fontweight="bold", color=DARK_TEAL)

    box(ax, 6, 62, 20, 14, "PENDING", ["Created by requester", "(not post author)"], fc=WARN_BG, ec=WARN_FG)
    box(ax, 40, 62, 20, 14, "CONFIRMED", ["Author confirms", "(if post is OPEN)"], fc=SOFT_GREEN, ec=TEAL)
    box(ax, 40, 36, 20, 13, "DECLINED", ["Author declines", "(terminal)"], fc=ERR_BG, ec=ERR_FG)
    box(ax, 6, 36, 20, 13, "CANCELLED", ["Requester cancels", "(terminal)"], fc=ERR_BG, ec=ERR_FG)

    box(ax, 72, 62, 22, 14, "SESSION:\nSCHEDULED", ["endAt > startAt", "1:1 with CONFIRMED"], fc=SKY, ec=TEAL)
    box(ax, 72, 36, 22, 13, "SESSION:\nCOMPLETED", ["Either participant", "marks completed"], fc=SOFT_GREEN, ec=TEAL)
    box(ax, 72, 12, 22, 13, "SESSION:\nCANCELLED", ["Either participant", "cancels"], fc=ERR_BG, ec=ERR_FG)

    arrow(ax, 26, 69, 40, 69, "confirm()")
    arrow(ax, 24, 62, 42, 49, "decline()")
    arrow(ax, 16, 62, 16, 49, "cancel()")
    arrow(ax, 60, 69, 72, 69, "schedule()")
    arrow(ax, 83, 62, 83, 49, "complete()")
    arrow(ax, 94, 66, 94, 19, "cancel()")
    save(fig, "Fig_4_7_State_Skill_Request.png")


if __name__ == "__main__":
    fig_4_1_architecture()
    fig_4_2_packages()
    fig_4_3_uml()
    fig_4_4_chen_er()
    fig_4_5_relational_schema()
    fig_4_6_sequence()
    fig_4_7_state()
