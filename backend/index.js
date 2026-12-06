/**
 * ================================
 * 🌌 Cosmic Tracker Backend Server
 * - Express + Apollo GraphQL API
 * - Verifies NextAuth JWT token from Authorization header
 * - Connects to MongoDB with Mongoose
 * ================================
 */

if (process.env.COSMIC_LOCAL_STAGING === "1") {
    require("../scripts/staging-config.cjs").validateEffective(process.env, "backend");
} else {
    require("dotenv").config();
}

const express = require("express");
const { createGraphQLServer, mountGraphQL } = require("./lib/graphqlServer");
const { createGraphQLContext } = require("./lib/graphqlContext");
const mongoose = require("mongoose");
const cors = require("cors");

const typeDefs = require("./schemas");
const resolvers = require("./resolvers");

// Catch hidden startup/runtime crashes so Render prints the real reason.
process.on("uncaughtException", (error) => {
    console.error("❌ Uncaught Exception:", error);
    process.exit(1);
});

process.on("unhandledRejection", (reason) => {
    console.error("❌ Unhandled Rejection:", reason);
    process.exit(1);
});

const allowedOrigins = [
    "http://localhost:3000",
    "https://studio.apollographql.com",
    "https://studio-ui-deployments.apollographql.com",
    process.env.FRONTEND_URL,
].filter(Boolean);

function logStartupConfig() {
    const mongoUri = process.env.MONGODB_URI || "";

    console.log("🔎 Startup config check:");
    console.log("NODE_ENV:", process.env.NODE_ENV);
    console.log("Node version:", process.version);
    console.log("FRONTEND_URL exists:", Boolean(process.env.FRONTEND_URL));
    console.log("NEXTAUTH_SECRET exists:", Boolean(process.env.NEXTAUTH_SECRET));
    console.log("MONGODB_URI exists:", Boolean(process.env.MONGODB_URI));
    console.log(
        "MONGODB_URI starts with mongodb+srv:",
        mongoUri.startsWith("mongodb+srv://")
    );

    // Never log connection targets, query options or credentials.
}

async function startServer() {
    logStartupConfig();

    if (!process.env.MONGODB_URI) {
        throw new Error("MONGODB_URI is missing");
    }

    if (!process.env.NEXTAUTH_SECRET) {
        throw new Error("NEXTAUTH_SECRET is missing");
    }

    const app = express();

    app.use(
        cors({
            origin: allowedOrigins,
            credentials: true,
        })
    );

    app.get("/", (req, res) => {
        res.send("Cosmic Tracker API is running.");
    });

    app.get("/health", (req, res) => {
        res.json({ status: "ok" });
    });

    try {
        console.log("🔌 Attempting MongoDB connection...");
        await mongoose.connect(process.env.MONGODB_URI);
        console.log("✅ Connected to MongoDB");
    } catch (error) {
        console.error("❌ MongoDB connection failed. Verify database configuration and provider health.");
        process.exit(1);
    }

    app.use("/services", require("./routes/services"));
    app.use("/commerce", require("./routes/commerce"));
    app.use("/listening", require("./routes/listening"));

    const server = createGraphQLServer({
        typeDefs,
        resolvers,
    });

    await server.start();
    mountGraphQL(app, server, createGraphQLContext({
        User: require("./models/User"), secret: process.env.NEXTAUTH_SECRET,
    }));

    const PORT = process.env.PORT || 4000;

    app.listen(PORT, () => {
        console.log(`🚀 Server ready at http://localhost:${PORT}/graphql`);
    });
}

startServer().catch((error) => {
    console.error("❌ startServer failed:", error);
    process.exit(1);
});