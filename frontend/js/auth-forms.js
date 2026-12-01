document.addEventListener("DOMContentLoaded", () => {
  // Registration form
  const registerForm = document.querySelector(".registration-form");

  if (registerForm) {
    registerForm.addEventListener("submit", async (event) => {
      event.preventDefault();

      const data = Object.fromEntries(
        new FormData(registerForm).entries()
      );

      const button = registerForm.querySelector('[type="submit"]');

      if (button) button.disabled = true;

      try {
        await PathPilotAPI.register(data);

        alert("Account created successfully!");
        window.location.href = "index.html";
      } catch (error) {
        alert(error.message || "Registration failed. Please try again.");
      } finally {
        if (button) button.disabled = false;
      }
    });
  }

  // Login form
  const loginForm = document.querySelector(".auth-form");

  if (loginForm) {
    loginForm.addEventListener("submit", async (event) => {
      event.preventDefault();

      const email = loginForm.querySelector("#email")?.value.trim();
      const password = loginForm.querySelector("#password")?.value;
      const button = loginForm.querySelector(".login-button");

      if (!email || !password) {
        alert("Enter your email and password.");
        return;
      }

      if (button) button.disabled = true;

      try {
        await PathPilotAPI.login(email, password);

        window.location.href = "index.html";
      } catch (error) {
        alert(error.message || "Login failed. Please try again.");
      } finally {
        if (button) button.disabled = false;
      }
    });
  }
});