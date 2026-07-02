/**
 * Signup.js - Form validation, matching password fields, success popup delays, and user registration requests
 */

document.addEventListener("DOMContentLoaded", () => {
    const signupForm = document.getElementById("signup-form");
    const nameInput = document.getElementById("username");
    const emailInput = document.getElementById("email");
    const passwordInput = document.getElementById("password");
    const confirmPasswordInput = document.getElementById("confirm-password");
    const errorBox = document.getElementById("error-box");
    const errorText = document.getElementById("error-text");
    const successModal = document.getElementById("success-modal");

    if (signupForm) {
        signupForm.addEventListener("submit", (e) => {
            e.preventDefault();
            hideError();

            const name = nameInput.value.trim();
            const email = emailInput.value.trim();
            const password = passwordInput.value;
            const confirmPassword = confirmPasswordInput.value;

            // Form validations
            if (name.length < 2) {
                showError("Please enter your full name.");
                return;
            }

            if (!validateEmail(email)) {
                showError("Please enter a valid email address.");
                return;
            }

            if (password.length < 6) {
                showError("Password must be at least 6 characters long.");
                return;
            }

            if (password !== confirmPassword) {
                showError("Passwords do not match. Please verify.");
                return;
            }

            if (!window.Database) {
                showError("Database connection failed. Please reload.");
                return;
            }

            // Perform mock registration
            const result = Database.register(name, email, password);
            if (result.success) {
                // Open success overlay screen
                if (successModal) {
                    successModal.classList.add("active");
                    
                    // Set redirect timer delay (2 seconds)
                    setTimeout(() => {
                        window.location.href = "index.html";
                    }, 2000);
                } else {
                    window.location.href = "index.html";
                }
            } else {
                showError(result.message || "Registration failed. Try again.");
            }
        });
    }

    function showError(message) {
        if (errorBox && errorText) {
            errorText.textContent = message;
            errorBox.style.display = "flex";
            errorBox.style.animation = "none";
            setTimeout(() => {
                errorBox.style.animation = "fadeIn 0.4s ease-out";
            }, 10);
        }
    }

    function hideError() {
        if (errorBox) {
            errorBox.style.display = "none";
        }
    }

    function validateEmail(email) {
        const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return re.test(email);
    }
});
