# Campus Connect — Java 17 & Plain JDBC OOP Project

A peer skill-sharing and event team-building platform built in **Java 17** and **Spring Boot 3** using **plain JDBC** (`DataSource`, `Connection`, `PreparedStatement`, `ResultSet` — no ORM/JPA) on **MySQL 8**, with an offline static HTML/CSS/vanilla JS frontend.

## Repository Contents

- [`campus-connect-dbms-java/`](./campus-connect-dbms-java) — Java 17 / Spring Boot 3 application, plain JDBC DAOs, service-layer business rules, JUnit 5 + Mockito tests, and static frontend.
- [`campus-connect-java-docs/`](./campus-connect-java-docs) — Project Report (`Campus_Connect_Java_Report.docx`), Presentation (`Campus_Connect_Java_Presentation.pptx`), architecture/UML/ER diagrams, and screenshots.
- [`campus-connect-dbms-java/docs/CONCEPTS.md`](./campus-connect-dbms-java/docs/CONCEPTS.md) — Mapping of Java & OOP concepts (abstract classes, inheritance, interfaces, polymorphism, generics, Streams, custom exceptions, `ScheduledExecutorService`, Java Time API) to exact files and classes.

---

## Step-by-Step Setup Guide

### Step 1: Install Prerequisites
1. **JDK 17** (`java -version`)
2. **Apache Maven 3.8+** (`mvn -version`, or IntelliJ IDEA's bundled `mvn.cmd`)
3. **MySQL 8.0.16+** (Community Server + MySQL Workbench or `mysql` CLI, with the MySQL service running)

### Step 2: Set Up MySQL 8
Open **MySQL Workbench** or a terminal (`mysql -u root -p`) and create the database:
```sql
CREATE DATABASE IF NOT EXISTS campus_connect
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
```
*(The default JDBC URL also includes `createDatabaseIfNotExist=true` as a fallback.)*

### Step 3: Clone & Configure Credentials
```powershell
git clone https://github.com/amoghabmsce/oop-aat.git
cd oop-aat/campus-connect-dbms-java
```

Configure your MySQL username and password using **either** method:
- **Option A (Recommended — `application-local.properties`, gitignored):**
  Copy `src/main/resources/application-example.properties` to `src/main/resources/application-local.properties` and set your credentials:
  ```properties
  spring.datasource.url=jdbc:mysql://localhost:3306/campus_connect?createDatabaseIfNotExist=true&useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC
  spring.datasource.username=root
  spring.datasource.password=YOUR_MYSQL_PASSWORD
  app.demo.show-sql=true
  ```
- **Option B (Environment Variables in PowerShell):**
  ```powershell
  $env:DB_URL="jdbc:mysql://localhost:3306/campus_connect?createDatabaseIfNotExist=true&useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC"
  $env:DB_USER="root"
  $env:DB_PASSWORD="YOUR_MYSQL_PASSWORD"
  $env:DEMO_SHOW_SQL="true"
  ```

### Step 4: Initialize Tables & Seed Fictional Data
From `campus-connect-dbms-java`:
```powershell
# 1. Create all 11 tables in MySQL
mvn spring-boot:run "-Dspring-boot.run.arguments=db:init"

# 2. Load 6 departments, 8 categories, 13 skills, and 8 sample students (@example.invalid)
mvn spring-boot:run "-Dspring-boot.run.arguments=db:seed"

# 3. (Optional) Generate ~60 students, 80 skill posts, 150 requests, and 25 team posts
mvn spring-boot:run "-Dspring-boot.run.arguments=db:seed:generate"
```
*(If `mvn` is not on your Windows PATH, set `$mvn = "C:\Program Files\JetBrains\IntelliJ IDEA 2026.2.3\plugins\maven-plugin\lib\maven3\bin\mvn.cmd"` and use `& $mvn`.)*

### Step 5: Start the Web Application
```powershell
mvn spring-boot:run
```
Open **http://localhost:8080** in your browser. Use the **Acting as** dropdown in the top bar to switch the active student.

---

## Pages
1. **Dashboard** — Acting-as overview, entity counts, and quick links.
2. **Skill Share** — Explore / My Posts, Teach/Learn filter, chip-based skill tags (max 5), Request modal, Edit/Close/Reopen/Delete.
3. **Find Teammate** — Event teams (`1 + admitted members` vs `team_size` with `FULL` state), Apply/Withdraw, inline Roster with Admit/Decline.
4. **Requests** — Incoming & Outgoing tabs, Confirm/Decline/Cancel, and Schedule Session dialog for confirmed requests.
5. **Sessions** — Scheduled, Completed, and Cancelled peer sessions.
6. **People** — Searchable, paginated student directory (`@example.invalid`) with Add/Edit/Delete.
7. **Lookups** — Departments, Skill Categories, and Skills lists.
8. **Insights** — 3 Java Stream-computed statistics (Top Requested Skills, Requests per Category, Average Team Fill Rate).

## Running Tests
```powershell
cd campus-connect-dbms-java
mvn test
```
Runs 19 JUnit 5 + Mockito unit tests covering service-layer business rules and Java Stream statistics.
