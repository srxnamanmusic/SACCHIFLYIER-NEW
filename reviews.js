
/* SACCHI FLYIER — CUSTOMER REVIEW SYSTEM */
(function () {
  "use strict";

  const API_BASE = "https://sacchi-flyier-reviews-tr3t.onrender.com";

  const PRODUCTS = {
    product1: "Chain Earrings",
    product2: "Fleece Zip-Up Jacket",
    product3: "E-Ink Screen Phone Case",
    product4: "NARY Skeleton Mechanical Watch",

    fashion1: "Men's Loose-Fitting Lapel Button-Down Shirt",
    fashion2: "Men's Graffiti Letter Short Sleeve T-Shirt",
    fashion3: "Distressed Cotton High-Street Graphic T-Shirt",
    fashion4: "European And American High-End Professional Suit Set",
    fashion5: "Men's Loose-Fit Summer Casual Shorts",
    fashion6: "Men's Waffle-Weave Half-Zip Hoodie",
    fashion7: "2026 New Plaid Medium-Length Woolen Coat",
    fashion8: "New Floral-Cuffed Top and Wide-Leg Pants Set",
    fashion9: "Artificial Wool-Look Korean-Style Necktie",
    fashion10: "Black Casual Linen Shirt",
    fashion11: "Fashion Mini Backpack",
    fashion12: "Handbag Outdoor Fashion Cloth Bag",

    streetwear1: "Mud-Dyed Brown Embroidered Jacket",
    streetwear2: "Black Platform Streetwear Sneakers",
    streetwear3: "Black Streetwear Hoodie",
    streetwear4: "Check Streetwear Blazer Jacket",
    streetwear5: "Streetwear Navy Blue Cropped Baseball Jacket",
    streetwear6: "American-Style Distressed Corduroy Pants",

    streetwear7: "Frameless Diamond Punk Sunglasses",
    streetwear8: "Yellow Casual Streetwear Shirt",
    streetwear9: "Blue Denim Cargo Shorts",
    streetwear10: "Letter-Print Wide-Leg Casual Pants",
    streetwear11: "Vintage American-Style Leather Jacket",
    streetwear12: "Loose-Fit Wide-Leg Streetwear Sweatpants",

    accessories1: "Gym Dumbbell Necklace",
    accessories2: "New Design Men's Wallets",
    accessories3: "Men's Polarized Driving Sunglasses",
    accessories4: "Men's Stainless Steel Link Chain",
    accessories5: "Angel Vintage Fashion Metal Key Chain",
    accessories6: "Transparent TPU Phone Case",
    accessories7: "Pulse Hot Compress Rechargeable Neck Massager",
    accessories8: "Bluetooth Mobile Photo Mini Thermal Printer",
    accessories9: "Women's V-Neck Sportswear Top and Wide-Leg Pants Set",
    accessories10: "Electronic Digital Measuring Ruler",
    accessories11: "Stainless Steel Kitchen Peeler",
    accessories12: "Black HY300 Portable Smart Projector"
  };

  const PRODUCT_IDS = Object.keys(PRODUCTS);

  // Safely create HTML elements.
  function createElement(tag, className, text) {
    const element = document.createElement(tag);

    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;

    return element;
  }

  function getReviewRoot(form) {
    return form.closest(".sf-reviews") ||
      document.querySelector("#customer-reviews");
  }

  function getReviewContainer(root) {
    let container = root.querySelector(".sf-review-grid");

    if (!container) {
      container = createElement("div", "sf-review-grid");

      const empty = root.querySelector(".sf-review-empty");

      if (empty) {
        empty.insertAdjacentElement("beforebegin", container);
      } else {
        const summary = root.querySelector(".sf-review-summary");

        if (summary) {
          summary.insertAdjacentElement("afterend", container);
        } else {
          root.appendChild(container);
        }
      }
    }

    return container;
  }

  // Update product review summary.
  function updateSummary(root, reviews) {
    const score = root.querySelector(".sf-review-score");
    const stars = root.querySelector(".sf-review-stars");
    const count = root.querySelector(".sf-review-count");

    if (!score || !stars || !count) return;

    if (!reviews.length) {
      score.textContent = "—";
      stars.textContent = "☆☆☆☆☆";
      stars.setAttribute("aria-label", "No ratings yet");
      count.textContent = "No customer ratings yet";
      return;
    }

    const average = reviews.reduce(function (sum, review) {
      return sum + Number(review.rating || 0);
    }, 0) / reviews.length;

    const rounded = Math.round(average);

    score.textContent = average.toFixed(1);
    stars.textContent =
      "★".repeat(rounded) + "☆".repeat(5 - rounded);

    stars.setAttribute(
      "aria-label",
      average.toFixed(1) + " out of 5 stars"
    );

    count.textContent =
      reviews.length +
      (reviews.length === 1
        ? " customer review"
        : " customer reviews");
  }

  // Display customer reviews.
  function renderReviews(root, reviews, showProduct) {
    const container = getReviewContainer(root);
    const empty = root.querySelector(".sf-review-empty");

    container.replaceChildren();

    if (!reviews.length) {
      if (empty) {
        empty.hidden = false;
        empty.textContent = "No customer reviews yet.";
      }

      updateSummary(root, []);
      return;
    }

    if (empty) empty.hidden = true;

    reviews.forEach(function (review) {
      const card = createElement("article", "sf-review-card");

      const top = createElement("div", "sf-review-card-top");

      const customer = createElement(
        "strong",
        "sf-review-customer",
        review.customer_name || "Customer"
      );

      const rating = Math.min(
        5,
        Math.max(0, Number(review.rating) || 0)
      );

      const ratingStars = createElement(
        "span",
        "sf-review-card-stars",
        "★".repeat(rating) + "☆".repeat(5 - rating)
      );

      ratingStars.setAttribute(
        "aria-label",
        rating + " out of 5 stars"
      );

      top.append(customer, ratingStars);
      card.appendChild(top);

      if (showProduct && PRODUCTS[review.product_id]) {
        card.appendChild(createElement(
          "p",
          "sf-review-product",
          PRODUCTS[review.product_id]
        ));
      }

      card.appendChild(createElement(
        "p",
        "sf-review-card-text",
        review.review_text || ""
      ));

      if (review.created_at) {
        const date = new Date(review.created_at);

        if (!Number.isNaN(date.getTime())) {
          card.appendChild(createElement(
            "time",
            "sf-review-date",
            date.toLocaleDateString(undefined, {
              year: "numeric",
              month: "short",
              day: "numeric"
            })
          ));
        }
      }

      container.appendChild(card);
    });

    updateSummary(root, reviews);
  }

  // Fetch reviews from the backend.
  async function fetchProductReviews(productId) {
    const controller = new AbortController();

    const timeout = setTimeout(function () {
      controller.abort();
    }, 20000);

    try {
      const response = await fetch(
        API_BASE + "/api/reviews/" +
        encodeURIComponent(productId),
        {
          method: "GET",
          headers: {
            "Accept": "application/json"
          },
          signal: controller.signal
        }
      );

      let result;

      try {
        result = await response.json();
      } catch (error) {
        throw new Error("The reviews server returned an invalid response.");
      }

      if (!response.ok) {
        throw new Error(
          result.message || "Unable to load customer reviews."
        );
      }

      if (
        !result ||
        result.success !== true ||
        !Array.isArray(result.reviews)
      ) {
        throw new Error(
          "The reviews server returned an unexpected response format."
        );
      }

      return result.reviews;

    } finally {
      clearTimeout(timeout);
    }
  }

  // Load reviews for a product or the homepage.
  async function loadReviews(root, productId, isHomepage) {
    const container = getReviewContainer(root);
    const empty = root.querySelector(".sf-review-empty");

    if (empty) {
      empty.hidden = false;
      empty.textContent = "Loading customer reviews...";
    }

    container.replaceChildren();

    try {
      let reviews = [];

      if (isHomepage) {
        const results = await Promise.all(
          PRODUCT_IDS.map(function (id) {
            return fetchProductReviews(id);
          })
        );

        reviews = results.flat();

        reviews.sort(function (a, b) {
          return new Date(b.created_at || 0) -
            new Date(a.created_at || 0);
        });

      } else {
        reviews = await fetchProductReviews(productId);
      }

      renderReviews(root, reviews, isHomepage);

    } catch (error) {
      console.error(
        "Sacchi Flyier reviews loading error:",
        error
      );

      container.replaceChildren();

      if (empty) {
        empty.hidden = false;

        if (error.name === "AbortError") {
          empty.textContent =
            "The reviews server is taking too long to respond. Please try again.";
        } else {
          empty.textContent =
            "Customer reviews are temporarily unavailable. Please try again later.";
        }
      }
    }
  }

  // Initialize all review functionality after HTML is ready.
  function initializeReviews() {

    // Prevent initialization from being missed if this script
    // loads before the Product 3 HTML elements.
    document.querySelectorAll("[data-rating-picker]").forEach(
      function (picker) {

        picker.querySelectorAll(".sf-star").forEach(
          function (star) {

            star.addEventListener("click", function () {
              const rating = Number(star.dataset.value);

              const input = document.getElementById(
                picker.dataset.ratingPicker
              );

              if (input) {
                input.value = String(rating);
              }

              picker.querySelectorAll(".sf-star").forEach(
                function (item) {
                  const value = Number(item.dataset.value);

                  item.classList.toggle(
                    "is-selected",
                    value <= rating
                  );

                  item.setAttribute(
                    "aria-checked",
                    value === rating ? "true" : "false"
                  );
                }
              );

              const label = picker.querySelector(".sf-star-label");

              if (label) {
                label.textContent =
                  rating + " out of 5 stars";
              }
            });

          }
        );
      }
    );

    // Load reviews and handle review submissions.
    document.querySelectorAll("[data-sf-review-form]").forEach(
      function (form) {

        const root = getReviewRoot(form);

        const productId = (
          form.dataset.product || ""
        ).trim().toLowerCase();

        const isHomepage =
          form.dataset.reviewMode === "all" ||
          productId === "sacchi flyier homepage";

        if (root) {
          loadReviews(root, productId, isHomepage);
        } else {
          console.error(
            "Sacchi Flyier: Review container was not found."
          );
        }

        form.addEventListener("submit", async function (event) {
          event.preventDefault();

          const ratingInput = form.querySelector(
            'input[name="rating"]'
          );

          const picker = form.querySelector(
            "[data-rating-picker]"
          );

          const status = form.querySelector(
            "[data-sf-review-status]"
          );

          const submitButton = form.querySelector(
            'button[type="submit"]'
          );

          if (!ratingInput || !ratingInput.value) {
            const label = picker &&
              picker.querySelector(".sf-star-label");

            if (label) {
              label.textContent =
                "Please select a star rating.";
            }

            return;
          }

          if (!form.reportValidity()) return;

          const customerName = form.querySelector(
            '[name="customerName"]'
          )?.value.trim();

          const customerEmail = form.querySelector(
            '[name="customerEmail"]'
          )?.value.trim();

          const reviewText = form.querySelector(
            '[name="reviewText"]'
          )?.value.trim();

          if (!isHomepage && !PRODUCTS[productId]) {
            if (status) {
              status.textContent =
                "This product review form has an invalid product ID.";
            }

            return;
          }

          if (isHomepage) {
            if (status) {
              status.textContent =
                "Please submit your review from the product page you purchased.";
            }

            return;
          }

          const payload = {
            product_id: productId,
            customer_name: customerName,
            customer_email: customerEmail,
            rating: Number(ratingInput.value),
            review_text: reviewText
          };

          if (submitButton) {
            submitButton.disabled = true;
          }

          if (status) {
            status.textContent = "Submitting your review...";
          }

          try {
            const response = await fetch(
              API_BASE + "/api/reviews",
              {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                  "Accept": "application/json"
                },
                body: JSON.stringify(payload)
              }
            );

            const result = await response.json();

            if (!response.ok || !result.success) {
              throw new Error(
                result.message ||
                "Your review could not be submitted."
              );
            }

            form.reset();

            if (ratingInput) {
              ratingInput.value = "";
            }

            if (picker) {
              picker.querySelectorAll(".sf-star").forEach(
                function (star) {
                  star.classList.remove("is-selected");
                  star.setAttribute(
                    "aria-checked",
                    "false"
                  );
                }
              );

              const label = picker.querySelector(
                ".sf-star-label"
              );

              if (label) {
                label.textContent = "Select a rating";
              }
            }

            if (status) {
              status.textContent =
                "Thank you! Your review was submitted and is awaiting moderation.";
            }

          } catch (error) {
            console.error(
              "Sacchi Flyier review submission:",
              error
            );

            if (status) {
              status.textContent =
                error.message ||
                "Unable to submit your review. Please try again.";
            }

          } finally {
            if (submitButton) {
              submitButton.disabled = false;
            }
          }
        });
      }
    );
  }

  // IMPORTANT: Wait until the page HTML has loaded.
  if (document.readyState === "loading") {
    document.addEventListener(
      "DOMContentLoaded",
      initializeReviews,
      { once: true }
    );
  } else {
    initializeReviews();
  }

  // Review card styling.
  const reviewStyles = document.createElement("style");

  reviewStyles.textContent = `
    .sf-review-card {
      background: #111;
      border: 1px solid #303030;
      padding: 22px;
      min-width: 0;
    }

    .sf-review-card-top {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
      flex-wrap: wrap;
    }

    .sf-review-customer {
      color: #fff;
      font-size: 14px;
    }

    .sf-review-card-stars {
      color: #f5c542;
      letter-spacing: 2px;
    }

    .sf-review-product {
      color: #999;
      font-size: 11px;
      margin: 12px 0 0;
    }

    .sf-review-card-text {
      color: #ddd;
      font-size: 14px;
      line-height: 1.7;
      overflow-wrap: anywhere;
      margin: 14px 0;
    }

    .sf-review-date {
      color: #888;
      font-size: 11px;
    }

    .sf-review-empty[hidden] {
      display: none !important;
    }

    .sf-review-form button:disabled {
      opacity: .6;
      cursor: wait;
    }
  `;

  document.head.appendChild(reviewStyles);

})();
