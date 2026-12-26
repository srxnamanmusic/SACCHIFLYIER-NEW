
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

    /* PRODUCT SEARCH — HOMEPAGE + ALL CATEGORY PAGES */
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
    const categoryPages = ["fashion.html", "streetwear.html", "accessories.html"];
    let allSearchProductsPromise;

    function getProductCardsFromDocument(doc, pageUrl) {
      return [...doc.querySelectorAll(".product-card")].map(card => {
        const link = card.querySelector(".product-info a[href], a[href]");
        const title = card.querySelector(".product-info h3, h3");
        if (!link || !title) return null;
        const image = card.querySelector(".product-image img");
        const description = card.querySelector(".product-info p");
        return {
          title: title.textContent.trim(),
          description: description ? description.textContent.trim() : "",
          href: new URL(link.getAttribute("href"), pageUrl).href,
          image: image ? new URL(image.getAttribute("src"), pageUrl).href : ""
        };
      }).filter(Boolean);
    }

    function getAllSearchProducts() {
      if (allSearchProductsPromise) return allSearchProductsPromise;

      allSearchProductsPromise = (async () => {
        const products = getProductCardsFromDocument(document, window.location.href);
        const pages = await Promise.all(categoryPages.map(async page => {
          try {
            const pageUrl = new URL(page, window.location.href);
            const response = await fetch(pageUrl.href, { cache: "no-cache" });
            if (!response.ok) return [];
            const html = await response.text();
            const doc = new DOMParser().parseFromString(html, "text/html");
            return getProductCardsFromDocument(doc, pageUrl.href);
          } catch (error) {
            console.warn("Could not load search category:", page, error);
            return [];
          }
        }));

        const unique = new Map();
        [...products, ...pages.flat()].forEach(product => {
          if (product.href) unique.set(product.href, product);
        });
        return [...unique.values()];
      })();

      return allSearchProductsPromise;
    }

    async function filterProducts(query) {
      if (!searchResults) return;

      const q = String(query || "").trim().toLowerCase();
      searchResults.replaceChildren();

      if (!q) {
        const hint = document.createElement("p");
        hint.className = "search-empty";
        hint.textContent = "Search across all Sacchi Flyier collections.";
        searchResults.appendChild(hint);
        return;
      }

      const loading = document.createElement("p");
      loading.className = "search-empty";
      loading.textContent = "Searching products...";
      searchResults.appendChild(loading);

      const products = await getAllSearchProducts();
      if (!searchInput || searchInput.value.trim().toLowerCase() !== q) return;
      searchResults.replaceChildren();

      const matches = products.filter(product =>
        (product.title + " " + product.description).toLowerCase().includes(q)
      );

      if (!matches.length) {
        const empty = document.createElement("p");
        empty.className = "search-empty";
        empty.textContent = "No products found. Try another product name.";
        searchResults.appendChild(empty);
        return;
      }

      matches.forEach(product => {
        const result = document.createElement("a");
        result.className = "search-result";
        result.href = product.href;
        result.setAttribute("aria-label", "Open " + product.title);

        if (product.image) {
          const thumbnail = document.createElement("img");
          thumbnail.src = product.image;
          thumbnail.alt = "";
          thumbnail.loading = "lazy";
          result.appendChild(thumbnail);
        }

        const copy = document.createElement("span");
        copy.className = "search-result-copy";
        const name = document.createElement("strong");
        name.textContent = product.title;
        copy.appendChild(name);

        if (product.description) {
          const detail = document.createElement("small");
          detail.textContent = product.description;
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


    /* Populate the contact country-code selector with the full country/territory list. */
    (function populateAllCallingCodes(){
      const selector = document.getElementById("sf-contact-country-code");
      if (!selector || selector.dataset.loaded === "true") return;
      const selectedCode = selector.value || "+91";
      fetch("https://restcountries.com/v3.1/all?fields=name,cca2,idd")
        .then(response => {
          if (!response.ok) throw new Error("Country list unavailable");
          return response.json();
        })
        .then(countries => {
          const entries = [];
          countries.forEach(country => {
            const root = country.idd && country.idd.root ? country.idd.root : "";
            const suffixes = country.idd && Array.isArray(country.idd.suffixes) ? country.idd.suffixes : [];
            if (!root) return;
            const codes = suffixes.length ? suffixes.map(suffix => root + suffix) : [root];
            codes.forEach(code => {
              if (!/^\+[0-9]{1,4}$/.test(code)) return;
              const name = country.name && country.name.common ? country.name.common : country.cca2;
              entries.push({name, code, iso: country.cca2 || ""});
            });
          });
          const unique = new Map();
          entries.sort((a,b) => a.name.localeCompare(b.name));
          entries.forEach(entry => {
            const key = entry.iso + "|" + entry.code;
            if (!unique.has(key)) unique.set(key, entry);
          });
          const fragment = document.createDocumentFragment();
          const india = document.createElement("option");
          india.value = "+91";
          india.textContent = "India (+91)";
          fragment.appendChild(india);
          Array.from(unique.values()).filter(entry => !(entry.name === "India" && entry.code === "+91")).forEach(entry => {
            const option = document.createElement("option");
            option.value = entry.code;
            option.textContent = entry.name + " (" + entry.code + ")";
            fragment.appendChild(option);
          });
          selector.replaceChildren(fragment);
          selector.value = selectedCode;
          if (selector.value !== selectedCode) selector.value = "+91";
          selector.dataset.loaded = "true";
        })
        .catch(error => {
          console.warn("Primary country calling-code source failed; trying backup:", error);
          return fetch("https://countriesnow.space/api/v0.1/countries/codes")
            .then(response => {
              if (!response.ok) throw new Error("Backup country list unavailable");
              return response.json();
            })
            .then(result => {
              const rows = Array.isArray(result.data) ? result.data : [];
              const fragment = document.createDocumentFragment();
              const india = document.createElement("option");
              india.value = "+91";
              india.textContent = "India (+91)";
              fragment.appendChild(india);
              const seen = new Set(["India|+91"]);
              rows
                .map(row => ({
                  name: row.name || row.country || "",
                  code: row.dial_code || row.dialCode || ""
                }))
                .filter(row => row.name && /^\\+[0-9]{1,4}$/.test(row.code))
                .sort((a, b) => a.name.localeCompare(b.name))
                .forEach(row => {
                  const key = row.name + "|" + row.code;
                  if (seen.has(key)) return;
                  seen.add(key);
                  const option = document.createElement("option");
                  option.value = row.code;
                  option.textContent = row.name + " (" + row.code + ")";
                  fragment.appendChild(option);
                });
              selector.replaceChildren(fragment);
              selector.value = selectedCode;
              if (selector.value !== selectedCode) selector.value = "+91";
              selector.dataset.loaded = "true";
            })
            .catch(backupError => {
              console.warn("Both country calling-code sources failed:", backupError);
            });
        });
    })();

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
