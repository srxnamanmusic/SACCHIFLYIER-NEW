
/* ==========================================
   SACCHI FLYIER
   CUSTOMER AUTHENTICATION SYSTEM
   Supabase Authentication
   ========================================== */

"use strict";

// ==========================================
// SUPABASE CONFIGURATION
// ==========================================

const SUPABASE_URL = "https://bpkrlruhgcrxdphidixc.supabase.co";

// Paste your own Publishable key between the quotes.
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_Jjh-w4MRIqIk8Y6_NcJXjw_q6Z0cngG";

if (
  !window.supabase ||
  !SUPABASE_URL ||
  SUPABASE_PUBLISHABLE_KEY === "sb_publishable_Jjh-w4MRIqIk8Y6_NcJXjw_q6Z0cngG"
) {
  console.error("Sacchi Flyier: Supabase configuration is incomplete.");
}

const authClient =
  window.supabase &&
  SUPABASE_PUBLISHABLE_KEY !== "bpkrlruhgcrxdphidixc"
    ? window.supabase.createClient(
        SUPABASE_URL,
        SUPABASE_PUBLISHABLE_KEY
      )
    : null;


// ==========================================
// SHARED MESSAGE FUNCTION
// ==========================================

function showAuthMessage(message, type = "") {
  const messageBox = document.getElementById("authMessage");

  if (!messageBox) return;

  messageBox.textContent = message;
  messageBox.className = "auth-message";

  if (type) {
    messageBox.classList.add(type);
  }
}


// ==========================================
// SUPABASE CONFIGURATION CHECK
// ==========================================

function checkAuthConfiguration() {
  if (!authClient) {
    showAuthMessage(
      "Authentication setup is incomplete. Please try again later.",
      "error"
    );

    return false;
  }

  return true;
}


// ==========================================
// CUSTOMER SIGNUP
// ==========================================

const signupForm = document.getElementById("signupForm");

if (signupForm) {
  signupForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (!checkAuthConfiguration()) return;

    const fullName =
      document.getElementById("fullName").value.trim();

    const email =
      document.getElementById("email").value.trim();

    const password =
      document.getElementById("password").value;

    const confirmPassword =
      document.getElementById("confirmPassword").value;

    const signupButton =
      document.getElementById("signupButton");

    if (password.length < 8) {
      showAuthMessage(
        "Password must contain at least 8 characters.",
        "error"
      );
      return;
    }

    if (password !== confirmPassword) {
      showAuthMessage(
        "Your passwords do not match.",
        "error"
      );
      return;
    }

    signupButton.disabled = true;
    signupButton.textContent = "Creating Account...";

    showAuthMessage("Please wait...");

    try {
      const { data, error } = await authClient.auth.signUp({
        email: email,
        password: password,

        options: {
          data: {
            full_name: fullName
          },

          emailRedirectTo:
            "https://sacchiflyier.in/account.html"
        }
      });

      if (error) throw error;

      if (data.session) {
        showAuthMessage(
          "Account created successfully! Redirecting...",
          "success"
        );

        window.location.href = "account.html";
      } else {
        showAuthMessage(
          "Registration successful! Please check your email and click the confirmation link before logging in.",
          "success"
        );

        signupForm.reset();
      }

    } catch (error) {
      console.error("Signup error:", error);

      showAuthMessage(
        error.message || "Unable to create your account.",
        "error"
      );

    } finally {
      signupButton.disabled = false;
      signupButton.textContent = "Create Account";
    }
  });
}


// ==========================================
// CUSTOMER LOGIN
// ==========================================

const loginForm = document.getElementById("loginForm");

if (loginForm) {
  loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (!checkAuthConfiguration()) return;

    const email =
      document.getElementById("email").value.trim();

    const password =
      document.getElementById("password").value;

    const loginButton =
      document.getElementById("loginButton");

    loginButton.disabled = true;
    loginButton.textContent = "Logging In...";

    showAuthMessage("Checking your account...");

    try {
      const { data, error } =
        await authClient.auth.signInWithPassword({
          email: email,
          password: password
        });

      if (error) throw error;

      if (!data.session) {
        throw new Error("Login could not be completed. Please try again.");
      }

      showAuthMessage(
        "Login successful! Welcome to Sacchi Flyier.",
        "success"
      );

      window.location.href = "account.html";

    } catch (error) {
      console.error("Login error:", error);

      showAuthMessage(
        error.message || "Login failed. Please check your details.",
        "error"
      );

    } finally {
      loginButton.disabled = false;
      loginButton.textContent = "Log In";
    }
  });
}


// ==========================================
// END OF CUSTOMER AUTHENTICATION
// ==========================================

// This file handles customer authentication only.
// It does not modify admin authentication,
// product pages, checkout, reviews or newsletter.
