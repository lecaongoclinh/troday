package com.troday.api.repository.projection;

import java.time.LocalDate;

public record ResidentExport(String houseName, String address) {
    public record Occupant(
            String contractNumber,
            String roomNumber,
            String fullName,
            boolean representative,
            LocalDate moveInDate,
            String phone,
            String email,
            LocalDate dateOfBirth,
            String gender,
            LocalDate contractEnd) {}
}
