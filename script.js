
/* SACCHI FLYIER — MAIN WEBSITE SCRIPT */
(() => {
  "use strict";

  document.addEventListener("DOMContentLoaded", () => {
    const cartAPI = window.SacchiCart;
    const cartPanel = document.getElementById("cartPanel");
    const cartButton = document.getElementById("cartButton");
    const closeCartButton = document.getElementById("closeCart");
    const cartItemsElement = document.getElementById("cartItems");
    const cartTotalElement = document.getElementById("cartTotal");
    const cartCountElement = document.getElementById("cartCount");
    const checkoutButton = document.getElementById("checkoutButton");
    const searchOverlay = document.getElementById("searchOverlay");
    const searchButton = document.getElementById("searchButton");
    const closeSearchButton = document.getElementById("closeSearch");
    const searchInput = document.getElementById("searchInput");
    const menuButton = document.getElementById("menuToggle");
    const navLinks = document.getElementById("navLinks");

    /* CURRENT YEAR */
    document.querySelectorAll("[data-current-year]").forEach((el) => {
      el.textContent = String(new Date().getFullYear());
    });

    /* CART */
    function openCart() {
      if (!cartPanel) return;
      cartPanel.classList.add("active");
      cartPanel.setAttribute("aria-hidden", "false");
      renderCart();
    }

    function closeCart() {
      if (!cartPanel) return;
      cartPanel.classList.remove("active");
      cartPanel.setAttribute("aria-hidden", "true");
    }

    function renderCart() {
      if (!cartAPI || !cartItemsElement || !cartTotalElement) return;

      const items = cartAPI.getCart();
      const count = cartAPI.getTotalQuantity(items);

      if (cartCountElement) {
        cartCountElement.textContent = String(count);
        cartCountElement.hidden = count === 0;
      }

      cartItemsElement.replaceChildren();

      if (!items.length) {
        const empty = document.createElement("p");
        empty.textContent = "Your cart is empty.";
        cartItemsElement.appendChild(empty);
        cartTotalElement.textContent = cartAPI.formatMoney(0, "USD");
        if (checkoutButton) checkoutButton.disabled = true;
        return;
      }

      const countries = [...new Set(items.map(item => item.country).filter(Boolean))];
      const currencies = [...new Set(items.map(item => item.currency).filter(Boolean))];
      const oneDestination = countries.length === 1;
      const oneCurrency = currencies.length === 1;

      items.forEach((item, index) => {
        const row = document.createElement("div");
        row.className = "cart-item";

        const name = document.createElement("strong");
        name.textContent = item.name || "Product";

        const details = document.createElement("p");
        const currency = item.currency || "USD";
        const amount = Number(item.unitPriceLocal);

        const price = Number.isFinite(amount)
          ? cartAPI.formatMoney(amount, currency)
          : cartAPI.formatMoney(Number(item.unitPriceUSD) || 0, "USD");

        details.textContent = price +
          (item.color ? " · " + item.color : "") +
          (item.model ? " · " + item.model : "");

        const controls = document.createElement("div");
        controls.className = "cart-quantity";

        const minus = document.createElement("button");
        minus.type = "button";
        minus.className = "cart-quantity-button";
        minus.textContent = "−";
        minus.setAttribute("aria-label", "Decrease quantity of " + (item.name || "product"));
        minus.disabled = Number(item.quantity || 1) <= 1;
        minus.addEventListener("click", () => {
          cartAPI.updateQuantity(item.id, Math.max(1, Number(item.quantity || 1) - 1));
        });

        const quantity = document.createElement("span");
        quantity.className = "cart-quantity-value";
        quantity.textContent = String(Number(item.quantity || 1));
        quantity.setAttribute("aria-live", "polite");

        const plus = document.createElement("button");
        plus.type = "button";
        plus.className = "cart-quantity-button";
        plus.textContent = "+";
        plus.setAttribute("aria-label", "Increase quantity of " + (item.name || "product"));
        plus.disabled = Number(item.quantity || 1) >= 99;
        plus.addEventListener("click", () => {
          cartAPI.updateQuantity(item.id, Math.min(99, Number(item.quantity || 1) + 1));
        });

        controls.append(minus, quantity, plus);

        const remove = document.createElement("button");
        remove.type = "button";
        remove.className = "cart-remove";
        remove.textContent = "Remove";
        remove.setAttribute("aria-label", "Remove " + (item.name || "product"));

        remove.addEventListener("click", () => {
          const current = cartAPI.getCart();
          current.splice(index, 1);
          cartAPI.saveCart(current);
          renderCart();
        });

        row.append(name, details, controls, remove);
        cartItemsElement.appendChild(row);
      });

      if (!oneDestination) {
        cartTotalElement.textContent = "Multiple destinations";

        const note = document.createElement("p");
        note.textContent =
          "Use one delivery country per checkout. Remove items for other destinations.";

        cartItemsElement.appendChild(note);
      } else if (!oneCurrency) {
        cartTotalElement.textContent = "Currency mismatch";
      } else {
        const currency = currencies[0] || "USD";

        const total = items.reduce((sum, item) =>
          sum + Number(item.unitPriceLocal ?? item.unitPriceUSD ?? 0) *
          Number(item.quantity || 1), 0);

        cartTotalElement.textContent = cartAPI.formatMoney(total, currency);
      }

      if (checkoutButton) {
        checkoutButton.disabled = !oneDestination || !oneCurrency;
      }
    }

    if (cartButton) cartButton.addEventListener("click", openCart);
    if (closeCartButton) closeCartButton.addEventListener("click", closeCart);

    if (cartPanel) {
      cartPanel.addEventListener("click", (event) => {
        if (event.target === cartPanel) closeCart();
      });
    }

    if (checkoutButton) {
      checkoutButton.addEventListener("click", () => {
        if (!cartAPI || !cartAPI.getCart().length) return;

        const items = cartAPI.getCart();

        if (new Set(items.map(item => item.country).filter(Boolean)).size !== 1) {
          alert("Please use one delivery country per checkout.");
          return;
        }

        window.location.href = "checkout.html";
      });
    }

    if (cartAPI) {
      renderCart();
      window.addEventListener("sacchi:cart-updated", renderCart);
      window.addEventListener("sacchi:country-updated", renderCart);
    }

    /* PRODUCT SEARCH */
    function openSearch() {
      if (!searchOverlay) return;
      searchOverlay.classList.add("active");
      searchOverlay.setAttribute("aria-hidden", "false");
      if (searchInput) searchInput.focus();
    }

    function closeSearch() {
      if (!searchOverlay) return;
      searchOverlay.classList.remove("active");
      searchOverlay.setAttribute("aria-hidden", "true");
      if (searchInput) searchInput.value = "";
      filterProducts("");
    }

    const searchResults = document.getElementById("searchResults");

    function filterProducts(query) {
      if (!searchResults) return;

      const q = String(query || "").trim().toLowerCase();
      searchResults.replaceChildren();

      if (!q) {
        const hint = document.createElement("p");
        hint.className = "search-empty";
        hint.textContent = "Type a product name to search Sacchi Flyier.";
        searchResults.appendChild(hint);
        return;
      }

      const cards = [...document.querySelectorAll(".product-card")];
      const matches = cards.filter(card => card.textContent.toLowerCase().includes(q));

      if (!matches.length) {
        const empty = document.createElement("p");
        empty.className = "search-empty";
        empty.textContent = "No products found. Try another product name.";
        searchResults.appendChild(empty);
        return;
      }

      matches.forEach(card => {
        const productLink = card.querySelector(".product-info")?.closest("a") || card.querySelector('a[href]');
        if (!productLink) return;

        const title = card.querySelector(".product-info h3")?.textContent.trim() || "View product";
        const description = card.querySelector(".product-info p")?.textContent.trim() || "";
        const image = card.querySelector(".product-image img");

        const result = document.createElement("a");
        result.className = "search-result";
        result.href = productLink.getAttribute("href");
        result.setAttribute("aria-label", "Open " + title);

        if (image) {
          const thumbnail = document.createElement("img");
          thumbnail.src = image.getAttribute("src");
          thumbnail.alt = "";
          thumbnail.loading = "lazy";
          result.appendChild(thumbnail);
        }

        const copy = document.createElement("span");
        copy.className = "search-result-copy";
        const name = document.createElement("strong");
        name.textContent = title;
        copy.appendChild(name);

        if (description) {
          const detail = document.createElement("small");
          detail.textContent = description;
          copy.appendChild(detail);
        }

        const arrow = document.createElement("span");
        arrow.className = "search-result-arrow";
        arrow.textContent = "→";
        result.append(copy, arrow);
        searchResults.appendChild(result);
      });
    }

    if (searchButton) searchButton.addEventListener("click", openSearch);
    if (closeSearchButton) closeSearchButton.addEventListener("click", closeSearch);

    if (searchInput) {
      searchInput.addEventListener("input", () => {
        filterProducts(searchInput.value);
      });
    }

    /* MOBILE NAVIGATION */
    if (menuButton && navLinks) {
      menuButton.addEventListener("click", () => {
        const isOpen = navLinks.classList.toggle("active");
        menuButton.setAttribute("aria-expanded", String(isOpen));
        menuButton.setAttribute("aria-label", isOpen ? "Close menu" : "Open menu");
      });

      navLinks.querySelectorAll("a").forEach(link => {
        link.addEventListener("click", () => {
          navLinks.classList.remove("active");
          menuButton.setAttribute("aria-expanded", "false");
          menuButton.setAttribute("aria-label", "Open menu");
        });
      });
    }

    /* MAILERLITE NEWSLETTER */
    const newsletterForm = document.getElementById("newsletterForm");

    if (newsletterForm) {
      const newsletterEmail = document.getElementById("newsletterEmail");

      // Create an accessible message area.
      let newsletterStatus = newsletterForm.querySelector(".newsletter-status");

      if (!newsletterStatus) {
        newsletterStatus = document.createElement("p");
        newsletterStatus.className = "newsletter-status";
        newsletterStatus.setAttribute("role", "status");
        newsletterStatus.setAttribute("aria-live", "polite");
        newsletterForm.appendChild(newsletterStatus);
      }

      // Add the backend honeypot field if it does not already exist.
      let honeypot = newsletterForm.querySelector('[name="company"]');

      if (!honeypot) {
        honeypot = document.createElement("input");
        honeypot.type = "text";
        honeypot.name = "company";
        honeypot.tabIndex = -1;
        honeypot.autocomplete = "off";
        honeypot.setAttribute("aria-hidden", "true");

        Object.assign(honeypot.style, {
          position: "absolute",
          left: "-9999px",
          width: "1px",
          height: "1px"
        });

        newsletterForm.appendChild(honeypot);
      }

      newsletterForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        if (!newsletterEmail) return;

        const email = newsletterEmail.value.trim();

        if (!email) {
          newsletterStatus.textContent = "Please enter your email address.";
          return;
        }

        const submitButton = newsletterForm.querySelector(
          'button[type="submit"], input[type="submit"]'
        );

        const originalButtonText = submitButton
          ? (submitButton.textContent || submitButton.value)
          : "";

        if (submitButton) {
          submitButton.disabled = true;

          if (submitButton.tagName === "INPUT") {
            submitButton.value = "Subscribing...";
          } else {
            submitButton.textContent = "Subscribing...";
          }
        }

        newsletterStatus.textContent = "Please wait. Subscribing...";

        try {
          const response = await fetch(
            "https://sacchi-flyier-newsletter.onrender.com/api/newsletter",
            {
              method: "POST",
              headers: {
                "Content-Type": "application/json"
              },
              body: JSON.stringify({
                email: email,
                company: honeypot.value
              })
            }
          );

          const result = await response.json().catch(() => ({}));

          if (!response.ok || !result.success) {
            throw new Error(
              result.message || "Subscription failed. Please try again."
            );
          }

          newsletterStatus.textContent =
            result.message || "Thank you! You have successfully subscribed.";

          newsletterForm.reset();

        } catch (error) {
          console.error("Newsletter subscription error:", error);

          newsletterStatus.textContent =
            error.message ||
            "Unable to subscribe right now. Please try again later.";

        } finally {
          if (submitButton) {
            submitButton.disabled = false;

            if (submitButton.tagName === "INPUT") {
              submitButton.value = originalButtonText;
            } else {
              submitButton.textContent = originalButtonText;
            }
          }
        }
      });
    }

    /* CONTACT ENQUIRIES — SUPABASE */
    const contactForm = document.getElementById("contactForm");
    if (contactForm) {
      let contactStatus = contactForm.querySelector(".contact-status");
      if (!contactStatus) {
        contactStatus = document.createElement("p");
        contactStatus.className = "contact-status";
        contactStatus.setAttribute("role", "status");
        contactStatus.setAttribute("aria-live", "polite");
        contactForm.appendChild(contactStatus);
      }
      let contactTrap = contactForm.querySelector('[name="website"]');
      if (!contactTrap) {
        contactTrap = document.createElement("input");
        contactTrap.type = "text";
        contactTrap.name = "website";
        contactTrap.tabIndex = -1;
        contactTrap.autocomplete = "off";
        contactTrap.setAttribute("aria-hidden", "true");
        Object.assign(contactTrap.style, {position:"absolute",left:"-9999px",width:"1px",height:"1px"});
        contactForm.appendChild(contactTrap);
      }
      contactForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        if (contactTrap.value) return;
        const f = new FormData(contactForm);
        const payload = {
          name:String(f.get("name")||"").trim(),
          country_code:String(f.get("country_code")||"").trim(),
          phone:String(f.get("phone")||"").trim(),
          email:String(f.get("email")||"").trim(),
          subject:String(f.get("subject")||"").trim(),
          message:String(f.get("message")||"").trim()
        };
        if (!payload.name || !payload.country_code || !payload.phone || !payload.email || !payload.message) {
          contactStatus.textContent = "Please complete all required fields.";
          return;
        }
        const button = contactForm.querySelector('button[type="submit"]');
        const original = button ? button.textContent : "";
        if (button) { button.disabled = true; button.textContent = "Sending..."; }
        contactStatus.textContent = "Sending your message...";
        try {
          const response = await fetch("https://sacchiflyier-admin.amansransran3.workers.dev/api/contact", {
            method:"POST",
            headers:{"Content-Type":"application/json"},
            body:JSON.stringify({...payload,website:contactTrap.value})
          });
          const result = await response.json().catch(() => ({}));
          if (!response.ok || !result.success) {
            throw new Error(result.error || result.message || "Unable to send your message. Please try again.");
          }
          contactForm.reset();
          contactStatus.textContent = result.message || "Thank you. Your message has been sent successfully.";
        } catch (error) {
          console.error("Contact form submission error:", error);
          contactStatus.textContent = error.message || "Unable to send your message right now. Please try again later.";
        } finally {
          if (button) { button.disabled = false; button.textContent = original; }
        }
      });
    }

    /* SERVICE WORKER */
    if ("serviceWorker" in navigator) {
      window.addEventListener("load", () => {
        navigator.serviceWorker.register("/sw.js").catch(error => {
          console.error("Service worker registration failed:", error);
        });
      });
    }
  });
})();
