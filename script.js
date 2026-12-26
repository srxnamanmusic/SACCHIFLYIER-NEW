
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


    /* Offline country calling-code list: no external API or CORS dependency. */
    (function populateAllCallingCodes(){
      const selector = document.getElementById("sf-contact-country-code");
      if (!selector) return;
      const selectedCode = selector.value || "+91";
      const countries = [
        ["Afghanistan","+93"],["Albania","+355"],["Algeria","+213"],["American Samoa","+1"],["Andorra","+376"],["Angola","+244"],["Anguilla","+1"],["Antigua and Barbuda","+1"],["Argentina","+54"],["Armenia","+374"],["Aruba","+297"],["Australia","+61"],["Austria","+43"],["Azerbaijan","+994"],
        ["Bahamas","+1"],["Bahrain","+973"],["Bangladesh","+880"],["Barbados","+1"],["Belarus","+375"],["Belgium","+32"],["Belize","+501"],["Benin","+229"],["Bermuda","+1"],["Bhutan","+975"],["Bolivia","+591"],["Bosnia and Herzegovina","+387"],["Botswana","+267"],["Brazil","+55"],["British Virgin Islands","+1"],["Brunei","+673"],["Bulgaria","+359"],["Burkina Faso","+226"],["Burundi","+257"],
        ["Cambodia","+855"],["Cameroon","+237"],["Canada","+1"],["Cape Verde","+238"],["Cayman Islands","+1"],["Central African Republic","+236"],["Chad","+235"],["Chile","+56"],["China","+86"],["Colombia","+57"],["Comoros","+269"],["Congo","+242"],["Cook Islands","+682"],["Costa Rica","+506"],["Croatia","+385"],["Cuba","+53"],["Curacao","+599"],["Cyprus","+357"],["Czechia","+420"],
        ["Denmark","+45"],["Djibouti","+253"],["Dominica","+1"],["Dominican Republic","+1"],["DR Congo","+243"],
        ["Ecuador","+593"],["Egypt","+20"],["El Salvador","+503"],["Equatorial Guinea","+240"],["Eritrea","+291"],["Estonia","+372"],["Eswatini","+268"],["Ethiopia","+251"],
        ["Falkland Islands","+500"],["Faroe Islands","+298"],["Fiji","+679"],["Finland","+358"],["France","+33"],["French Guiana","+594"],["French Polynesia","+689"],
        ["Gabon","+241"],["Gambia","+220"],["Georgia","+995"],["Germany","+49"],["Ghana","+233"],["Gibraltar","+350"],["Greece","+30"],["Greenland","+299"],["Grenada","+1"],["Guadeloupe","+590"],["Guam","+1"],["Guatemala","+502"],["Guinea","+224"],["Guinea-Bissau","+245"],["Guyana","+592"],
        ["Haiti","+509"],["Honduras","+504"],["Hong Kong","+852"],["Hungary","+36"],
        ["Iceland","+354"],["India","+91"],["Indonesia","+62"],["Iran","+98"],["Iraq","+964"],["Ireland","+353"],["Israel","+972"],["Italy","+39"],
        ["Jamaica","+1"],["Japan","+81"],["Jordan","+962"],
        ["Kazakhstan","+7"],["Kenya","+254"],["Kiribati","+686"],["Kosovo","+383"],["Kuwait","+965"],["Kyrgyzstan","+996"],
        ["Laos","+856"],["Latvia","+371"],["Lebanon","+961"],["Lesotho","+266"],["Liberia","+231"],["Libya","+218"],["Liechtenstein","+423"],["Lithuania","+370"],["Luxembourg","+352"],
        ["Macau","+853"],["Madagascar","+261"],["Malawi","+265"],["Malaysia","+60"],["Maldives","+960"],["Mali","+223"],["Malta","+356"],["Marshall Islands","+692"],["Martinique","+596"],["Mauritania","+222"],["Mauritius","+230"],["Mayotte","+262"],["Mexico","+52"],["Micronesia","+691"],["Moldova","+373"],["Monaco","+377"],["Mongolia","+976"],["Montenegro","+382"],["Montserrat","+1"],["Morocco","+212"],["Mozambique","+258"],["Myanmar","+95"],
        ["Namibia","+264"],["Nauru","+674"],["Nepal","+977"],["Netherlands","+31"],["New Caledonia","+687"],["New Zealand","+64"],["Nicaragua","+505"],["Niger","+227"],["Nigeria","+234"],["Niue","+683"],["North Korea","+850"],["North Macedonia","+389"],["Northern Mariana Islands","+1"],["Norway","+47"],
        ["Oman","+968"],
        ["Pakistan","+92"],["Palau","+680"],["Palestine","+970"],["Panama","+507"],["Papua New Guinea","+675"],["Paraguay","+595"],["Peru","+51"],["Philippines","+63"],["Poland","+48"],["Portugal","+351"],["Puerto Rico","+1"],
        ["Qatar","+974"],
        ["Reunion","+262"],["Romania","+40"],["Russia","+7"],["Rwanda","+250"],
        ["Saint Helena","+290"],["Saint Kitts and Nevis","+1"],["Saint Lucia","+1"],["Saint Vincent and the Grenadines","+1"],["Samoa","+685"],["San Marino","+378"],["Sao Tome and Principe","+239"],["Saudi Arabia","+966"],["Senegal","+221"],["Serbia","+381"],["Seychelles","+248"],["Sierra Leone","+232"],["Singapore","+65"],["Sint Maarten","+1"],["Slovakia","+421"],["Slovenia","+386"],["Solomon Islands","+677"],["Somalia","+252"],["South Africa","+27"],["South Korea","+82"],["South Sudan","+211"],["Spain","+34"],["Sri Lanka","+94"],["Sudan","+249"],["Suriname","+597"],["Sweden","+46"],["Switzerland","+41"],["Syria","+963"],
        ["Taiwan","+886"],["Tajikistan","+992"],["Tanzania","+255"],["Thailand","+66"],["Timor-Leste","+670"],["Togo","+228"],["Tokelau","+690"],["Tonga","+676"],["Trinidad and Tobago","+1"],["Tunisia","+216"],["Turkey","+90"],["Turkmenistan","+993"],["Turks and Caicos Islands","+1"],["Tuvalu","+688"],
        ["Uganda","+256"],["Ukraine","+380"],["United Arab Emirates","+971"],["United Kingdom","+44"],["United States","+1"],["Uruguay","+598"],["US Virgin Islands","+1"],["Uzbekistan","+998"],
        ["Vanuatu","+678"],["Vatican City","+39"],["Venezuela","+58"],["Vietnam","+84"],
        ["Wallis and Futuna","+681"],["Yemen","+967"],["Zambia","+260"],["Zimbabwe","+263"]
      ];
      countries.sort((a,b) => a[0].localeCompare(b[0]));
      const fragment = document.createDocumentFragment();
      countries.forEach(([name, code]) => {
        const option = document.createElement("option");
        option.value = code;
        option.textContent = name + " (" + code + ")";
        fragment.appendChild(option);
      });
      selector.replaceChildren(fragment);
      selector.value = selectedCode;
      if (selector.value !== selectedCode) selector.value = "+91";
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
