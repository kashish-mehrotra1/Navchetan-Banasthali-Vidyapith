/* Cloud Functions Index - Production Setup
   This replaces the local Node.js server for production deployment
   Deploy this to Firebase Cloud Functions with: firebase deploy --only functions
*/

const functions = require("firebase-functions");
const admin = require("firebase-admin");
const express = require("express");
const cors = require("cors");

// Initialize Firebase Admin
admin.initializeApp();

// Create Express app
const app = express();

// Middleware
app.use(cors({ origin: true }));
app.use(express.json());

// Import Firestore database functions
const {
    getUserByEmail,
    getUserById,
    initFirestore
} = require("./firestore-db");

// Import authentication routes
const adminAuthRoutes = require("./routes/admin-auth-firestore");

// Register routes
app.use("/api/auth", adminAuthRoutes);

// Health check endpoint
app.get("/api/health", (req, res) => {
    res.json({
        status: "ok",
        message: "College Events Portal API running on Cloud Functions",
        timestamp: new Date().toISOString()
    });
});

// Admin dashboard endpoint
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

// 404 handler
app.use((req, res) => {
    res.status(404).json({ error: "Endpoint not found" });
});

// Error handler
app.use((err, req, res, next) => {
    console.error("Server error:", err);
    res.status(500).json({ error: "Internal server error" });
});

// Export the Express app as a Cloud Function
exports.api = functions.https.onRequest(app);

// Scheduled function to clean up old admin logs (runs daily)
exports.cleanupOldLogs = functions.pubsub
    .schedule("every day 02:00")
    .timeZone("Asia/Kolkata")
    .onRun(async (context) => {
        try {
            const db = admin.firestore();
            const cutoffDate = new Date();
            cutoffDate.setDate(cutoffDate.getDate() - 90); // Keep logs for 90 days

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

// Initialize Firestore on startup
initFirestore().catch(err => console.error("Init error:", err));
