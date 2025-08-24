import express from "express";
import bodyParser from "body-parser";
import crypto from "crypto";

const app = express();
app.use(bodyParser.json());

// memory cache (in-memory, auto expired)
const tokens = new Map();

// generate token endpoint
app.post("/generate", (req, res) => {
  const { authUrl } = req.body;
  if (!authUrl) {
    return res.status(400).json({ error: "Missing authUrl" });
  }

  // token 32 char random
  const token = crypto.randomBytes(16).toString("hex");
  const expiry = Date.now() + 5 * 60 * 1000; // 5 menit

  tokens.set(token, { authUrl, expiry });

  res.json({ token });
});

// fetch authurl by token
app.get("/auth/:token", (req, res) => {
  const { token } = req.params;
  const entry = tokens.get(token);

  if (!entry) {
    return res.status(404).json({ error: "Invalid token" });
  }

  if (Date.now() > entry.expiry) {
    tokens.delete(token);
    return res.status(410).json({ error: "Token expired" });
  }

  // one-time use
  tokens.delete(token);
  res.json({ authUrl: entry.authUrl });
});

app.get("/", (req, res) => {
  res.send("Salesforce Middleware Running ✅");
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
