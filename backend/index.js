/**
 * ================================
 * 🌌 Cosmic Tracker Backend Server
 * - Express + Apollo GraphQL API
 * - Verifies NextAuth JWT token from Authorization header
 * - Connects to MongoDB with Mongoose
 * ================================
 */

const deliverySandbox = process.env.COSMIC_DELIVERY_SANDBOX === "1";
if (deliverySandbox) {
    require("../scripts/delivery-sandbox.cjs").validate(process.env);
} else if (process.env.COSMIC_LOCAL_STAGING === "1") {
    require("../scripts/staging-config.cjs").validateEffective(process.env, "backend");
} else {
    require("dotenv").config();
    if (process.env.COSMIC_DELIVERY_SANDBOX || process.env.COSMIC_STUDIO_VAULT === "local-review") {
        throw new Error("Use the isolated delivery launcher.");
    }
}

const developmentShop = process.env.COSMIC_STUDIO_VAULT === 'development-test'
    ? require('./lib/studioDevelopment').settings(process.env) : null;
const draftMode = require("./lib/studioVault").draftMode(process.env);
if (process.env.COSMIC_STUDIO_VAULT?.endsWith("-drafts") && !draftMode) {
    throw new Error("Draft PDF review requires local development on 3000/4000 and the expected catalog.");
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
        res.json(deliverySandbox ? { status: "ok", deliverySandbox: true, paymentTest: process.env.COSMIC_DELIVERY_PAYMENTS === 'test' } : { status: "ok" });
    });

    try {
        console.log("🔌 Attempting MongoDB connection...");
        if (deliverySandbox) require("../scripts/delivery-sandbox.cjs").validate(process.env);
        await mongoose.connect(process.env.MONGODB_URI);
        console.log("✅ Connected to MongoDB");
    } catch (error) {
        console.error("❌ MongoDB connection failed. Verify database configuration and provider health.");
        process.exit(1);
    }

    if (developmentShop) {
        await require('./lib/studioDevelopment').configure(process.env, mongoose.connection.db, developmentShop);
        console.log('Studio development store ready · test payments only');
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

    app.listen(PORT, ...(deliverySandbox || draftMode || developmentShop ? ["127.0.0.1"] : []), () => {
        console.log(`🚀 Server ready at http://localhost:${PORT}/graphql`);
    });
}

startServer().catch((error) => {
    console.error("❌ startServer failed:", error);
    process.exit(1);
});