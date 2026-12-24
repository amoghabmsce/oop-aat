package com.campusconnect.exception;

/**
 * Thrown when admitting a student would exceed the team's maximum team_size.
 */
public class TeamFullException extends BusinessRuleException {

    public TeamFullException(int teamPostId, int teamSize) {
        super("TEAM_FULL",
                "Team post #" + teamPostId + " has already reached its maximum size of " + teamSize + ".", 409);
    }
}
