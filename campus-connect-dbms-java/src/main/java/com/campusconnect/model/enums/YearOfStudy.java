package com.campusconnect.model.enums;

import java.util.Arrays;

/**
 * Enum representing a student's academic year of study.
 * Demonstrates Java Enums with custom fields and lookup methods.
 */
public enum YearOfStudy {
    FIRST("1st"),
    SECOND("2nd"),
    THIRD("3rd"),
    FOURTH("4th"),
    POSTGRADUATE("Postgraduate");

    private final String dbValue;

    YearOfStudy(String dbValue) {
        this.dbValue = dbValue;
    }

    public String getDbValue() {
        return dbValue;
    }

    public static YearOfStudy fromDbValue(String value) {
        return Arrays.stream(values())
                .filter(y -> y.dbValue.equalsIgnoreCase(value) || y.name().equalsIgnoreCase(value))
                .findFirst()
                .orElseThrow(() -> new IllegalArgumentException("Invalid year_of_study: " + value));
    }
}
