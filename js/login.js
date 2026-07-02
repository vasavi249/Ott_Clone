/**
 * Login.js - Handles form submissions, input validations, error display overlays, and password show togglers
 */

document.addEventListener("DOMContentLoaded", () => {
    const loginForm = document.getElementById("login-form");
    const emailInput = document.getElementById("email");
    const passwordInput = document.getElementById("password");
    const eyeToggle = document.getElementById("eye-toggle");
    const errorBox = document.getElementById("error-box");
    const errorText = document.getElementById("error-text");

    // 1. Password Eye Toggle
    if (eyeToggle && passwordInput) {
        eyeToggle.addEventListener("click", () => {
            if (passwordInput.type === "password") {
                passwordInput.type = "text";
                eyeToggle.classList.replace("fa-eye", "fa-eye-slash");
            } else {
                passwordInput.type = "password";
                eyeToggle.classList.replace("fa-eye-slash", "fa-eye");
            }
        });
    }

    // 2. Form submission and validation
    if (loginForm) {
        loginForm.addEventListener("submit", (e) => {
            e.preventDefault();
            
            // Reset error states
            hideError();

            const email = emailInput.value.trim();
            const password = passwordInput.value;

            // Form validations
            if (!validateEmail(email)) {
                showError("Please enter a valid email address.");
                return;
            }

            if (password.length < 6) {
                showError("Password must be at least 6 characters long.");
                return;
            }

            if (!window.Database) {
                showError("Database connection failed. Please reload.");
                return;
            }

            // Perform mock login check
            const result = Database.login(email, password);
            if (result.success) {
                // If remember me is checked (simulated)
                const rememberMe = document.getElementById("remember-me");
                if (rememberMe && rememberMe.checked) {
                    localStorage.setItem("ott_remember_email", email);
                } else {
                    localStorage.removeItem("ott_remember_email");
                }
                
                // Redirect user to home dashboard
                window.location.href = "index.html";
            } else {
                showError(result.message || "Incorrect email or password.");
            }
        });
    }

    // Load remembered email
    const remembered = localStorage.getItem("ott_remember_email");
    if (remembered && emailInput) {
        emailInput.value = remembered;
        const rememberMe = document.getElementById("remember-me");
        if (rememberMe) rememberMe.checked = true;
    }

    function showError(message) {
        if (errorBox && errorText) {
            errorText.textContent = message;
            errorBox.style.display = "flex";
            // Shake effect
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
