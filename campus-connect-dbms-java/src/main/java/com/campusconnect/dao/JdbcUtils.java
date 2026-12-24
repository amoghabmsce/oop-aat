package com.campusconnect.dao;

import com.campusconnect.exception.BusinessRuleException;
import com.campusconnect.exception.DuplicateResourceException;

import java.sql.SQLException;

/**
 * Plain JDBC utility helpers: LIKE escaping, SQL error translation,
 * and optional thread-local last-SQL tracking for DEMO_SHOW_SQL.
 */
public final class JdbcUtils {

    private static final ThreadLocal<String> LAST_SQL = new ThreadLocal<>();

    private JdbcUtils() {
    }

    public static void recordSql(String sql) {
        LAST_SQL.set(sql);
    }

    public static String consumeLastSql() {
        String sql = LAST_SQL.get();
        LAST_SQL.remove();
        return sql;
    }

    /**
     * Escapes %, _ and \ for safe parameterized LIKE queries.
     */
    public static String escapeLike(String raw) {
        if (raw == null) {
            return "";
        }
        return raw.trim()
                .replace("\\", "\\\\")
                .replace("%", "\\%")
                .replace("_", "\\_");
    }

    /**
     * Translates MySQL SQLException vendor codes and SQLSTATE into friendly domain exceptions.
     */
    public static RuntimeException translateSqlException(SQLException ex, String context) {
        int code = ex.getErrorCode();
        String state = ex.getSQLState();

        if (code == 1062) {
            return new DuplicateResourceException("Duplicate entry while " + context + ".");
        }
        if (code == 1451) {
            return new BusinessRuleException("FOREIGN_KEY_IN_USE",
                    "Cannot delete or modify because this record is referenced by other data.", 409);
        }
        if (code == 1452) {
            return new BusinessRuleException("FOREIGN_KEY_NOT_FOUND",
                    "Referenced parent record does not exist.", 400);
        }
        if (code == 3819) {
            return new BusinessRuleException("CHECK_CONSTRAINT_FAILED",
                    "Input violated a database check constraint while " + context + ".", 400);
        }
        if ("45000".equals(state)) {
            return new BusinessRuleException("DATABASE_RULE_VIOLATION", ex.getMessage(), 400);
        }
        return new IllegalStateException("Database error while " + context + ": " + ex.getMessage(), ex);
    }
}
