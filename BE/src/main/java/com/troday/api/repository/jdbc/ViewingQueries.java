package com.troday.api.repository.jdbc;

import com.troday.api.entity.*;
import com.troday.api.repository.*;
import com.troday.api.repository.projection.*;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.time.*;
import java.util.*;

@Repository
public class ViewingQueries {
    private final JdbcTemplate jdbc;
    private final WorkflowRepository support;

    public ViewingQueries(JdbcTemplate jdbc, WorkflowRepository support) {
        this.jdbc = jdbc;
        this.support = support;
    }

    public Long requestViewing(
            Long argument1,
            Long argument2,
            Long argument3,
            LocalDateTime argument4,
            int argument5,
            String argument6,
            String argument7) {
        return support.procedure(
                "sp_request_viewing",
                true,
                argument1,
                argument2,
                argument3,
                argument4,
                argument5,
                argument6,
                argument7);
    }

    public Long reviewViewingProposal(
            Long argument1, Long argument2, String argument3, String argument4) {
        return support.procedure(
                "sp_review_viewing_proposal", true, argument1, argument2, argument3, argument4);
    }

    public Long withdrawViewingProposal(Long argument1, Long argument2) {
        return support.procedure("sp_withdraw_viewing_proposal", false, argument1, argument2);
    }

    public Long scheduleViewing(
            Long argument1,
            Long argument2,
            Long argument3,
            Long argument4,
            LocalDateTime argument5,
            int argument6,
            String argument7) {
        return support.procedure(
                "sp_schedule_viewing",
                true,
                argument1,
                argument2,
                argument3,
                argument4,
                argument5,
                argument6,
                argument7);
    }

    public Long setViewingOutcome(
            Long argument1, Long argument2, String argument3, String argument4) {
        return support.procedure(
                "sp_set_viewing_outcome", false, argument1, argument2, argument3, argument4);
    }

    public Long setViewingOutcome2(Long argument1, Long argument2, String argument3) {
        return support.procedure(
                "sp_set_viewing_outcome", false, argument1, argument2, "CANCEL", argument3);
    }

    public Long setViewingOutcome3(
            Long argument1, Long argument2, String argument3, String argument4) {
        return support.procedure(
                "sp_set_viewing_outcome", false, argument1, argument2, argument3, argument4);
    }
}
