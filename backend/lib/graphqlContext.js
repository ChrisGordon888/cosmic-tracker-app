const jwt = require("jsonwebtoken");

// Injected models permit authentication tests without a database connection.
function createGraphQLContext({ User, secret }) {
  return async ({ req }) => {
    const authHeader = req.headers.authorization || "";

    const token = authHeader.startsWith("Bearer ")
        ? authHeader.slice(7).trim()
        : null;

    if (!token) {
        return { user: null };
    }

    try {
        const decoded = jwt.verify(token, secret, { algorithms: ["HS256"] });
        if (typeof decoded !== "object" || typeof decoded.email !== "string" || !decoded.email.trim()) return { user: null };

        let user = await User.findOne({ email: decoded.email });

        if (!user) {
            user = await User.create({
                email: decoded.email,
                name:
                    decoded.name ||
                    decoded.email?.split("@")[0] ||
                    "Cosmic Traveler",
                image: decoded.picture || null,
                level: 1,
                xp: 0,
                xpToNextLevel: 100,
                currentRealm: 303,
                unlockedRealms: [303, 202],
                completedTrials: [],
                visitedLocations: [],
                musicStats: {
                    tracksListened: [],
                    totalListeningTime: 0,
                    totalTracksUnlocked: 6,
                },
                streaks: {
                    currentStreak: 0,
                    longestStreak: 0,
                    lastLoginDate: new Date(),
                    totalLogins: 1,
                },
            });
        }

        return {
            user: {
                id: user._id.toString(),
                email: user.email,
                role: user.role,
                creatorStatus: user.creatorStatus,
                platformPermissions: Array.isArray(user.platformPermissions)
                    ? user.platformPermissions
                    : [],
                creatorAccessOwnerIds: Array.isArray(user.creatorAccessOwnerIds)
                    ? user.creatorAccessOwnerIds
                    : [],
            },
        };
    } catch (error) {
        // Fail closed without exposing token or database error details.
        return { user: null };
    }
  };
}
module.exports = { createGraphQLContext };
