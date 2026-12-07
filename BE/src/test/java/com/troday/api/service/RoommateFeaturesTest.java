package com.troday.api.service;

import com.fasterxml.jackson.databind.node.IntNode;
import com.troday.api.entity.RoommateProfile;
import org.junit.jupiter.api.Test;
import java.util.Map;
import static org.assertj.core.api.Assertions.assertThat;

class RoommateFeaturesTest {
    private RoommateFeatures.Preference habit(int self, int wanted) {
        return new RoommateFeatures.Preference("CLEANLINESS", "Cleanliness", "NUMBER",
            IntNode.valueOf(self), IntNode.valueOf(wanted), true, 0);
    }

    @Test void similarOwnHabitsRankHigherDespiteOldOppositeRequirements() {
        var a = Map.of(1L, habit(5, 1));
        var same = Map.of(1L, habit(5, 1));
        var different = Map.of(1L, habit(1, 5));
        var profile = new RoommateProfile();
        assertThat(RoommateFeatures.compatible(a, different)).isTrue();
        double sameScore = RoommateFeatures.build(profile, profile, a, same).values()[7];
        double differentScore = RoommateFeatures.build(profile, profile, a, different).values()[7];
        assertThat(sameScore).isEqualTo(1);
        assertThat(sameScore).isGreaterThan(differentScore);
        assertThat(RoommateFeatures.build(profile, profile, a, Map.of()).values()[7]).isZero();
    }
}
