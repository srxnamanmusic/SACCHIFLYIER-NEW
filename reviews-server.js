
"use strict";

const express = require("express");
const crypto = require("crypto");
const { rateLimit } = require("express-rate-limit");
const { createClient } = require("@supabase/supabase-js");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: "10kb" }));

// ==========================================
// CORS — SACCHI FLYIER WEBSITE
// ==========================================

const allowedOrigins = [
  "https://sacchiflyier.in",
  "https://www.sacchiflyier.in"
];

app.use((req, res, next) => {
  const origin = req.headers.origin;

  if (origin && !allowedOrigins.includes(origin)) {
    return res.status(403).json({
      success: false,
      message: "Origin not allowed."
    });
  }

  if (origin) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
  }

  res.setHeader(
    "Access-Control-Allow-Methods",
    "GET, POST, PATCH, OPTIONS"
  );

  res.setHeader(
    "Access-Control-Allow-Headers",
    "Content-Type, Authorization"
  );

  if (req.method === "OPTIONS") {
    return res.sendStatus(204);
  }

  next();
});

// ==========================================
// SUPABASE CONNECTION
// ==========================================

if (
  !process.env.SUPABASE_URL ||
  !process.env.SUPABASE_SERVICE_ROLE_KEY
) {
  throw new Error("Supabase environment variables are missing.");
}

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

// ==========================================
// RATE LIMITING
// ==========================================

const reviewLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: "draft-8",
  legacyHeaders: false
});

const adminLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 100,
  standardHeaders: "draft-8",
  legacyHeaders: false
});

// ==========================================
// ADMIN AUTHENTICATION
// ==========================================

function requireAdmin(req, res, next) {
  const configuredKey = process.env.ADMIN_API_KEY;
  const authorization = req.headers.authorization || "";

  if (!configuredKey) {
    console.error("ADMIN_API_KEY is not configured.");

    return res.status(503).json({
      success: false,
      message: "Admin authentication is not configured."
    });
  }

  const suppliedKey = authorization.startsWith("Bearer ")
    ? authorization.slice(7)
    : "";

  const expected = Buffer.from(configuredKey);
  const supplied = Buffer.from(suppliedKey);

  const valid =
    supplied.length === expected.length &&
    crypto.timingSafeEqual(supplied, expected);

  if (!valid) {
    return res.status(401).json({
      success: false,
      message: "Unauthorized. Administrator access required."
    });
  }

  next();
}

// ==========================================
// HEALTH CHECK
// ==========================================

app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "Sacchi Flyier Reviews API is running."
  });
});

// ==========================================
// CUSTOMER REVIEW SUBMISSION
// ==========================================

app.post("/api/reviews", reviewLimiter, async (req, res) => {
  try {
    const productId = String(req.body.product_id || "").trim();
    const customerName = String(req.body.customer_name || "").trim();

    const customerEmail = String(
      req.body.customer_email || ""
    ).trim().toLowerCase();

    const reviewText = String(
      req.body.review_text || ""
    ).trim();

    const rating = Number(req.body.rating);

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (
      !productId ||
      productId.length > 150 ||
      !customerName ||
      customerName.length > 80 ||
      !emailPattern.test(customerEmail) ||
      customerEmail.length > 254 ||
      !Number.isInteger(rating) ||
      rating < 1 ||
      rating > 5 ||
      reviewText.length < 5 ||
      reviewText.length > 2000
    ) {
      return res.status(400).json({
        success: false,
        message: "Please check your review details."
      });
    }

    const { error } = await supabase
      .from("product_reviews")
      .insert({
        product_id: productId,
        customer_name: customerName,
        customer_email: customerEmail,
        rating,
        review_text: reviewText,
        status: "pending"
      });

    if (error) {
      console.error("Review submission failed:", error.message);

      return res.status(500).json({
        success: false,
        message: "Your review could not be submitted. Please try again."
      });
    }

    return res.status(201).json({
      success: true,
      message: "Thank you! Your review has been submitted for approval."
    });

  } catch (error) {
    console.error("Review error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Something went wrong. Please try again."
    });
  }
});

// ==========================================
// PUBLIC APPROVED REVIEWS
// ==========================================

app.get("/api/reviews/:productId", async (req, res) => {
  try {
    const productId = String(
      req.params.productId || ""
    ).trim();

    if (!productId || productId.length > 150) {
      return res.status(400).json({
        success: false,
        message: "Invalid product."
      });
    }

    const { data, error } = await supabase
      .from("product_reviews")
      .select(
        "id, product_id, customer_name, rating, review_text, created_at"
      )
      .eq("product_id", productId)
      .eq("status", "approved")
      .order("created_at", { ascending: false })
      .limit(100);

    if (error) {
      console.error("Review retrieval failed:", error.message);

      return res.status(500).json({
        success: false,
        message: "Unable to load reviews."
      });
    }

    const reviews = data || [];

    const averageRating = reviews.length
      ? Number(
          (
            reviews.reduce(
              (sum, review) => sum + Number(review.rating || 0),
              0
            ) / reviews.length
          ).toFixed(1)
        )
      : null;

    return res.json({
      success: true,
      reviews,
      total: reviews.length,
      averageRating
    });

  } catch (error) {
    console.error("Review retrieval error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to load reviews."
    });
  }
});

// ==========================================
// PRIVATE ADMIN — GET REVIEWS
// ==========================================

app.get(
  "/api/admin/reviews",
  adminLimiter,
  requireAdmin,
  async (req, res) => {
    try {
      const status = String(
        req.query.status || "pending"
      ).trim().toLowerCase();

      const allowedStatuses = [
        "pending",
        "approved",
        "rejected"
      ];

      if (!allowedStatuses.includes(status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid review status."
        });
      }

      const { data, error } = await supabase
        .from("product_reviews")
        .select(
          "id, product_id, customer_name, customer_email, rating, review_text, status, created_at"
        )
        .eq("status", status)
        .order("created_at", { ascending: false })
        .limit(200);

      if (error) {
        console.error("Admin review retrieval failed:", error.message);

        return res.status(500).json({
          success: false,
          message: "Unable to retrieve admin reviews."
        });
      }

      return res.json({
        success: true,
        status,
        total: (data || []).length,
        reviews: data || []
      });

    } catch (error) {
      console.error("Admin review error:", error.message);

      return res.status(500).json({
        success: false,
        message: "Unable to retrieve reviews."
      });
    }
  }
);

// ==========================================
// PRIVATE ADMIN — APPROVE OR REJECT
// ==========================================

app.patch(
  "/api/admin/reviews/:id",
  adminLimiter,
  requireAdmin,
  async (req, res) => {
    try {
      const reviewId = String(
        req.params.id || ""
      ).trim();

      const status = String(
        req.body.status || ""
      ).trim().toLowerCase();

      if (!reviewId || reviewId.length > 100) {
        return res.status(400).json({
          success: false,
          message: "Invalid review ID."
        });
      }

      if (!["approved", "rejected"].includes(status)) {
        return res.status(400).json({
          success: false,
          message: "Status must be approved or rejected."
        });
      }

      const { data, error } = await supabase
        .from("product_reviews")
        .update({ status })
        .eq("id", reviewId)
        .eq("status", "pending")
        .select("id, product_id, status")
        .maybeSingle();

      if (error) {
        console.error("Review moderation failed:", error.message);

        return res.status(500).json({
          success: false,
          message: "Unable to update review status."
        });
      }

      if (!data) {
        return res.status(404).json({
          success: false,
          message: "Pending review not found or already processed."
        });
      }

      return res.json({
        success: true,
        message: "Review " + status + " successfully.",
        review: data
      });

    } catch (error) {
      console.error("Review moderation error:", error.message);

      return res.status(500).json({
        success: false,
        message: "Unable to process review."
      });
    }
  }
);

// ==========================================
// START SERVER
// ==========================================

app.listen(PORT, () => {
  console.log(
    `Sacchi Flyier Reviews API running on port ${PORT}`
  );
});
