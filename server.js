
"use strict";

const express = require("express");
const { rateLimit } = require("express-rate-limit");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: "10kb" }));

// Allow requests only from the Sacchi Flyier website.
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

  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    return res.sendStatus(204);
  }

  next();
});

// Limit repeated newsletter submissions.
const newsletterLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many attempts. Please try again later."
  }
});

// Backend health check.
app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "Sacchi Flyier Newsletter API is running."
  });
});

// Newsletter subscription endpoint.
app.post(
  "/api/newsletter",
  newsletterLimiter,
  async (req, res) => {
    try {
      const apiKey = process.env.MAILERLITE_API_KEY;
      const groupId = process.env.MAILERLITE_GROUP_ID;

      if (!apiKey || !groupId) {
        return res.status(500).json({
          success: false,
          message: "Newsletter service is not configured."
        });
      }

      // Honeypot field to discourage automated spam.
      if (req.body.company) {
        return res.json({
          success: true,
          message: "Thank you for subscribing!"
        });
      }

      const email = String(req.body.email || "")
        .trim()
        .toLowerCase();

      const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

      if (!email || !emailPattern.test(email)) {
        return res.status(400).json({
          success: false,
          message: "Please enter a valid email address."
        });
      }

      const response = await fetch(
        "https://connect.mailerlite.com/api/subscribers",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json",
            Accept: "application/json"
          },
          body: JSON.stringify({
            email: email,
            groups: [groupId]
          })
        }
      );

      if (!response.ok) {
        console.error(
          "MailerLite request failed:",
          response.status
        );

        return res.status(502).json({
          success: false,
          message: "Subscription failed. Please try again later."
        });
      }

      return res.status(200).json({
        success: true,
        message: "Thank you for subscribing to Sacchi Flyier!"
      });

    } catch (error) {
      console.error("Newsletter error:", error.message);

      return res.status(500).json({
        success: false,
        message: "Something went wrong. Please try again."
      });
    }
  }
);

app.listen(PORT, () => {
  console.log(`Sacchi Flyier API running on port ${PORT}`);
});
