"use strict";

/* SACCHI FLYIER — ADMIN DASHBOARD
   Uses the existing Reviews API and ADMIN_API_KEY.
   The key is kept in sessionStorage only and is never embedded in source.
*/
(function () {
  const API_BASE = "https://sacchi-flyier-reviews-tr3t.onrender.com";
  const KEY_NAME = "sfAdminApiKey";

  const $ = (id) => document.getElementById(id);
  const state = { key: "", status: "pending", reviews: [] };

  const loginPanel = $("loginPanel");
  const reviewManager = $("reviewManager");
  const loginForm = $("loginForm");
  const loginButton = $("loginButton");
  const loginMessage = $("loginMessage");
  const reviewMessage = $("reviewMessage");
  const reviewsList = $("reviewsList");
  const connectionStatus = $("connectionStatus");
  const apiSetting = $("apiSetting");
  const logoutButton = $("logoutButton");
  const refreshButton = $("refreshReviews");
  const toast = $("toast");

  function showToast(message) {
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add("show");
    window.setTimeout(() => toast.classList.remove("show"), 2800);
  }

  function setConnection(connected) {
    if (connectionStatus) {
      connectionStatus.textContent = connected
        ? "Reviews: Connected"
        : "Reviews: Not connected";
      connectionStatus.classList.toggle("connected", connected);
    }
    if (apiSetting) apiSetting.textContent = connected ? "Connected" : "Disconnected";
    if (loginPanel) loginPanel.hidden = connected;
    if (reviewManager) reviewManager.hidden = !connected;
    if (logoutButton) logoutButton.hidden = !connected;
  }

  function setMessage(element, message, isError) {
    if (!element) return;
    element.textContent = message || "";
    element.classList.toggle("error", Boolean(isError));
    element.classList.toggle("success", Boolean(message) && !isError);
  }

  async function apiRequest(path, options) {
    const response = await fetch(API_BASE + path, {
      ...options,
      headers: {
        Accept: "application/json",
        ...(options && options.headers ? options.headers : {}),
        Authorization: "Bearer " + state.key
      }
    });

    let result;
    try {
      result = await response.json();
    } catch (_) {
      throw new Error("The Reviews API returned an invalid response.");
    }

    if (!response.ok || result.success !== true) {
      throw new Error(result.message || "The request could not be completed.");
    }
    return result;
  }

  function formatDate(value) {
    if (!value) return "Date unavailable";
    const date = new Date(value);
    return Number.isNaN(date.getTime())
      ? "Date unavailable"
      : date.toLocaleString();
  }

  function makeElement(tag, className, value) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (value !== undefined) element.textContent = value;
    return element;
  }

  function renderReviews(reviews) {
    if (!reviewsList) return;
    reviewsList.replaceChildren();

    if (!reviews.length) {
      reviewsList.appendChild(
        makeElement("p", "empty-state", "No reviews in this category.")
      );
      return;
    }

    reviews.forEach((review) => {
      const card = makeElement("article", "admin-review-card");
      const header = makeElement("div", "admin-review-header");
      const customerBlock = makeElement("div", "admin-review-customer");
      customerBlock.append(
        makeElement("strong", "", review.customer_name || "Customer"),
        makeElement("small", "", review.customer_email || "No email provided")
      );

      const rating = Math.min(5, Math.max(0, Number(review.rating) || 0));
      const stars = makeElement("span", "admin-review-stars", "★".repeat(rating) + "☆".repeat(5 - rating));
      header.append(customerBlock, stars);

      const details = makeElement(
        "p",
        "admin-review-meta",
        (review.product_id || "Unknown product") + " · " + formatDate(review.created_at)
      );
      const body = makeElement("p", "admin-review-text", review.review_text || "");

      card.append(header, details, body);

      const footer = makeElement("div", "admin-review-footer");
      footer.appendChild(makeElement("span", "review-status", review.status || state.status));

      if (review.status === "pending") {
        const actions = makeElement("div", "admin-review-actions");
        const approve = makeElement("button", "primary-btn", "Approve");
        approve.type = "button";
        approve.addEventListener("click", () => moderateReview(review.id, "approved", approve));

        const reject = makeElement("button", "outline-btn", "Reject");
        reject.type = "button";
        reject.addEventListener("click", () => moderateReview(review.id, "rejected", reject));

        actions.append(approve, reject);
        footer.appendChild(actions);
      }

      card.append(header, details, body, footer);
      reviewsList.appendChild(card);
    });
  }

  function updateStats(groups) {
    const all = [...groups.pending, ...groups.approved, ...groups.rejected];
    const approved = groups.approved;
    const average = approved.length
      ? (approved.reduce((sum, item) => sum + Number(item.rating || 0), 0) / approved.length).toFixed(1)
      : "—";

    if ($("statTotalReviews")) $("statTotalReviews").textContent = String(all.length);
    if ($("statAverageRating")) $("statAverageRating").textContent = average;
    if ($("statPendingReviews")) $("statPendingReviews").textContent = String(groups.pending.length);
    if ($("statApprovedReviews")) $("statApprovedReviews").textContent = String(groups.approved.length);
    if ($("pendingReviewsCount")) $("pendingReviewsCount").textContent = String(groups.pending.length);
  }

  async function loadAllStats() {
    const statuses = ["pending", "approved", "rejected"];
    const results = await Promise.all(
      statuses.map((status) =>
        apiRequest("/api/admin/reviews?status=" + status, { method: "GET" })
      )
    );
    const groups = {};
    statuses.forEach((status, index) => {
      groups[status] = Array.isArray(results[index].reviews) ? results[index].reviews : [];
    });
    updateStats(groups);
    return groups;
  }

  async function loadReviews(status) {
    state.status = status;
    setMessage(reviewMessage, "Loading " + status + " reviews…", false);
    if (refreshButton) refreshButton.disabled = true;

    try {
      const [result, groups] = await Promise.all([
        apiRequest("/api/admin/reviews?status=" + encodeURIComponent(status), { method: "GET" }),
        loadAllStats()
      ]);
      state.reviews = Array.isArray(result.reviews) ? result.reviews : [];
      renderReviews(state.reviews);
      updateStats(groups);
      setMessage(reviewMessage, "Loaded " + state.reviews.length + " " + status + " review(s).", false);
    } catch (error) {
      setMessage(reviewMessage, error.message, true);
      if (error.message.toLowerCase().includes("unauthorized")) {
        clearSession();
      }
    } finally {
      if (refreshButton) refreshButton.disabled = false;
    }
  }

  async function moderateReview(id, status, button) {
    if (!id || !["approved", "rejected"].includes(status)) return;
    if (button) button.disabled = true;

    try {
      const result = await apiRequest("/api/admin/reviews/" + encodeURIComponent(id), {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status })
      });
      showToast(result.message || ("Review " + status + "."));
      await loadReviews(state.status);
    } catch (error) {
      showToast(error.message);
      if (button) button.disabled = false;
    }
  }

  function clearSession() {
    state.key = "";
    sessionStorage.removeItem(KEY_NAME);
    setConnection(false);
    if (loginMessage) setMessage(loginMessage, "Enter your administrator API key to connect.", false);
  }

  async function connect(key) {
    state.key = key.trim();
    if (!state.key) throw new Error("Please enter your Admin API key.");

    // Verify the key against the protected endpoint before saving it.
    await apiRequest("/api/admin/reviews?status=pending", { method: "GET" });
    sessionStorage.setItem(KEY_NAME, state.key);
    setConnection(true);
    await loadReviews("pending");
  }

  if (loginForm) {
    loginForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      const input = $("adminKey");
      const key = input ? input.value : "";
      if (loginButton) {
        loginButton.disabled = true;
        loginButton.textContent = "Connecting…";
      }
      setMessage(loginMessage, "Checking administrator access…", false);

      try {
        await connect(key);
        if (input) input.value = "";
        setMessage(loginMessage, "", false);
        showToast("Administrator connected.");
      } catch (error) {
        state.key = "";
        setConnection(false);
        setMessage(loginMessage, error.message, true);
      } finally {
        if (loginButton) {
          loginButton.disabled = false;
          loginButton.textContent = "Connect securely";
        }
      }
    });
  }

  if ($("reviewFilters")) {
    $("reviewFilters").addEventListener("click", (event) => {
      const button = event.target.closest("[data-status]");
      if (!button) return;
      $("reviewFilters").querySelectorAll("[data-status]").forEach((item) => {
        item.classList.toggle("active", item === button);
      });
      loadReviews(button.dataset.status);
    });
  }

  if (refreshButton) {
    refreshButton.addEventListener("click", () => loadReviews(state.status));
  }

  if (logoutButton) {
    logoutButton.addEventListener("click", () => {
      clearSession();
      if (reviewsList) reviewsList.replaceChildren(
        makeElement("p", "empty-state", "Connect to load reviews.")
      );
      showToast("Logged out.");
    });
  }

  const exportButton = $("exportReviews");
  if (exportButton) {
    exportButton.addEventListener("click", () => {
      if (!state.reviews.length) {
        showToast("There are no reviews to export.");
        return;
      }
      const columns = ["id", "product_id", "customer_name", "customer_email", "rating", "review_text", "status", "created_at"];
      const escapeCsv = (value) => '"' + String(value ?? "").replace(/"/g, '""') + '"';
      const csv = [
        columns.join(","),
        ...state.reviews.map((review) => columns.map((column) => escapeCsv(review[column])).join(","))
      ].join("\r\n");
      const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "sacchi-flyier-" + state.status + "-reviews.csv";
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    });
  }

  const menuButton = $("menuButton");
  const sidebar = $("sidebar");
  if (menuButton && sidebar) {
    menuButton.addEventListener("click", () => sidebar.classList.toggle("open"));
  }
  if (sidebar) {
    sidebar.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => sidebar.classList.remove("open"));
    });
  }

  // Restore only for the current browser tab session, then revalidate.
  const savedKey = sessionStorage.getItem(KEY_NAME);
  if (savedKey) {
    connect(savedKey).catch((error) => {
      clearSession();
      setMessage(loginMessage, error.message, true);
    });
  } else {
    setConnection(false);
  }
})();