package com.troday.api.dto.account;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record RegisterRequest(
        @NotBlank @Size(max = 150) String fullName,
        @Email String email,
        @Pattern(regexp = "[+]?[0-9]{9,15}", message = "Số điện thoại cần 9 đến 15 chữ số")
        String phoneNumber,
        @NotBlank @Size(min = 10) String password) {
    @AssertTrue(message = "Cần email hoặc số điện thoại")
    public boolean isContactProvided() {
        return email != null && !email.isBlank() || phoneNumber != null && !phoneNumber.isBlank();
    }
}
