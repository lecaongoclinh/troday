package com.troday.api.repository.projection;

import com.troday.api.entity.*;
import com.troday.api.repository.*;

import java.util.*;

public final class RoommateServiceData {
    private RoommateServiceData() {}

    public record ActiveProfile(long version, String displayName, String gender, Long activeStayId) {}
}
