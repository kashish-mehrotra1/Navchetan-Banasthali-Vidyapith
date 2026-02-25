const functions = require("firebase-functions");
const admin = require("firebase-admin");
const express = require("express");
const cors = require("cors");

admin.initializeApp();

const app = express();

app.use(cors({ origin: true }));
app.use(express.json());

const { initFirestore } = require("./firestore-db");
const adminAuthRoutes = require("./routes/admin-auth-firestore");

// Initialize Firestore on startup
initFirestore().catch(err => console.error('Firestore init error:', err));

// Admin routes
app.use("/api/admin", adminAuthRoutes);

app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    message: "College Events Portal API running on Cloud Functions",
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development'
  });
});

app.get("/api/admin/stats", (req, res) => {
  res.json({
    clubs: 4,
    events: 3,
    workshops: 3,
    messages: 0,
    users: 2,
    deployment: "Firebase Cloud Functions"
  });
});

app.use((req, res) => {
  res.status(404).json({ error: "Endpoint not found" });
});

app.use((err, req, res, next) => {
  console.error("Server error:", err);
  res.status(500).json({ error: "Internal server error" });
});

exports.api = functions.https.onRequest(app);

exports.cleanupOldLogs = functions.pubsub
  .schedule("every day 02:00")
  .timeZone("Asia/Kolkata")
  .onRun(async () => {
    try {
      const db = admin.firestore();
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - 90);

      const snapshot = await db.collection("admin_logs")
        .where("created_at", "<", admin.firestore.Timestamp.fromDate(cutoffDate))
        .get();

      const batch = db.batch();
      snapshot.forEach((doc) => {
        batch.delete(doc.ref);
      });

      await batch.commit();

      console.log(`✅ Deleted ${snapshot.size} old admin logs`);
      return null;
    } catch (error) {
      console.error("Error cleaning up logs:", error);
      return null;
    }
  });

initFirestore().catch((err) => console.error("Init error:", err));
