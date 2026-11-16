const {setArtistPresentation}=require('../lib/artistPresentation');
const collaborationConsent = require('../lib/collaborationConsent');
const EDITORIAL_READ_ONLY = Symbol('editorial-read-only');
const realmEditorial = require('../lib/realmEditorial');
const { publicWorldFilter, projectTrackFilter, projectRealm } = require('../lib/publicProjects');
const { curationUpdate } = require('../lib/publicCanon');
const { catalogTreatments, publicCatalogFilter, isProtectedTrack, rightsInput } = require('../lib/trackVault');
const { validateAudioIdentity, archiveBlockReason } = require("../lib/catalogHygiene");
const Opportunity = require("../models/Opportunity");
const User = require("../models/User");
const SacredYes = require("../models/SacredYes");
const MoodEntry = require("../models/MoodEntry");
const PracticeQuest = require("../models/PracticeQuest");
const Ritual = require("../models/Rituals");

// 🌌 Creator World Models
const CreativeProfile = require("../models/CreativeProfile");
const ReleaseWorld = require("../models/ReleaseWorld");
const BoardArtifact = require("../models/BoardArtifact");
const ReleaseTrack = require("../models/ReleaseTrack");
const ReleaseAsset = require("../models/ReleaseAsset");
const NexusEditorialConfig = require("../models/NexusEditorialConfig");
const MusicCollection = require("../models/MusicCollection");


const NEXUS_EDITORIAL_REALMS = [303, 202, 101, 55, 44, 0];

// A public World must still belong to an existing owner and that owner's profile.
async function publicProjectCreator(world) {
    if (!world || !/^[a-f\d]{24}$/i.test(String(world.ownerId))) return null;
    const owner = await User.exists({ _id: world.ownerId, ...realmEditorial.ownerEligibility });
    if (!owner) return null;
    return CreativeProfile.findOne({ _id: world.creativeProfileId, ownerId: world.ownerId });
}

async function getOrCreateNexusEditorialConfig() {
    let config = await NexusEditorialConfig.findOne({ key: "global" });
    if (config) return config;

    const [legacyFeatured, legacyAnchors, legacyPublished] = await Promise.all([
        ReleaseTrack.findOne({ showInNexus: true, nexusRole: "flagship" }).sort({ updatedAt: -1 }),
        ReleaseTrack.find({ showInNexus: true, isRealmAnchor: true, realmId: { $in: NEXUS_EDITORIAL_REALMS } }),
        ReleaseTrack.find({ showInNexus: true, nexusReviewStatus: "published", realmId: { $in: NEXUS_EDITORIAL_REALMS } })
            .sort({ realmId: 1, nexusSortOrder: 1, trackNumber: 1, createdAt: 1 }),
    ]);

    config = new NexusEditorialConfig({
        key: "global",
        featuredTrackId: legacyFeatured?._id || null,
        realmAnchors: NEXUS_EDITORIAL_REALMS.map((realmId) => ({
            realmId,
            trackId: legacyAnchors.find((track) => Number(track.realmId) === realmId)?._id || null,
        })),
        realmOrders: NEXUS_EDITORIAL_REALMS.map((realmId) => ({
            realmId,
            trackIds: legacyPublished.filter((track) => Number(track.realmId) === realmId).map((track) => track._id),
        })),
    });
    await config.save();
    return config;
}

function getRealmEditorialEntry(items, realmId) {
    const normalizedRealm = Number(realmId);
    return Array.isArray(items)
        ? items.find((entry) => Number(entry.realmId) === normalizedRealm)
        : null;
}

async function requirePublishedNexusTrack(trackId, realmId = null) {
    const track = await ReleaseTrack.findById(trackId);
    if (!track) throw new Error("Track not found.");
    if (isProtectedTrack(track) || !track.showInNexus || track.nexusReviewStatus !== "published") {
        throw new Error("Only a published Nexus signal can be curated.");
    }
    const world = await ReleaseWorld.findOne({ _id: track.releaseWorldId, ownerId: track.ownerId });
    validateNexusPublication(getNexusPublicationCandidate(track), world);
    if (realmId !== null && Number(track.realmId) !== Number(realmId)) {
        throw new Error("Choose a published signal from this Realm.");
    }
    return track;
}

async function syncLegacyEditorialFields(config) {
    const featuredId = config.featuredTrackId ? String(config.featuredTrackId) : null;
    if (featuredId) {
        await ReleaseTrack.updateMany(
            { _id: { $ne: config.featuredTrackId }, nexusRole: "flagship" },
            { $set: { nexusRole: "featured" } }
        );
        await ReleaseTrack.findByIdAndUpdate(config.featuredTrackId, { $set: { nexusRole: "flagship" } });
    }

    await ReleaseTrack.updateMany({ isRealmAnchor: true }, { $set: { isRealmAnchor: false } });
    const anchorIds = (config.realmAnchors || []).map((entry) => entry.trackId).filter(Boolean);
    if (anchorIds.length) {
        await ReleaseTrack.updateMany({ _id: { $in: anchorIds } }, { $set: { isRealmAnchor: true } });
    }

    for (const realm of NEXUS_EDITORIAL_REALMS) {
        const order = getRealmEditorialEntry(config.realmOrders, realm);
        if (!order || !Array.isArray(order.trackIds)) continue;
        await Promise.all(order.trackIds.map((trackId, index) =>
            ReleaseTrack.findByIdAndUpdate(trackId, { $set: { nexusSortOrder: index + 1 } })
        ));
    }
}

async function removeTrackFromNexusEditorialConfig(trackId, userId = "", preserveSoundtrack = false) {
    const config = await NexusEditorialConfig.findOne({ key: "global" });
    if (!config) return;

    const normalizedTrackId = String(trackId);
    let changed = false;
    const remaining = (config.realmSoundtracks || []).filter(s => String(s.trackId) !== normalizedTrackId);
    if (!preserveSoundtrack && remaining.length !== (config.realmSoundtracks || []).length) { config.realmSoundtracks = remaining; config.markModified('realmSoundtracks'); changed = true; }
    if (config.featuredTrackId && String(config.featuredTrackId) === normalizedTrackId) {
        config.featuredTrackId = null;
        changed = true;
    }

    for (const entry of config.realmAnchors || []) {
        if (entry.trackId && String(entry.trackId) === normalizedTrackId) {
            entry.trackId = null;
            changed = true;
        }
    }
    for (const entry of config.realmOrders || []) {
        const next = (entry.trackIds || []).filter((id) => String(id) !== normalizedTrackId);
        if (next.length !== (entry.trackIds || []).length) {
            entry.trackIds = next;
            changed = true;
        }
    }

    if (changed) {
        config.updatedBy = String(userId || "");
        config.markModified("realmAnchors");
        config.markModified("realmOrders");
        await config.save();
        await syncLegacyEditorialFields(config);
    }
}

function requireUser(user) {
    if (!user) {
        throw new Error("Unauthorized: Please sign in.");
    }

    return user;
}

function hasCreatorAccess(user) {
    if (!user) return false;

    if (user.role === "owner" || user.role === "admin") {
        return true;
    }

    return user.role === "creator" && user.creatorStatus === "active";
}

function requireCreator(user) {
    requireUser(user);

    if (!hasCreatorAccess(user)) {
        throw new Error("Creator access required.");
    }

    return user;
}

function isPlatformAdmin(user) {
    return user?.role === "admin" || user?.role === "owner";
}

function isPlatformOwner(user) {
    return user?.role === "owner";
}

function requireAdmin(user) {
    requireUser(user);

    if (!isPlatformAdmin(user)) {
        throw new Error("Administrator access required.");
    }

    return user;
}

function requireOwner(user) {
    requireUser(user);

    if (!isPlatformOwner(user)) {
        throw new Error("Owner access required.");
    }

    return user;
}

const PLATFORM_PERMISSION_VALUES = new Set([
    "creator.support",
    "nexus.publish",
    "nexus.editorial",
]);

function normalizePlatformPermission(permission) {
    return String(permission || "").trim().toLowerCase();
}

function hasPlatformPermission(user, permission) {
    if (!user) return false;
    if (user.creatorStatus === 'suspended') return false;
    if (isPlatformOwner(user)) return true;

    const normalized = normalizePlatformPermission(permission);
    return Array.isArray(user.platformPermissions) &&
        user.platformPermissions.some(
            (item) => normalizePlatformPermission(item) === normalized
        );
}

function canReviewNexus(user) {
    return user?.creatorStatus !== "suspended" && isPlatformAdmin(user);
}

function canPublishToNexus(user) {
    return user?.creatorStatus !== "suspended" && isPlatformAdmin(user) && (isPlatformOwner(user) || hasPlatformPermission(user, "nexus.publish"));
}

function canManageNexusEditorial(user) {
    return user?.creatorStatus !== "suspended" && isPlatformAdmin(user) && (isPlatformOwner(user) || hasPlatformPermission(user, "nexus.editorial"));
}

async function requireEditorialSource(track, requireReady = true) {
    const world=track && await ReleaseWorld.findOne({_id:track.releaseWorldId,ownerId:track.ownerId,...realmEditorial.publicWorld});
    if (!track || !['public','listed'].includes(track.visibility) || track.status==='archived' || ['vault','test'].includes(track.catalogTreatment) || !await publicProjectCreator(world)) throw new Error('The source must be an eligible public track in its active creator’s public World.');
    if (requireReady) validateNexusPublication(getNexusPublicationCandidate(track,{showInNexus:true}),world);
    return world;
}

function placementAudit(user, destination, id, selected, realmId, action = selected ? "select" : "withdraw") {
    return {placementHistory:{$each:[{actorId:String(user.id),action,destination,sourceId:String(id),selected,realmId,at:new Date()}],$slice:-200}};
}

function canManageCreatorContent(user, creatorOwnerId) {
    if (!user || !creatorOwnerId) return false;
    if (String(user.id) === String(creatorOwnerId)) return hasCreatorAccess(user);
    if (isPlatformOwner(user)) return true;
    if (user.role !== "admin") return false;

    const grants = Array.isArray(user.creatorAccessOwnerIds)
        ? user.creatorAccessOwnerIds
        : [];

    return grants.some((ownerId) => String(ownerId) === String(creatorOwnerId));
}

function requireNexusReview(user) {
    requireUser(user);
    if (!canReviewNexus(user)) {
        throw new Error("Nexus review access required.");
    }
    return user;
}

function requireNexusPublish(user) {
    requireUser(user);
    if (!canPublishToNexus(user)) {
        throw new Error("Nexus publishing permission required.");
    }
    return user;
}

function requireNexusEditorial(user) {
    requireUser(user);
    if (!canManageNexusEditorial(user)) {
        throw new Error("Nexus editorial permission required.");
    }
    return user;
}

function hasCreatorOnboardingAccess(user) {
    if (!user) return false;

    if (user.role === "owner" || user.role === "admin") {
        return true;
    }

    return (
        user.role === "creator" &&
        ["invited", "active"].includes(user.creatorStatus)
    );
}

function requireCreatorOnboarding(user) {
    requireUser(user);

    if (!hasCreatorOnboardingAccess(user)) {
        throw new Error("Creator onboarding access required.");
    }

    return user;
}

const PLATFORM_ROLES = new Set([
    "listener",
    "creator",
    "admin",
    "owner",
]);

const CREATOR_STATUSES = new Set([
    "none",
    "invited",
    "active",
    "suspended",
]);

function normalizePlatformRole(role) {
    return String(role || "")
        .trim()
        .toLowerCase();
}

function normalizeCreatorStatus(status) {
    return String(status || "")
        .trim()
        .toLowerCase();
}

function escapeRegex(value) {
    return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function normalizeSlug(slug) {
    return String(slug || "")
        .trim()
        .toLowerCase();
}


function normalizeCreatorSlug(slug) {
    const normalized = normalizeSlug(slug)
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");

    if (!normalized) {
        throw new Error("Choose a valid creator URL slug.");
    }

    if (normalized.length < 2) {
        throw new Error("Creator URL slug must be at least 2 characters.");
    }

    if (normalized.length > 60) {
        throw new Error("Creator URL slug must be 60 characters or fewer.");
    }

    return normalized;
}

function slugifyTitle(title) {
    return String(title || "")
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");
}

function normalizeTrackSlug(inputSlug, title) {
    const fallback = slugifyTitle(title);
    return normalizeSlug(inputSlug || fallback);
}

function normalizeOptionalId(value) {
    if (value === undefined) return undefined;
    if (value === null) return null;
    const cleanValue = String(value).trim();
    return cleanValue ? cleanValue : null;
}

const NEXUS_REALM_IDS = new Set([303, 202, 101, 55, 44, 0]);

function getNexusPublicationCandidate(existingTrack, input = {}) {
    const existing = existingTrack?.toObject
        ? existingTrack.toObject()
        : existingTrack || {};

    return {
        ...existing,
        ...input,
        realmId:
            input.realmId !== undefined
                ? input.realmId
                : existing.realmId,
        showInNexus:
            input.showInNexus !== undefined
                ? input.showInNexus
                : Boolean(existing.showInNexus),
    };
}

function validateNexusPublication(candidate, releaseWorld) {
    if (!candidate.showInNexus) return;
    if (isProtectedTrack(candidate)) throw new Error("Return this track to Current before requesting Nexus inclusion.");

    const errors = [];
    const realmId = candidate.realmId == null ? null : Number(candidate.realmId);
    const visibility = candidate.visibility || (candidate.isPublic ? "public" : "private");
    const playbackStatus = candidate.playbackStatus || "locked";
    const hasAudio = Boolean(String(candidate.audioUrl || "").trim());
    const hasPreview = Boolean(String(candidate.previewAudioUrl || "").trim());
    const hasOpenDate = Boolean(candidate.unlockDate || candidate.dropDate);

    if (!releaseWorld || String(releaseWorld.ownerId) !== String(candidate.ownerId) || releaseWorld.visibility !== "public" || releaseWorld.status === "archived") {
        errors.push("the parent release world must be public and active");
    }

    if (!NEXUS_REALM_IDS.has(realmId)) {
        errors.push("choose a valid realm");
    }

    if (!['public', 'listed'].includes(visibility)) {
        errors.push("track visibility must be Public or Listed");
    }

    if (candidate.status === "archived") {
        errors.push("archived tracks cannot be published");
    }

    if (!['playable', 'preview', 'coming-soon'].includes(playbackStatus)) {
        errors.push("playback must be Playable, Preview, or Coming Soon");
    }

    if (playbackStatus === "playable" && !hasAudio) {
        errors.push("Playable tracks require a full Audio URL");
    }

    if (playbackStatus === "preview" && !hasPreview && !hasAudio) {
        errors.push("Preview tracks require Preview Audio or full Audio");
    }

    if (playbackStatus === "coming-soon" && !hasOpenDate) {
        errors.push("Coming Soon tracks require a Drop Date or Unlock Date");
    }

    if (errors.length > 0) {
        throw new Error(`Signal is not ready to publish: ${errors.join("; ")}.`);
    }
}


function createReadinessIssue(code, message, severity, field = null, href = null) {
    return { code, message, severity, field, href };
}

function hasText(value) {
    return Boolean(String(value || "").trim());
}

function hasValidDate(value) {
    if (!value) return false;
    const date = new Date(value);
    return !Number.isNaN(date.getTime());
}

async function evaluateReleasePublishingReadiness(releaseWorld, userId) {
    const blockingIssues = [];
    const warnings = [];
    const completedChecks = [];

    if (releaseWorld.status === "archived") {
        blockingIssues.push(createReadinessIssue(
            "RELEASE_ARCHIVED",
            "Restore this Release World before publishing.",
            "blocking",
            "status",
            `/creator/releases/${releaseWorld.slug}/publish`
        ));
    }

    const profile = await CreativeProfile.findOne({
        _id: releaseWorld.creativeProfileId,
        ownerId: userId,
    });

    const tracks = await ReleaseTrack.find({
        ownerId: userId,
        releaseWorldId: releaseWorld._id,
        status: { $ne: "archived" },
        ...publicCatalogFilter,
    }).sort({ trackNumber: 1, createdAt: 1 });

    let artwork = null;

    if (releaseWorld.coverAssetId) {
        artwork = await ReleaseAsset.findOne({
            _id: releaseWorld.coverAssetId,
            ownerId: userId,
            releaseWorldId: releaseWorld._id,
        });
    }

    if (!artwork) {
        artwork = await ReleaseAsset.findOne({
            ownerId: userId,
            releaseWorldId: releaseWorld._id,
            $or: [{ usage: "cover" }, { kind: "cover" }],
        }).sort({ updatedAt: -1, createdAt: -1 });
    }

    if (profile) {
        completedChecks.push("PROFILE_EXISTS");
    } else {
        blockingIssues.push(
            createReadinessIssue(
                "PROFILE_REQUIRED",
                "A creator profile must be connected to this release.",
                "blocking",
                "creativeProfileId",
                "/creator/onboarding/profile"
            )
        );
    }

    if (profile?.isPublic) {
        completedChecks.push("PROFILE_PUBLIC");
    } else if (profile) {
        warnings.push(
            createReadinessIssue(
                "PROFILE_PRIVATE",
                "The creator profile is private. Public discovery may be limited.",
                "warning",
                "isPublic",
                "/creator/onboarding/profile"
            )
        );
    }

    if (hasText(releaseWorld.title)) {
        completedChecks.push("RELEASE_TITLE");
    } else {
        blockingIssues.push(
            createReadinessIssue(
                "RELEASE_TITLE_REQUIRED",
                "The release needs a title.",
                "blocking",
                "title",
                `/releases/${releaseWorld.slug}/board#portal`
            )
        );
    }

    if (hasText(releaseWorld.slug)) {
        completedChecks.push("RELEASE_SLUG");
    } else {
        blockingIssues.push(
            createReadinessIssue(
                "RELEASE_SLUG_REQUIRED",
                "The release needs a URL slug.",
                "blocking",
                "slug",
                `/releases/${releaseWorld.slug}/board#portal`
            )
        );
    }

    if (artwork || hasText(releaseWorld.coverArtUrl)) {
        completedChecks.push("RELEASE_ARTWORK");
    } else {
        blockingIssues.push(
            createReadinessIssue(
                "RELEASE_ARTWORK_REQUIRED",
                "Add cover artwork before publishing.",
                "blocking",
                "coverAssetId",
                `/releases/${releaseWorld.slug}/board#assets`
            )
        );
    }

    if (artwork?.isPublic) {
        completedChecks.push("ARTWORK_PUBLIC");
    } else if (artwork) {
        warnings.push(
            createReadinessIssue(
                "ARTWORK_PRIVATE",
                "The connected cover asset is private.",
                "warning",
                "isPublic",
                `/releases/${releaseWorld.slug}/board#assets`
            )
        );
    }

    if (tracks.length) {
        completedChecks.push("RELEASE_HAS_TRACK");
    } else {
        blockingIssues.push(
            createReadinessIssue(
                "TRACK_REQUIRED",
                "Add at least one track before publishing.",
                "blocking",
                "tracks",
                `/releases/${releaseWorld.slug}/board#tracks`
            )
        );
    }

    for (const track of tracks) {
        const label = track.title || `Track ${track.trackNumber || ""}`.trim();
        const playback = track.playbackStatus || "locked";
        const visibility =
            track.visibility || (track.isPublic ? "public" : "private");
        const hasAudio = hasText(track.audioUrl);
        const hasPreview = hasText(track.previewAudioUrl);
        const hasOpenDate =
            hasValidDate(track.unlockDate) || hasValidDate(track.dropDate);

        if (hasText(track.title)) {
            completedChecks.push(`TRACK_TITLE:${track._id}`);
        } else {
            blockingIssues.push(
                createReadinessIssue(
                    "TRACK_TITLE_REQUIRED",
                    "Every track needs a title.",
                    "blocking",
                    "title",
                    `/releases/${releaseWorld.slug}/board#tracks`
                )
            );
        }

        if (hasText(track.slug)) {
            completedChecks.push(`TRACK_SLUG:${track._id}`);
        } else {
            blockingIssues.push(
                createReadinessIssue(
                    "TRACK_SLUG_REQUIRED",
                    `${label} needs a URL slug.`,
                    "blocking",
                    "slug",
                    `/releases/${releaseWorld.slug}/board#tracks`
                )
            );
        }

        if (playback === "playable" && !hasAudio) {
            blockingIssues.push(
                createReadinessIssue(
                    "TRACK_AUDIO_REQUIRED",
                    `${label} is playable but has no full audio file.`,
                    "blocking",
                    "audioUrl",
                    `/releases/${releaseWorld.slug}/board#tracks`
                )
            );
        } else if (playback === "playable") {
            completedChecks.push(`TRACK_AUDIO:${track._id}`);
        }

        if (playback === "preview" && !hasPreview) {
            blockingIssues.push(
                createReadinessIssue(
                    "TRACK_PREVIEW_REQUIRED",
                    `${label} is set to Preview but has no preview audio. Full audio alone does not enable listener previews.`,
                    "blocking",
                    "previewAudioUrl",
                    `/releases/${releaseWorld.slug}/board#tracks`
                )
            );
        } else if (playback === "preview") {
            completedChecks.push(`TRACK_PREVIEW:${track._id}`);
        }

        if (playback === "coming-soon" && !hasOpenDate) {
            blockingIssues.push(
                createReadinessIssue(
                    "TRACK_DATE_REQUIRED",
                    `${label} is coming soon but has no drop or unlock date.`,
                    "blocking",
                    "unlockDate",
                    `/releases/${releaseWorld.slug}/board#tracks`
                )
            );
        } else if (playback === "coming-soon") {
            completedChecks.push(`TRACK_OPEN_DATE:${track._id}`);
        }

        if (playback === "locked") {
            warnings.push(
                createReadinessIssue(
                    "TRACK_LOCKED",
                    `${label} is still locked.`,
                    "warning",
                    "playbackStatus",
                    `/releases/${releaseWorld.slug}/board#tracks`
                )
            );
        }

        if (["public", "listed"].includes(visibility)) {
            completedChecks.push(`TRACK_VISIBLE:${track._id}`);
        } else {
            warnings.push(
                createReadinessIssue(
                    "TRACK_PRIVATE",
                    `${label} is private and will not appear publicly.`,
                    "warning",
                    "visibility",
                    `/releases/${releaseWorld.slug}/board#tracks`
                )
            );
        }

        if (track.showInNexus) {
            try {
                const publishedReleaseCandidate = {
                    ...(releaseWorld.toObject
                        ? releaseWorld.toObject()
                        : releaseWorld),
                    visibility: "public",
                    status: "active",
                };

                validateNexusPublication(
                    track,
                    publishedReleaseCandidate
                );

                completedChecks.push(
                    `TRACK_NEXUS_READY:${track._id}`
                );
            } catch (error) {
                const reason =
                    error instanceof Error
                        ? error.message
                        : "Nexus configuration is incomplete.";

                blockingIssues.push(
                    createReadinessIssue(
                        "NEXUS_CONFIGURATION_INVALID",
                        `${label}: ${reason}`,
                        "blocking",
                        "showInNexus",
                        `/releases/${releaseWorld.slug}/board#tracks`
                    )
                );
            }
        }
    }

    if (hasValidDate(releaseWorld.fullDropDate)) {
        completedChecks.push("RELEASE_DATE");
    } else {
        warnings.push(
            createReadinessIssue(
                "RELEASE_DATE_MISSING",
                "No target release date is set.",
                "warning",
                "fullDropDate",
                `/releases/${releaseWorld.slug}/board#portal`
            )
        );
    }

    const total =
        completedChecks.length + blockingIssues.length + warnings.length;
    const score =
        total === 0 ? 0 : Math.round((completedChecks.length / total) * 100);

    return {
        ready: blockingIssues.length === 0,
        score,
        completedChecks,
        blockingIssues,
        warnings,
        profileId: profile?._id || null,
        releaseWorldId: releaseWorld._id,
        trackCount: tracks.length,
        artworkId: artwork?._id || null,
    };
}


async function applyPublishedReleaseState(releaseWorld, userId) {
    const profile = await CreativeProfile.findOne({
        _id: releaseWorld.creativeProfileId,
        ownerId: userId,
    });

    if (!profile) {
        throw new Error(
            "The connected creator profile could not be found."
        );
    }

    profile.isPublic = true;
    await profile.save();

    const coverQuery = releaseWorld.coverAssetId
        ? {
            _id: releaseWorld.coverAssetId,
            ownerId: userId,
            releaseWorldId: releaseWorld._id,
        }
        : {
            ownerId: userId,
            releaseWorldId: releaseWorld._id,
            $or: [{ usage: "cover" }, { kind: "cover" }],
        };

    await ReleaseAsset.findOneAndUpdate(
        coverQuery,
        {
            isPublic: true,
            lastOpenedAt: new Date(),
        },
        releaseWorld.coverAssetId
            ? undefined
            : {
                sort: {
                    updatedAt: -1,
                    createdAt: -1,
                },
            }
    );

    releaseWorld.status = "active";
    releaseWorld.visibility = "public";
    releaseWorld.lastOpenedAt = new Date();

    await releaseWorld.save();
    return releaseWorld;
}

async function applyDroppedReleaseState(releaseWorld, userId) {
    const publishedReleaseWorld = await applyPublishedReleaseState(
        releaseWorld,
        userId
    );

    const profile = await CreativeProfile.findOne({
        _id: publishedReleaseWorld.creativeProfileId,
        ownerId: userId,
    });

    if (!profile) {
        throw new Error(
            "The connected creator profile could not be found."
        );
    }

    // Publishing does not select a featured project or change Nexus editorial state.

    const releaseTracks = await ReleaseTrack.find({
        ownerId: userId,
        releaseWorldId: publishedReleaseWorld._id,
        status: { $ne: "archived" },
        ...publicCatalogFilter,
    }).sort({
        trackNumber: 1,
        createdAt: 1,
    });

    const skippedTrackTitles = [];
    let tracksUpdated = 0;

    for (const track of releaseTracks) {
        const hasFullAudio = Boolean(
            String(track.audioUrl || "").trim()
        );

        if (!hasFullAudio) {
            skippedTrackTitles.push(
                `${track.title} — missing full audio`
            );
            continue;
        }

        track.status = "released";
        track.visibility = "public";
        track.isPublic = true;
        track.playbackStatus = "playable";
        track.lastOpenedAt = new Date();

        await track.save();
        tracksUpdated += 1;
    }

    const tracksSkipped = skippedTrackTitles.length;
    const message =
        tracksSkipped > 0
            ? `${publishedReleaseWorld.title} is live. ${tracksUpdated} track${tracksUpdated === 1 ? "" : "s"} made playable; ${tracksSkipped} skipped.`
            : `${publishedReleaseWorld.title} is live. ${tracksUpdated} track${tracksUpdated === 1 ? "" : "s"} made playable.`;

    return {
        releaseWorld: publishedReleaseWorld,
        tracksUpdated,
        tracksSkipped,
        skippedTrackTitles,
        message,
    };
}

async function getOwnedReleaseWorld(releaseWorldId, userId) {
    return await ReleaseWorld.findOne({
        _id: releaseWorldId,
        ownerId: userId,
    });
}

async function getOwnedReleaseTrack(trackId, userId, releaseWorldId) {
    if (!trackId) return null;

    const query = {
        _id: trackId,
        ownerId: userId,
    };

    if (releaseWorldId) {
        query.releaseWorldId = releaseWorldId;
    }

    return await ReleaseTrack.findOne(query);
}


async function getNextReleaseTrackNumber(userId, releaseWorldId) {
    const lastTrack = await ReleaseTrack.findOne({
        ownerId: userId,
        releaseWorldId,
    })
        .sort({
            trackNumber: -1,
            createdAt: -1,
        })
        .select("trackNumber");

    return Math.max(Number(lastTrack?.trackNumber || 0), 0) + 1;
}

async function attachOwnedCatalogTrackToReleaseWorld(
    trackId,
    releaseWorldId,
    userId
) {
    const [track, releaseWorld] = await Promise.all([
        ReleaseTrack.findOne({
            _id: trackId,
            ownerId: userId,
        }),
        getOwnedReleaseWorld(releaseWorldId, userId),
    ]);

    if (!track) {
        throw new Error("Catalog track not found.");
    }

    if (!releaseWorld) {
        throw new Error("Release world not found.");
    }

    if (releaseWorld.status === "archived") {
        throw new Error(
            "Restore this Release World before adding music to it."
        );
    }

    if (track.releaseWorldId) {
        if (String(track.releaseWorldId) === String(releaseWorld._id)) {
            return track;
        }

        throw new Error(
            "This track already belongs to another Release World. Moving project tracks will use a separate workflow."
        );
    }

    if (
        track.showInNexus ||
        ["in-review", "approved", "published"].includes(
            String(track.nexusReviewStatus || "draft")
        )
    ) {
        throw new Error(
            "This catalog track has active Nexus state and cannot be organized until that state is cleared."
        );
    }

    const existingTrackCount = await ReleaseTrack.countDocuments({
        ownerId: userId,
        releaseWorldId: releaseWorld._id,
    });

    track.releaseWorldId = releaseWorld._id;
    track.trackNumber = await getNextReleaseTrackNumber(
        userId,
        releaseWorld._id
    );
    track.lastOpenedAt = new Date();

    if (existingTrackCount === 0) {
        track.isFocusTrack = true;
        track.isSecondFocus = false;
        releaseWorld.currentFocus = track.title;
    }

    releaseWorld.lastOpenedAt = new Date();

    await track.save();
    await releaseWorld.save();

    return track;
}

async function createUniqueReleaseWorldSlug(title) {
    const base =
        slugifyTitle(title) ||
        `single-${Date.now().toString(36)}`;

    let candidate = base;
    let suffix = 2;

    while (await ReleaseWorld.exists({ slug: candidate })) {
        candidate = `${base}-${suffix}`;
        suffix += 1;
    }

    return candidate;
}

async function getOwnedBoardArtifact(boardArtifactId, userId, releaseWorldId) {
    if (!boardArtifactId) return null;

    const query = {
        _id: boardArtifactId,
        ownerId: userId,
    };

    if (releaseWorldId) {
        query.releaseWorldId = releaseWorldId;
    }

    return await BoardArtifact.findOne(query);
}

async function getPrimaryCreativeProfile(userId) {
    const profiles = await CreativeProfile.find({ ownerId: userId }).sort({
        isFeatured: -1,
        updatedAt: -1,
        createdAt: -1,
    });

    return profiles.find((profile) => profile.isFeatured) || profiles[0] || null;
}

async function getCreatorOnboardingState(user) {
    const accountState = await User.findById(user.id).select(
        "role creatorStatus creatorActivationPolicy"
    );

    if (!accountState) {
        throw new Error("User not found.");
    }

    const profile = await getPrimaryCreativeProfile(user.id);

    const releaseWorld = profile
        ? await ReleaseWorld.findOne({
            ownerId: user.id,
            creativeProfileId: profile._id,
            status: { $ne: "archived" },
        }).sort({
            lastOpenedAt: -1,
            updatedAt: -1,
            createdAt: -1,
        })
        : null;

    const track = releaseWorld
        ? await ReleaseTrack.findOne({
            ownerId: user.id,
            releaseWorldId: releaseWorld._id,
            status: { $ne: "archived" },
        }).sort({
            trackNumber: 1,
            createdAt: 1,
        })
        : null;

    const hasArtwork = Boolean(
        releaseWorld?.coverAssetId ||
        String(releaseWorld?.coverArtUrl || "").trim()
    );

    const steps = [
        {
            id: "artist-profile",
            label: "Create artist identity",
            complete: Boolean(profile),
            href: "/creator/onboarding/profile",
        },
        {
            id: "first-release",
            label: "Create first release world",
            complete: Boolean(releaseWorld),
            href: "/creator/onboarding/release",
        },
        {
            id: "first-track",
            label: "Add first track",
            complete: Boolean(track),
            href: "/creator/onboarding/track",
        },
        {
            id: "release-artwork",
            label: "Add release artwork",
            complete: hasArtwork,
            href: "/creator/onboarding/artwork",
        },
    ];

    const completedSteps = steps
        .filter((step) => step.complete)
        .map((step) => step.id);

    const nextStep = steps.find((step) => !step.complete) || null;
    const isReadyForActivation = steps.every((step) => step.complete);

    let status = "not-started";

    if (completedSteps.length > 0) {
        status = "in-progress";
    }

    if (isReadyForActivation) {
        status =
            accountState.role === "owner" ||
                accountState.role === "admin" ||
                (accountState.role === "creator" &&
                    accountState.creatorStatus === "active")
                ? "complete"
                : "ready";
    }

    return {
        status,
        completedSteps,
        completedCount: completedSteps.length,
        totalSteps: steps.length,
        isReadyForActivation,
        canSelfActivate:
            accountState.role === "creator" &&
            accountState.creatorStatus === "invited" &&
            accountState.creatorActivationPolicy === "self-service",
        nextStepId: nextStep?.id || null,
        nextStepLabel: nextStep?.label || null,
        nextStepHref: nextStep?.href || null,
        profileId: profile?._id || null,
        releaseWorldId: releaseWorld?._id || null,
        releaseWorldSlug: releaseWorld?.slug || null,
        trackId: track?._id || null,
    };
}

async function getFeaturedReleaseWorldForUser(userId) {
    const primaryProfile = await getPrimaryCreativeProfile(userId);

    if (primaryProfile?.featuredReleaseWorldId) {
        const profileFeaturedRelease = await ReleaseWorld.findOne({
            _id: primaryProfile.featuredReleaseWorldId,
            ownerId: userId,
        });

        if (profileFeaturedRelease) return profileFeaturedRelease;
    }

    const flaggedFeaturedRelease = await ReleaseWorld.findOne({
        ownerId: userId,
        isFeatured: true,
    }).sort({
        lastOpenedAt: -1,
        updatedAt: -1,
        createdAt: -1,
    });

    if (flaggedFeaturedRelease) return flaggedFeaturedRelease;

    return await ReleaseWorld.findOne({ ownerId: userId }).sort({
        lastOpenedAt: -1,
        updatedAt: -1,
        createdAt: -1,
    });
}

async function getPublicSpotlightTrack() {
    // Read-only: an explicit empty/invalid selection must not promote another track.
    const config = await NexusEditorialConfig.findOne({ key: "global" });
    const selection = config
        ? (config.featuredTrackId ? { _id: config.featuredTrackId } : null)
        : { nexusRole: "flagship" };
    if (!selection) return null;
    const track = await ReleaseTrack.findOne({
        ...publicCatalogFilter, ...selection, showInNexus: true, nexusReviewStatus: "published", status: { $ne: "archived" },
        $or: [{ visibility: { $in: ["public", "listed"] } }, { visibility: { $exists: false }, isPublic: true }],
    });
    if (!track) return null;
    const world = await ReleaseWorld.findOne({ _id: track.releaseWorldId, ownerId: track.ownerId, visibility: "public", publicCanon: { $ne: false }, status: { $ne: "archived" } });
    return world && await publicProjectCreator(world) ? track : null;
}

async function getPublicFeaturedReleaseWorld() {
    const track = await getPublicSpotlightTrack();
    return track ? await ReleaseWorld.findOne({ _id: track.releaseWorldId, ownerId: track.ownerId, visibility: "public", publicCanon: { $ne: false }, status: { $ne: "archived" } }) : null;
}

async function getFeaturedSignalTrack(query = {}) {
    return await ReleaseTrack.findOne({
        ...query,
        showInNexus: true,
        nexusRole: "flagship",
        status: { $ne: "archived" },
    }).sort({
        lastOpenedAt: -1,
        updatedAt: -1,
        createdAt: -1,
    });
}

async function getTrackArtworkAsset(track, user) {
    if (!track?._id || !track?.releaseWorldId) return null;

    const query = {
        trackId: track._id,
        releaseWorldId: track.releaseWorldId,
        usage: "track-artwork",
    };

    const ownsTrack = Boolean(user?.id && String(track.ownerId) === String(user.id));
    if (!ownsTrack) query.isPublic = true;

    return await ReleaseAsset.findOne(query).sort({
        updatedAt: -1,
        createdAt: -1,
    });
}

async function syncReleaseWorldFocusFromTrack(track, userId) {
    if (!track || !track.releaseWorldId) return;

    const update = {
        lastOpenedAt: new Date(),
    };

    if (track.isFocusTrack) {
        update.currentFocus = track.title;

        await ReleaseTrack.updateMany(
            {
                ownerId: userId,
                releaseWorldId: track.releaseWorldId,
                _id: { $ne: track._id },
            },
            { isFocusTrack: false }
        );
    }

    if (track.isSecondFocus) {
        update.secondFocus = track.title;

        await ReleaseTrack.updateMany(
            {
                ownerId: userId,
                releaseWorldId: track.releaseWorldId,
                _id: { $ne: track._id },
            },
            { isSecondFocus: false }
        );
    }

    if (track.isFocusTrack || track.isSecondFocus) {
        await ReleaseWorld.findOneAndUpdate(
            {
                _id: track.releaseWorldId,
                ownerId: userId,
            },
            update,
            { new: true }
        );
    }
}

async function syncReleaseAssetTargets(asset, userId) {
    if (!asset) return;

    const isCoverAsset =
        asset.usage === "cover" ||
        (asset.kind === "cover" && asset.usage !== "track-artwork");
    const isTrackAudioAsset =
        asset.usage === "track-audio" || asset.kind === "audio";

    if (isCoverAsset) {
        await ReleaseWorld.findOneAndUpdate(
            {
                _id: asset.releaseWorldId,
                ownerId: userId,
            },
            {
                coverArtUrl: asset.url || "",
                coverAssetId: asset._id,
                lastOpenedAt: new Date(),
            },
            { new: true }
        );
    }

    if (isTrackAudioAsset && asset.trackId) {
        await ReleaseTrack.findOneAndUpdate(
            {
                _id: asset.trackId,
                ownerId: userId,
                releaseWorldId: asset.releaseWorldId,
            },
            {
                audioUrl: asset.url || "",
                audioContentHash: null, sourceFileName: null, sourceFileSize: null,
                lastOpenedAt: new Date(),
            },
            { new: true }
        );
    }
}

async function clearReleaseAssetTargets(asset, userId) {
    if (!asset) return;

    const isCoverAsset =
        asset.usage === "cover" ||
        (asset.kind === "cover" && asset.usage !== "track-artwork");
    const isTrackAudioAsset =
        asset.usage === "track-audio" || asset.kind === "audio";

    if (isCoverAsset) {
        await ReleaseWorld.findOneAndUpdate(
            {
                _id: asset.releaseWorldId,
                ownerId: userId,
                coverAssetId: asset._id,
            },
            {
                coverArtUrl: "",
                coverAssetId: null,
                lastOpenedAt: new Date(),
            },
            { new: true }
        );
    }

    if (isTrackAudioAsset && asset.trackId) {
        await ReleaseTrack.findOneAndUpdate(
            {
                _id: asset.trackId,
                ownerId: userId,
                releaseWorldId: asset.releaseWorldId,
                audioUrl: asset.url,
            },
            {
                audioUrl: "",
                audioContentHash: null, sourceFileName: null, sourceFileSize: null,
                lastOpenedAt: new Date(),
            },
            { new: true }
        );
    }
}


function isImageAssetLike({ kind, usage, mimeType = "", fileName = "", url = "" }) {
    const normalizedKind = String(kind || "").toLowerCase();
    const normalizedUsage = String(usage || "").toLowerCase();
    const normalizedMime = String(mimeType || "").toLowerCase();
    const normalizedFile = String(fileName || url || "").toLowerCase();

    const wantsImage =
        normalizedUsage === "cover" ||
        normalizedUsage === "track-artwork" ||
        normalizedKind === "cover";
    if (!wantsImage) return true;

    return (
        normalizedMime.startsWith("image/") ||
        /\.(jpg|jpeg|png|webp|gif|avif|svg)(\?.*)?$/.test(normalizedFile)
    );
}

function isAudioAssetLike({ kind, usage, mimeType = "", fileName = "", url = "" }) {
    const normalizedKind = String(kind || "").toLowerCase();
    const normalizedUsage = String(usage || "").toLowerCase();
    const normalizedMime = String(mimeType || "").toLowerCase();
    const normalizedFile = String(fileName || url || "").toLowerCase();

    const wantsAudio = normalizedUsage === "track-audio" || normalizedKind === "audio";
    if (!wantsAudio) return true;

    return (
        normalizedMime.startsWith("audio/") ||
        /\.(mp3|wav|m4a|aac|flac|ogg|oga|aiff|aif)(\?.*)?$/.test(normalizedFile)
    );
}

function validateReleaseAssetShape(input) {
    const normalizedUsage = String(input.usage || "").toLowerCase();
    const normalizedKind = String(input.kind || "").toLowerCase();

    if (normalizedUsage === "track-artwork" && normalizedKind !== "image") {
        throw new Error("Track artwork assets must use Image kind.");
    }

    if (!isImageAssetLike(input)) {
        throw new Error("Cover and track artwork assets must be image files. Change Usage/Kind or upload an image.");
    }

    if (!isAudioAssetLike(input)) {
        throw new Error("Track audio assets must be audio files. Change Usage/Kind or upload an audio file.");
    }
}

function isVercelBlobUrl(value) {
    if (!value) return false;

    try {
        const hostname = new URL(value).hostname;
        return (
            hostname.endsWith(".blob.vercel-storage.com") ||
            hostname.endsWith(".public.blob.vercel-storage.com")
        );
    } catch {
        return false;
    }
}

async function tryDeleteBlobForAsset(asset) {
    if (!asset?.url) {
        return { deleted: false, reason: "No asset URL." };
    }

    if (!isVercelBlobUrl(asset.url)) {
        return { deleted: false, reason: "Asset URL is not a Vercel Blob URL." };
    }

    const token = process.env.BLOB_READ_WRITE_TOKEN;

    if (!token) {
        console.warn(
            "[deleteReleaseAsset] BLOB_READ_WRITE_TOKEN is not configured on the backend. Mongo asset will be deleted, but Blob cleanup was skipped."
        );
        return { deleted: false, reason: "Missing BLOB_READ_WRITE_TOKEN." };
    }

    try {
        const { del } = await import("@vercel/blob");
        await del(asset.url, { token });
        return { deleted: true, reason: "Deleted from Vercel Blob." };
    } catch (error) {
        console.warn("[deleteReleaseAsset] Blob cleanup failed:", {
            assetId: String(asset._id),
            url: asset.url,
            message: error instanceof Error ? error.message : String(error),
        });

        return { deleted: false, reason: "Blob cleanup failed." };
    }
}

function canAccessTrackAudio(track, user) {
    if (user && String(user.id) === String(track?.ownerId)) return true;
    if (isProtectedTrack(track)) return false;
    if (track?.visibility === "private" || (track?.visibility == null && track?.isPublic === false) || track?.status === "archived") return false;
    const opens = track?.unlockDate || track?.dropDate;
    if (opens && new Date(opens).getTime() > Date.now()) return false;
    if (["locked", "coming-soon"].includes(track?.playbackStatus)) return false;
    const tier = String(track?.accessTier || "public").toLowerCase();
    if (tier === "public") return true;
    if (tier === "signup") return Boolean(user);
    if (tier === "premium") return Boolean(user && ["admin", "owner"].includes(user.role));
    return false;
}

function getTrackAccessGate(track, user) {
    if (canAccessTrackAudio(track, user)) return "open";
    if (String(track?.accessTier || "public") === "public") return "unavailable";
    return String(track?.accessTier || "public") === "premium"
        ? "premium-required"
        : "signup-required";
}

// Opportunity state is private and never uses administrative content grants.
function opportunityText(value, label, max, required = true) {
    const text = String(value || "").trim();
    if ((required && !text) || text.length > max) {
        throw new Error(`${label} ${required ? "is required and " : ""}must be at most ${max} characters.`);
    }
    return text;
}

function opportunityDate(value) {
    if (!value) return null;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new Error("Use a valid follow-up date (YYYY-MM-DD).");
    const date = new Date(`${value}T00:00:00.000Z`);
    if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
        throw new Error("Use a valid follow-up date (YYYY-MM-DD).");
    }
    return value;
}

async function opportunityInput(input, user) {
    if (!["exploring", "interest-expressed", "next-step-agreed"].includes(input.traction)) {
        throw new Error("Choose a valid level of interest.");
    }
    const releaseWorldId = input.releaseWorldId || null;
    if (releaseWorldId && !await getOwnedReleaseWorld(releaseWorldId, user.id)) {
        throw new Error("Release world not found.");
    }
    return {
        title: opportunityText(input.title, "Opportunity", 160),
        desiredOutcome: opportunityText(input.desiredOutcome, "Desired outcome", 500),
        context: opportunityText(input.context, "Context", 5000, false),
        traction: input.traction,
        releaseWorldId,
        nextAction: opportunityText(input.nextAction, "Next action", 500),
        followUpOn: opportunityDate(input.followUpOn),
    };
}

async function currentOpportunity(id, expectedUpdatedAt, user) {
    const record = await Opportunity.findOne({ _id: id, ownerId: user.id });
    if (!record) throw new Error("Opportunity not found.");
    if (record.updatedAt.toISOString() !== expectedUpdatedAt) {
        throw new Error("This opportunity changed. Reload opportunities before saving again.");
    }
    if (record.status !== "open") throw new Error("This opportunity is already closed.");
    return record;
}

async function saveOpportunityChange(record, user, update) {
    // Monotonic timestamps make rapid/retried writes distinguishable, even in one millisecond.
    const updatedAt = new Date(Math.max(Date.now(), record.updatedAt.getTime() + 1));
    const saved = await Opportunity.findOneAndUpdate(
        { _id: record._id, ownerId: user.id, status: "open", updatedAt: record.updatedAt },
        { ...update, $set: { ...update.$set, updatedAt } },
        { new: true, runValidators: true, timestamps: false }
    );
    if (!saved) throw new Error("This opportunity changed. Reload opportunities before saving again.");
    return saved;
}

const publicCreatorUniverse = require('../lib/publicCreatorUniverse').createPublicCreatorUniverse({CreativeProfile,User,ReleaseWorld,ReleaseTrack,ReleaseAsset,CommerceMedia:require('../models/CommerceMedia'),CommerceOffering:require('../models/CommerceOffering'),CommerceProvider:require('../models/CommerceProvider')});
const intelligenceResolvers = require('../lib/intelligenceResolvers')(requireCreator);
module.exports = {
    CreativeProfile: { publicUniverseHref: profile => profile.isPublic ? publicCreatorUniverse.href({ownerId:profile.ownerId,creativeProfileId:profile._id||profile.id}) : null },
    ReleaseWorld: { artistUniverseIncluded: (world,_,{user}) => user?.id && String(user.id)===String(world.ownerId) ? world.artistUniverseIncluded : null, publicCreatorHref: world => publicCreatorUniverse.href(world) },
    AudioFeatureProfile: { generatedAt: profile => new Date(profile.generatedAt).toISOString() },
    HypothesisResponseEvent: { at: event => new Date(event.at).toISOString() },
    SongLyrics: { updatedAt: lyrics => lyrics.updatedAt ? new Date(lyrics.updatedAt).toISOString() : null },
    SongMoment: {
        createdAt: moment => new Date(moment.createdAt).toISOString(),
        updatedAt: moment => new Date(moment.updatedAt).toISOString(),
    },
    HypothesisFeedback: {
        createdAt: record => new Date(record.createdAt).toISOString(),
        updatedAt: record => new Date(record.updatedAt).toISOString(),
    },
    CreativeRealmDecision: { at: event => new Date(event.at).toISOString() },
    ReleaseTrack: {
        artistUniverseIncluded: (track,_,{user}) => user?.id && String(user.id)===String(track.ownerId) ? track.artistUniverseIncluded : null,
        publicCreatorHref: track => publicCreatorUniverse.href(track),
        lyrics: (track, _, { user }) => user?.id && String(user.id) === String(track.ownerId) ? (track.lyrics || { text: '', status: 'DRAFT' }) : null,
        lyricsUpdatedAt: (track, _, { user }) => user?.id && String(user.id) === String(track.ownerId) && track.lyrics?.updatedAt ? new Date(track.lyrics.updatedAt).toISOString() : null,
        songMoments: (track, _, { user }) => user?.id && String(user.id) === String(track.ownerId) ? [...(track.songMoments || [])].sort((a,b)=>a.timeSeconds-b.timeSeconds) : null,
        creatorContext: (track, _, { user }) => user?.id && String(user.id) === String(track.ownerId) ? (track.creatorContext || {}) : null,
        creativeSignals: (track, _, { user }) => user?.id && String(user.id) === String(track.ownerId) ? (track.creativeSignals || []) : null,
        creativeDecisions: (track, _, { user }) => user?.id && String(user.id) === String(track.ownerId) ? (track.creativeDecisions || []) : null,
        catalogTreatment: (track, _, { user }) => canManageCreatorContent(user, track.ownerId) ? (track.catalogTreatment || 'current') : null,
        rightsInfo: (track, _, { user }) => canManageCreatorContent(user, track.ownerId) ? (track.rightsInfo || { sourceType: 'unknown', reviewStatus: 'unknown', documentationRecorded: false }) : null,
        releaseSlug: async (track) => {
            if (!track.releaseWorldId) return null;
            const world = await ReleaseWorld.findOne({ _id: track.releaseWorldId, ownerId: track.ownerId });
            return world?.slug || null;
        },
        artistName: async (track) => {
            if (!track.releaseWorldId) return null;
            const world = await ReleaseWorld.findOne({ _id: track.releaseWorldId, ownerId: track.ownerId });
            if (!world) return null;
            const profile = await CreativeProfile.findOne({ _id: world.creativeProfileId, ownerId: track.ownerId });
            return profile?.artistName || profile?.displayName || null;
        },
        audioContentHash: (track, _, { user }) => user?.id && String(user.id) === String(track.ownerId) ? track.audioContentHash : null,
        sourceFileName: (track, _, { user }) => user?.id && String(user.id) === String(track.ownerId) ? track.sourceFileName : null,
        sourceFileSize: (track, _, { user }) => user?.id && String(user.id) === String(track.ownerId) ? track.sourceFileSize : null,
        audioUrl: (track, _, { user }) => (canAccessTrackAudio(track, user) && (track.playbackStatus !== "preview" || (user && String(user.id) === String(track.ownerId)))) ? (track.audioUrl || "") : null,
        previewAudioUrl: (track, _, { user }) => canAccessTrackAudio(track, user) ? (track.previewAudioUrl || "") : null,
        canAccessAudio: (track, _, { user }) => canAccessTrackAudio(track, user),
        accessGate: (track, _, { user }) => getTrackAccessGate(track, user),
        artworkUrl: async (track, _, { user }) => {
            const asset = await getTrackArtworkAsset(track, user);
            return asset?.url || null;
        },
        releaseCoverArtUrl: async (track) => {
            if (!track?.releaseWorldId) return null;

            const releaseWorld = await ReleaseWorld.findOne({
                _id: track.releaseWorldId,
                ownerId: track.ownerId,
            }).select("coverArtUrl");

            return releaseWorld?.coverArtUrl || null;
        },
    },
    Opportunity: {
        createdAt: (record) => record.createdAt.toISOString(),
        updatedAt: (record) => record.updatedAt.toISOString(),
    },
    OpportunityResult: {
        recordedAt: (result) => result.recordedAt.toISOString(),
    },
    Query: {
        myCreativeExperiments: async (_, args, { user }) => { requireCreator(user); return require("../lib/creativeExperiments").list(user.id); },
        myCreativePaths: async (_, args, { user }) => { requireCreator(user); return (await require("../lib/creativePaths").list(user.id)).map(p=>({...p,id:String(p._id)})); },
        myArtistFeaturedWorldIds: async (_, args, {user}) => { requireCreator(user); return require("../lib/artistFeaturedWorlds").list(User,user.id); },
        myProjectPins: async (_, args, {user}) => { requireCreator(user); return require("../lib/projectPins").list(User,user.id); },
        myIntelligenceHiddenTrackIds: async (_, args, { user }) => { requireCreator(user); return require("../lib/intelligenceCollection").listHidden(user.id); },
        myCreativeDirections: async (_, args, { user }) => { requireCreator(user); return require("../lib/creativeDirection").list(user.id); },
        myAudioProfiles: async (_, args, { user }) => { requireCreator(user); return require("../lib/audioFeatures").list(user.id); },
        songAudioState: async (_, { trackId }, { user }) => { requireCreator(user); return require("../lib/audioFeatures").state(user.id, trackId); },
        songReflection: async (_, { trackId }, { user }) => { requireCreator(user); return require('../lib/songReasoning').get(user.id, trackId); },
        songReasoningSources: intelligenceResolvers.songReasoningSources,
        songLabTrack: intelligenceResolvers.songLabTrack,
        myHypothesisFeedback: intelligenceResolvers.myHypothesisFeedback,
        publicProjects: async (_, { selectedOnly = false, discoveryOnly = false, realmId, includeNonCanon = false }, { user } = {}) => {
            if (includeNonCanon) requireNexusEditorial(user);
            const config = await NexusEditorialConfig.findOne({ key: 'global' });
            const selectedIds = (config?.selectedWorldIds || []).map(String);
            const query = { ...(includeNonCanon || discoveryOnly ? realmEditorial.publicWorld : publicWorldFilter) };
            const discoveries = (config?.realmDiscovery || []).filter(s => realmId == null || s.realmId === realmId);
            if (discoveryOnly) query._id = { $in: discoveries.map(s => s.worldId) };
            if (selectedOnly) query._id = { $in: selectedIds };
            const worlds = await ReleaseWorld.find(query).sort({ updatedAt: -1, _id: 1 });
            const projects = await Promise.all(worlds.map(async world => {
                const profile = await publicProjectCreator(world);
                if (!profile) return null;
                const tracks = await ReleaseTrack.find(projectTrackFilter(world)).sort({ trackNumber: 1, createdAt: 1, _id: 1 });
                return { world, tracks, realmId: discoveryOnly ? discoveries.find(s => String(s.worldId) === String(world._id))?.realmId : projectRealm(tracks), creatorName: profile.artistName,
                    isSelected: selectedIds.includes(String(world._id)) };
            }));
            // Preserve stored selection order; remaining Worlds retain updatedAt/_id order.
            return projects.filter(Boolean).sort((a, b) => {
                const rank = p => p.isSelected ? selectedIds.indexOf(String(p.world._id)) : selectedIds.length;
                return rank(a) - rank(b);
            });
        },
        publicCreatorUniverse: (_, { creatorId }) => publicCreatorUniverse.get(creatorId),
        getShareableTrack: async (_, { id }) => {
            const track = await ReleaseTrack.findOne({ _id: id, ...publicCatalogFilter, status: { $ne: 'archived' }, visibility: { $in: ['public','listed'] } });
            if (!track) return null;
            if (track.releaseWorldId) {
                const world = await ReleaseWorld.findOne({ _id: track.releaseWorldId, ownerId: track.ownerId, visibility: 'public', status: { $ne: 'archived' } });
                if (!world) return null;
            }
            return track;
        },
        // Persisted migration identities are authoritative, including private/archived records.
        // Suppress their shipped registry copies; eligible records return through the live query.
        unavailableRegistryTrackIds: async () => ReleaseTrack.find({
            legacyRegistryId: { $exists: true, $ne: '' },
        }).distinct('legacyRegistryId'),
        myOpportunities: async (_, __, { user }) => {
            requireCreator(user);
            return Opportunity.find({ ownerId: user.id }).sort({ createdAt: -1 });
        },
        hello: () => "Hello Cosmic Tracker 🌙",
        todayMoonPhase: () => {
            const phases = ["New Moon", "First Quarter", "Full Moon", "Last Quarter"];
            return phases[Math.floor(Math.random() * phases.length)];
        },

        // 🌟 Sacred Yes
        getSacredYes: async (_, { date }, { user }) => {
            if (!user) throw new Error("Unauthorized: Please sign in.");
            return await SacredYes.findOne({ userId: user.id, date });
        },

        allSacredYes: async (_, __, { user }) => {
            if (!user) throw new Error("Unauthorized: Please sign in.");
            return await SacredYes.find({ userId: user.id }).sort({ date: -1 });
        },

        // 🪷 Mood Entries
        getMoodEntry: async (_, { date }, { user }) => {
            if (!user) throw new Error("Unauthorized: Please sign in.");
            return await MoodEntry.findOne({ userId: user.id, date });
        },

        allMoodEntries: async (_, __, { user }) => {
            if (!user) throw new Error("Unauthorized: Please sign in.");
            return await MoodEntry.find({ userId: user.id }).sort({ date: -1 });
        },

        // 🧘 Practice Quests
        getDailyQuests: async (_, { date }, { user }) => {
            if (!user) throw new Error("Unauthorized: Please sign in.");
            return await PracticeQuest.find({ userId: user.id, date }).sort({ name: 1 });
        },

        allPracticeQuests: async (_, __, { user }) => {
            if (!user) throw new Error("Unauthorized: Please sign in.");
            return await PracticeQuest.find({ userId: user.id }).sort({ date: -1 });
        },

        // 🔮 Rituals
        allRituals: async (_, __, { user }) => {
            if (!user) throw new Error("Unauthorized: Please sign in.");
            return await Ritual.find({ userId: user.id }).sort({ createdAt: -1 });
        },

        getRitual: async (_, { id }, { user }) => {
            if (!user) throw new Error("Unauthorized: Please sign in.");
            return await Ritual.findOne({ _id: id, userId: user.id });
        },

        // ========================================
        // 🎵 MUSIC MULTIVERSE QUERIES
        // ========================================

        me: async (_, __, { user }) => {
            if (!user) throw new Error("Unauthorized: Please sign in.");
            return await User.findOne({ email: user.email });
        },

        getUserProgress: async (_, __, { user }) => {
            if (!user) throw new Error("Unauthorized: Please sign in.");
            return await User.findOne({ email: user.email });
        },

        getLeaderboard: async (_, { limit = 50 }) => {
            if (!Number.isInteger(limit) || limit < 1) throw new Error("Leaderboard limit must be a positive integer.");
            const users = await User.find()
                .select("_id name image level xp")
                .sort({ level: -1, xp: -1, _id: 1 })
                .limit(Math.min(limit, 100));

            return users.map((user, index) => ({
                rank: index + 1,
                user: { id: String(user._id), name: user.name, image: user.image, level: user.level, xp: user.xp },
            }));
        },

        checkRealmUnlock: async (_, { realmId }, { user }) => {
            if (!user) throw new Error("Unauthorized: Please sign in.");
            const userData = await User.findOne({ email: user.email });
            return userData ? userData.isRealmUnlocked(realmId) : false;
        },

        // ========================================
        // 🛡️ PLATFORM ADMINISTRATION QUERIES
        // ========================================

        platformUsers: async (
            _,
            { role, creatorStatus, search },
            { user }
        ) => {
            requireAdmin(user);

            const query = {};

            if (role) {
                const normalizedRole = normalizePlatformRole(role);

                if (!PLATFORM_ROLES.has(normalizedRole)) {
                    throw new Error(
                        "Invalid platform role. Choose listener, creator, admin, or owner."
                    );
                }

                query.role = normalizedRole;
            }

            if (creatorStatus) {
                const normalizedStatus = normalizeCreatorStatus(creatorStatus);

                if (!CREATOR_STATUSES.has(normalizedStatus)) {
                    throw new Error(
                        "Invalid creator status. Choose none, invited, active, or suspended."
                    );
                }

                query.creatorStatus = normalizedStatus;
            }

            if (search) {
                const normalizedSearch = escapeRegex(String(search).trim());

                if (normalizedSearch) {
                    query.$or = [
                        {
                            name: {
                                $regex: normalizedSearch,
                                $options: "i",
                            },
                        },
                        {
                            email: {
                                $regex: normalizedSearch,
                                $options: "i",
                            },
                        },
                    ];
                }
            }

            return await User.find(query)
                .select(
                    "_id email name image role creatorStatus platformPermissions creatorAccessOwnerIds createdAt updatedAt"
                )
                .sort({ createdAt: -1 });
        },

        platformUser: async (_, { id }, { user }) => {
            requireAdmin(user);

            return await User.findById(id).select(
                "_id email name image role creatorStatus platformPermissions creatorAccessOwnerIds createdAt updatedAt"
            );
        },

        // ========================================
        // 🌱 CREATOR ONBOARDING
        // ========================================

        getCreatorOnboardingProfile: async (_, __, { user }) => {
            requireCreatorOnboarding(user);

            return await getPrimaryCreativeProfile(user.id);
        },

        getCreatorOnboardingRelease: async (_, __, { user }) => {
            requireCreatorOnboarding(user);

            const profile = await getPrimaryCreativeProfile(user.id);

            if (!profile) {
                return null;
            }

            return await ReleaseWorld.findOne({
                ownerId: user.id,
                creativeProfileId: profile._id,
                status: { $ne: "archived" },
            }).sort({
                lastOpenedAt: -1,
                updatedAt: -1,
                createdAt: -1,
            });
        },

        getCreatorOnboardingTrack: async (_, __, { user }) => {
            requireCreatorOnboarding(user);

            const profile = await getPrimaryCreativeProfile(user.id);

            if (!profile) {
                return null;
            }

            const releaseWorld = await ReleaseWorld.findOne({
                ownerId: user.id,
                creativeProfileId: profile._id,
                status: { $ne: "archived" },
            }).sort({
                lastOpenedAt: -1,
                updatedAt: -1,
                createdAt: -1,
            });

            if (!releaseWorld) {
                return null;
            }

            return await ReleaseTrack.findOne({
                ownerId: user.id,
                releaseWorldId: releaseWorld._id,
                status: { $ne: "archived" },
            }).sort({
                trackNumber: 1,
                createdAt: 1,
            });
        },

        getCreatorOnboardingArtwork: async (_, __, { user }) => {
            requireCreatorOnboarding(user);

            const profile = await getPrimaryCreativeProfile(user.id);

            if (!profile) {
                return null;
            }

            const releaseWorld = await ReleaseWorld.findOne({
                ownerId: user.id,
                creativeProfileId: profile._id,
                status: { $ne: "archived" },
            }).sort({
                lastOpenedAt: -1,
                updatedAt: -1,
                createdAt: -1,
            });

            if (!releaseWorld) {
                return null;
            }

            if (releaseWorld.coverAssetId) {
                const coverAsset = await ReleaseAsset.findOne({
                    _id: releaseWorld.coverAssetId,
                    ownerId: user.id,
                    releaseWorldId: releaseWorld._id,
                });

                if (coverAsset) {
                    return coverAsset;
                }
            }

            return await ReleaseAsset.findOne({
                ownerId: user.id,
                releaseWorldId: releaseWorld._id,
                $or: [
                    { usage: "cover" },
                    { kind: "cover" },
                ],
            }).sort({
                updatedAt: -1,
                createdAt: -1,
            });
        },

        getCreatorOnboardingProgress: async (_, __, { user }) => {
            requireCreatorOnboarding(user);
            return getCreatorOnboardingState(user);
        },

        // ========================================
        // 🌌 CREATOR WORLD QUERIES
        // ========================================

        myCreativeProfiles: async (_, __, { user }) => {
            requireCreator(user);

            return await CreativeProfile.find({ ownerId: user.id }).sort({
                updatedAt: -1,
            });
        },

        myReleaseWorlds: async (_, __, { user }) => {
            requireCreator(user);

            return await ReleaseWorld.find({ ownerId: user.id }).sort({
                lastOpenedAt: -1,
                updatedAt: -1,
            });
        },

        myReleaseTracks: async (_, __, { user }) => {
            requireCreator(user);

            // Release tracks are the catalog subset currently attached to a
            // ReleaseWorld. Catalog-only drafts/vault tracks intentionally
            // remain available through myCatalogTracks instead.
            return await ReleaseTrack.find({
                ownerId: user.id,
                releaseWorldId: { $exists: true, $ne: null },
            }).sort({
                updatedAt: -1,
                trackNumber: 1,
                createdAt: 1,
            });
        },

        myCatalogTracks: async (_, __, { user }) => {
            requireCreator(user);

            return await ReleaseTrack.find({ ownerId: user.id }).sort({
                updatedAt: -1,
                createdAt: -1,
            });
        },

        getReleasePublishingReadiness: async (
            _,
            { releaseWorldId },
            { user }
        ) => {
            requireCreator(user);

            const releaseWorld = await getOwnedReleaseWorld(
                releaseWorldId,
                user.id
            );

            if (!releaseWorld) {
                throw new Error("Release world not found.");
            }

            return await evaluateReleasePublishingReadiness(
                releaseWorld,
                user.id
            );
        },

        getMyReleaseWorld: async (_, { id }, { user }) => {
            requireCreator(user);

            const releaseWorld = await ReleaseWorld.findOne({
                _id: id,
                ownerId: user.id,
            });

            if (releaseWorld) {
                releaseWorld.lastOpenedAt = new Date();
                await releaseWorld.save();
            }

            return releaseWorld;
        },

        getMyReleaseWorldBySlug: async (_, { slug }, { user }) => {
            requireCreator(user);

            const releaseWorld = await ReleaseWorld.findOne({
                slug: normalizeSlug(slug),
                ownerId: user.id,
            });

            if (releaseWorld) {
                releaseWorld.lastOpenedAt = new Date();
                await releaseWorld.save();
            }

            return releaseWorld;
        },

        getMyFeaturedReleaseWorld: async (_, __, { user }) => {
            requireCreator(user);

            return await getFeaturedReleaseWorldForUser(user.id);
        },

        getPublicFeaturedReleaseWorld: async () => {
            return await getPublicFeaturedReleaseWorld();
        },

        getPublicReleaseWorldBySlug: async (_, { slug, worldId }) => {

            const query = {
                slug: normalizeSlug(slug),
                visibility: "public",
                status: { $ne: "archived" },
            };
            if (worldId) return await ReleaseWorld.findOne({ ...query, _id: worldId });
            const matches = await ReleaseWorld.find(query).limit(2);
            if (matches.length > 1) {
                throw new Error("This World link is ambiguous. Ask the creator for a new Share Release link.");
            }
            return matches[0] || null;
        },

        nexusEditorialAccess: (_, __, {user}) => {
            requireUser(user);
            return {canReview:canReviewNexus(user),canPublish:canPublishToNexus(user),canPlace:canManageNexusEditorial(user)};
        },
        nexusReviewEvidence: async (_, {trackId}, {user}) => {
            requireNexusReview(user);
            const track=await ReleaseTrack.findById(trackId);
            if (!track || !['in-review','needs-changes','approved','published'].includes(track.nexusReviewStatus)) throw new Error('Submission not found.');
            await requireEditorialSource(track, false);
            // Only creator-published text/process fragments, never private board or attachment URLs.
            const evidence = await BoardArtifact.find({ownerId:track.ownerId,releaseWorldId:track.releaseWorldId,isPublic:true,assetId:null,connectedTrackSlug:{$in:['',track.slug]}})
                .select('title body meta kind eyebrow href connectedTrackSlug isPublic consentFingerprint consentRecordedAt').sort({pageOrder:1,createdAt:1});
            return evidence.filter(collaborationConsent.publicArtifact);
        },
        nexusReviewQueue: async (_, { status }, { user }) => {
            requireNexusReview(user);

            const query = {
                nexusReviewStatus: status || { $in: ["in-review", "needs-changes", "approved", "published"] },
            };

            const tracks = await ReleaseTrack.find(query).sort({
                publicCanon: -1,
                nexusSubmittedAt: -1,
                updatedAt: -1,
            });

            if (tracks.length === 0) return [];

            const releaseIds = [...new Set(tracks.map((track) => String(track.releaseWorldId)))];
            const releases = await ReleaseWorld.find({ _id: { $in: releaseIds } });
            const releaseMap = new Map(releases.map((release) => [String(release._id), release]));

            const profileIds = [...new Set(releases.map((release) => String(release.creativeProfileId)))];
            const profiles = await CreativeProfile.find({ _id: { $in: profileIds } });
            const profileMap = new Map(profiles.map((profile) => [String(profile._id), profile]));

            const releaseTrackCounts = await ReleaseTrack.aggregate([
                { $match: { releaseWorldId: { $in: releases.map((release) => release._id) } } },
                { $group: { _id: "$releaseWorldId", count: { $sum: 1 } } },
            ]);
            const trackCountMap = new Map(
                releaseTrackCounts.map((entry) => [String(entry._id), Number(entry.count || 0)])
            );

            return tracks
                .map((track) => {
                    const releaseWorld = releaseMap.get(String(track.releaseWorldId));
                    if (!releaseWorld || String(releaseWorld.ownerId) !== String(track.ownerId)) return null;

                    return {
                        track,
                        releaseWorld,
                        creativeProfile: String(profileMap.get(String(releaseWorld.creativeProfileId))?.ownerId) === String(track.ownerId) ? profileMap.get(String(releaseWorld.creativeProfileId)) : null,
                        releaseTrackCount: trackCountMap.get(String(track.releaseWorldId)) || 0,
                    };
                })
                .filter(Boolean);
        },

        // Both assessment and anonymous verification reuse public filtering without scheduling writes.
        publicEditorialDelivery: async (_, { realmId }) => {
            if (realmId != null && !realmEditorial.REALMS.includes(realmId)) throw new Error('Choose a valid Realm.');
            const read = args => module.exports.Query.getPublicNexusTracks(null, args, {}, EDITORIAL_READ_ONLY);
            const [soundtrack, sampler, nexus, discovery, worlds, spotlight] = await Promise.all([
                read({realmId}), read({realmId,samplerOnly:true}), read({realmId,nexusOnly:true}),
                module.exports.Query.publicProjects(null,{discoveryOnly:true,realmId},{}),
                module.exports.Query.publicProjects(null,{selectedOnly:true},{}), getPublicSpotlightTrack()
            ]);
            return { checkedAt: new Date().toISOString(), soundtrackIds: soundtrack.map(t=>String(t._id)),
                samplerIds: sampler.map(t=>String(t._id)), nexusIds: nexus.map(t=>String(t._id)),
                discoveryIds: discovery.map(p=>String(p.world._id)), worldIds: worlds.map(p=>String(p.world._id)),
                spotlightId: spotlight ? String(spotlight._id) : null };
        },
        editorialStudioAssessment: async (_, { trackIds = [], worldIds = [], proposedRealmId }, { user }) => {
            requireNexusReview(user);
            if (worldIds.length) requireNexusEditorial(user);
            if (trackIds.length + worldIds.length > 500) throw new Error('Assess at most 500 references at once.');
            if (proposedRealmId != null && (!realmEditorial.REALMS.includes(proposedRealmId) || trackIds.length !== 1)) throw new Error('Choose one submission and a valid Realm.');
            const config = await NexusEditorialConfig.findOne({key:'global'});
            const caps = {canReview:canReviewNexus(user),canPublish:canPublishToNexus(user),canPlace:canManageNexusEditorial(user)};
            const tracks = await ReleaseTrack.find({_id:{$in:trackIds},nexusReviewStatus:{$in:['in-review','needs-changes','approved','published']}});
            const [publicMain, publicNexus] = await Promise.all([module.exports.Query.getPublicNexusTracks(null,{}, {},EDITORIAL_READ_ONLY),module.exports.Query.getPublicNexusTracks(null,{nexusOnly:true}, {},EDITORIAL_READ_ONLY)]);
            const {assessEditorial} = require('../lib/editorialAssessment');
            const results = [];
            for (const id of trackIds) {
                const stored = tracks.find(t=>String(t._id)===String(id));
                const track = stored ? getNexusPublicationCandidate(stored, proposedRealmId == null ? {} : {realmId:proposedRealmId}) : null;
                const world = track && await ReleaseWorld.findOne({_id:track.releaseWorldId,ownerId:track.ownerId});
                let sourceProblem=null, publicationProblem=null;
                if (track) {
                    if (!world || world.visibility!=='public' || world.status==='archived') sourceProblem='Parent World is not publicly eligible.';
                    else if (!await publicProjectCreator(world)) sourceProblem='Creator account or profile is not eligible for public discovery.';
                    else if (!['public','listed'].includes(track.visibility)||track.status==='archived'||isProtectedTrack(track)) sourceProblem='Track is private, protected or archived.';
                    try { validateNexusPublication(getNexusPublicationCandidate(track,{showInNexus:true}),world); }
                    catch(error) { publicationProblem=error.message; }
                }
                // No unrelated private track metadata is returned for arbitrary IDs.
                const assessment=await assessEditorial({track,world:track?world:null,known:id,capabilities:caps,sourceProblem,publicationProblem,
                    anonymousPlayable:Boolean(track&&canAccessTrackAudio(track,null)&&(track.playbackStatus==='preview'?track.previewAudioUrl:track.audioUrl||track.previewAudioUrl)),
                    publicSource:publicMain.some(t=>String(t._id)===String(id)),config});
                results.push({...assessment,kind:'track',publicSoundtrack:publicMain.some(t=>String(t._id)===String(id)),publicNexus:publicNexus.some(t=>String(t._id)===String(id)),anonymousPlayable:Boolean(track&&canAccessTrackAudio(track,null)&&(track.playbackStatus==='preview'?track.previewAudioUrl:track.audioUrl||track.previewAudioUrl))});
            }
            for (const id of worldIds) {
                const world=await ReleaseWorld.findOne({_id:id,visibility:'public',status:{$ne:'archived'}});
                const sourceProblem=world && await publicProjectCreator(world) ? null : 'World, creator or profile is not publicly eligible.';
                const assessment=await assessEditorial({world,known:id,capabilities:caps,sourceProblem,config});
                results.push({...assessment,kind:'world'});
            }
            return results;
        },
        // Studio reads must never initialize or repair editorial configuration.
        editorialStudioConfig: async (_, __, { user }) => {
            requireNexusReview(user);
            return NexusEditorialConfig.findOne({ key: "global" });
        },

        nexusEditorialConfig: async (_, __, { user }) => {
            requireNexusReview(user);
            return await getOrCreateNexusEditorialConfig();
        },

        nexusPublishedSignals: async (_, { realmId }, { user }) => {
            requireNexusEditorial(user);
            const query = {
                showInNexus: true,
                nexusReviewStatus: "published",
                realmId: { $ne: null },
                status: { $ne: "archived" },
            };
            if (realmId !== undefined && realmId !== null) query.realmId = Number(realmId);

            const tracks = await ReleaseTrack.find(query).sort({ realmId: 1, nexusSortOrder: 1, trackNumber: 1, createdAt: 1 });
            if (!tracks.length) return [];

            const releaseIds = [...new Set(tracks.map((track) => String(track.releaseWorldId)))];
            const releases = await ReleaseWorld.find({ _id: { $in: releaseIds } });
            const releaseMap = new Map(releases.map((release) => [String(release._id), release]));
            const profileIds = [...new Set(releases.map((release) => String(release.creativeProfileId)))];
            const profiles = await CreativeProfile.find({ _id: { $in: profileIds } });
            const profileMap = new Map(profiles.map((profile) => [String(profile._id), profile]));

            return tracks.map((track) => {
                const releaseWorld = releaseMap.get(String(track.releaseWorldId));
                if (!releaseWorld) return null;
                return {
                    track,
                    releaseWorld,
                    creativeProfile: String(profileMap.get(String(releaseWorld.creativeProfileId))?.ownerId) === String(track.ownerId) ? profileMap.get(String(releaseWorld.creativeProfileId)) : null,
                    releaseTrackCount: 0,
                };
            }).filter(Boolean);
        },

        myMusicCollections: async (_, { includeInactive = false }, { user }) => {
            requireCreator(user);
            const query = { ownerId: user.id };
            if (!includeInactive) query.isActive = true;
            return await MusicCollection.find(query).sort({ sortOrder: 1, createdAt: 1 });
        },

        getReleaseTracks: async (_, { releaseWorldId }, { user }) => {
            requireCreator(user);

            const releaseWorld = await getOwnedReleaseWorld(releaseWorldId, user.id);

            if (!releaseWorld) {
                throw new Error("Release world not found.");
            }

            return await ReleaseTrack.find({
                ownerId: user.id,
                releaseWorldId,
            }).sort({
                trackNumber: 1,
                createdAt: 1,
            });
        },

        getPublicReleaseTracks: async (_, { releaseWorldId }) => {
            const releaseWorld = await ReleaseWorld.findOne({
                _id: releaseWorldId,
                visibility: "public",
                status: { $ne: "archived" },
            });

            if (!releaseWorld) {
                return [];
            }

            return await ReleaseTrack.find({
                ownerId: releaseWorld.ownerId,
                releaseWorldId,
                status: { $ne: "archived" },
                ...publicCatalogFilter,
                $or: [
                    { visibility: { $in: ["public", "listed"] } },
                    { visibility: { $exists: false }, isPublic: true },
                ],
            }).sort({
                trackNumber: 1,
                createdAt: 1,
            });
        },

        getPublicNexusTracks: async (_, { realmId, nexusOnly = false, samplerOnly = false }, _context, executionMode) => {
            if (nexusOnly && samplerOnly) throw new Error("Choose one editorial source.");

            const publicWorlds = await ReleaseWorld.find({
                visibility: "public", status: { $ne: "archived" },
            }).select('_id ownerId');

            // Public catalog access is distinct from creator Canon and Nexus editorial selection.
            const query = {
                realmId: { $ne: null },
                status: { $ne: "archived" },
                ...publicCatalogFilter,
                ...(nexusOnly ? { showInNexus: true, nexusReviewStatus: "published" } : {}),
                playbackStatus: { $in: ["preview", "playable", "coming-soon"] },
                $and: [
                    { $or: [{ releaseWorldId: null }, ...publicWorlds.map(world => ({
                        releaseWorldId: world._id, ownerId: world.ownerId,
                    }))] },
                    { $or: [
                        { visibility: { $in: ["public", "listed"] } },
                        { visibility: { $exists: false }, isPublic: true },
                    ] },
                    { $or: [
                        { audioUrl: { $exists: true, $ne: "" } },
                        { previewAudioUrl: { $exists: true, $ne: "" } },
                        { playbackStatus: "coming-soon" },
                    ] },
                ],
            };

            if (realmId !== undefined && realmId !== null) {
                query.realmId = Number(realmId);
            }

            const config = nexusOnly ? null : await NexusEditorialConfig.findOne({key:'global'});
            if (!nexusOnly) { query._id = { $nin: config?.soundtrackWithdrawnTrackIds || [] }; query.nexusReviewStatus = {$in:['approved','published']}; }
            if (!nexusOnly) query.$and.push({ $or: [
                ...(config?.realmSoundtracks?.length ? config.realmSoundtracks.map(s=>({_id:s.trackId,releaseWorldId:s.worldId,realmId:s.realmId})) : [{_id:{$in:[]}}]),
            ] });
            const tracks = await ReleaseTrack.find(query).sort({
                publicCanon: -1,
                realmId: 1,
                nexusSortOrder: 1,
                trackNumber: 1,
                createdAt: 1,
            });
            const eligible = await Promise.all(tracks.map(async track => await User.exists({_id:track.ownerId,...realmEditorial.ownerEligibility}) ? track : null));
            const result=eligible.filter(Boolean);
            if (!samplerOnly) return result;
            const ids=require('../lib/realmSampler').samplerIds(config,realmId);
            return ids.map(id=>result.find(t=>String(t._id)===id)).filter(t=>t&&canAccessTrackAudio(t,null)&&Boolean(t.playbackStatus==='preview'?t.previewAudioUrl:t.audioUrl||t.previewAudioUrl));
        },

        getMyFeaturedSignal: async (_, __, { user }) => {
            requireCreator(user);
            return await getFeaturedSignalTrack({ ownerId: user.id });
        },

        getPublicFeaturedSignal: async () => {
            return await getPublicSpotlightTrack();
        },

        getReleaseTrack: async (_, { id }, { user }) => {
            requireCreator(user);

            const track = await ReleaseTrack.findOne({
                _id: id,
                ownerId: user.id,
            });

            if (track) {
                track.lastOpenedAt = new Date();
                await track.save();
            }

            return track;
        },

        getReleaseAssets: async (_, { releaseWorldId }, { user }) => {
            requireCreator(user);

            const releaseWorld = await getOwnedReleaseWorld(releaseWorldId, user.id);

            if (!releaseWorld) {
                throw new Error("Release world not found.");
            }

            return await ReleaseAsset.find({
                ownerId: user.id,
                releaseWorldId,
            }).sort({
                usage: 1,
                createdAt: -1,
            });
        },

        getReleaseAsset: async (_, { id }, { user }) => {
            requireCreator(user);

            const asset = await ReleaseAsset.findOne({
                _id: id,
                ownerId: user.id,
            });

            if (asset) {
                asset.lastOpenedAt = new Date();
                await asset.save();
            }

            return asset;
        },

        getBoardArtifacts: async (_, { releaseWorldId }, { user }) => {
            requireCreator(user);

            const releaseWorld = await getOwnedReleaseWorld(releaseWorldId, user.id);

            if (!releaseWorld) {
                throw new Error("Release world not found.");
            }

            return await BoardArtifact.find({
                ownerId: user.id,
                releaseWorldId,
            }).sort({
                pageOrder: 1,
                createdAt: 1,
            });
        },

        getPublicBoardArtifacts: async (_, { releaseWorldId }) => {
            const releaseWorld = await ReleaseWorld.findOne({
                _id: releaseWorldId,
                visibility: "public",
                status: { $ne: "archived" },
            });

            if (!releaseWorld) {
                return [];
            }

            const protectedTracks = await ReleaseTrack.find({ ownerId: releaseWorld.ownerId, releaseWorldId, catalogTreatment: { $in: ['vault', 'test'] } }).select('slug');
            const artifacts = await BoardArtifact.find({
                connectedTrackSlug: { $nin: protectedTracks.map(track => track.slug).filter(Boolean) },
                ownerId: releaseWorld.ownerId,
                releaseWorldId,
                isPublic: true,
            }).sort({
                pageSection: 1,
                pageOrder: 1,
                createdAt: 1,
            });
            return artifacts.filter(collaborationConsent.publicArtifact);
        },
    },

    Mutation: {
        saveCreativeExperiment: async (_, { input }, { user }) => { requireCreator(user); return require("../lib/creativeExperiments").save(user.id, input); },
        deleteCreativeExperiment: async (_, { id }, { user }) => { requireCreator(user); return require("../lib/creativeExperiments").remove(user.id, id); },
        saveCreativePath: async (_, { input }, { user }) => { requireCreator(user); return (await require("../lib/creativePaths").save(user.id,input)).map(p=>({...p,id:String(p._id)})); },
        removeCreativePath: async (_, { id }, { user }) => { requireCreator(user); return (await require("../lib/creativePaths").remove(user.id,id)).map(p=>({...p,id:String(p._id)})); },
        setMyArtistFeaturedWorldIds: async (_, {ids,expectedIds}, {user}) => { requireCreator(user); return require("../lib/artistFeaturedWorlds").save(User,ReleaseWorld,user.id,ids,expectedIds); },
        setMyProjectPins: async (_, {ids,expectedIds}, {user}) => { requireCreator(user); return require("../lib/projectPins").save(User,ReleaseWorld,user.id,ids,expectedIds); },
        setIntelligenceInclusion: async (_, { trackId, included }, { user }) => { requireCreator(user); return require("../lib/intelligenceCollection").setIncluded(user.id, { trackId, included }); },
        saveCreativeDirection: async (_, { input }, { user }) => { requireCreator(user); return require("../lib/creativeDirection").save(user.id, input); },
        resetCreativeDirections: async (_, args, { user }) => { requireCreator(user); return require("../lib/creativeDirection").reset(user.id); },
        saveSongAudioMeasurements: async (_, { trackId, sourceIdentity, input }, { user }) => { requireCreator(user); return require("../lib/audioFeatures").save(user.id, trackId, sourceIdentity, input); },
        reflectOnSong: async (_, { trackId, expectedInputHash }, { user }) => { requireCreator(user); return require('../lib/songReasoning').reflect(user.id, trackId, expectedInputHash); },
        saveSongLyrics: intelligenceResolvers.saveSongLyrics,
        saveSongMoment: intelligenceResolvers.saveSongMoment,
        deleteSongMoment: intelligenceResolvers.deleteSongMoment,
        saveSongContext: intelligenceResolvers.saveSongContext,
        respondToHypothesis: intelligenceResolvers.respondToHypothesis,
        curatePublicTrack: async (_, { id, expectedUpdatedAt, choice, confirmImpact }, { user }) => {
            requireCreator(user);
            const track = await ReleaseTrack.findOne({ _id: id, ownerId: user.id });
            if (!track) throw new Error('Track not found.');
            const expected = new Date(/^\d+$/.test(expectedUpdatedAt) ? Number(expectedUpdatedAt) : expectedUpdatedAt);
            if (!Number.isFinite(expected.getTime()) || expected.getTime() !== new Date(track.updatedAt).getTime()) throw new Error('This track changed. Reload Library before saving.');
            if (!confirmImpact) throw new Error('Confirm the public exposure change first.');
            const update = curationUpdate(track, choice);
            const saved = await ReleaseTrack.findOneAndUpdate({ _id: id, ownerId: user.id, updatedAt: track.updatedAt }, { $set: update }, { new: true, runValidators: true });
            if (!saved) throw new Error('This track changed. Reload Library before saving.');
            if (choice !== 'canon') await removeTrackFromNexusEditorialConfig(track._id, user.id);
            return saved;
        },
        curatePublicWorld: async (_, { id, expectedUpdatedAt, selected }, { user }) => {
            requireCreator(user);
            const expected = new Date(/^\d+$/.test(expectedUpdatedAt) ? Number(expectedUpdatedAt) : expectedUpdatedAt);
            if (!Number.isFinite(expected.getTime())) throw new Error('Reload Library before saving.');
            const saved = await ReleaseWorld.findOneAndUpdate({ _id: id, ownerId: user.id, updatedAt: expected }, { $set: { publicCanon: selected } }, { new: true, runValidators: true });
            if (!saved) throw new Error('Release changed or was not found. Reload Library.');
            return saved;
        },
        updateTrackVault: async (_, { id, expectedUpdatedAt, input }, { user }) => {
            requireCreator(user);
            const track = await ReleaseTrack.findOne({ _id: id, ownerId: user.id });
            if (!track) throw new Error('Track not found.');
            const expected = new Date(/^\d+$/.test(expectedUpdatedAt) ? Number(expectedUpdatedAt) : expectedUpdatedAt);
            if (!Number.isFinite(expected.getTime()) || expected.getTime() !== new Date(track.updatedAt).getTime()) throw new Error('This track changed. Reload Library before saving.');
            const update = {};
            if (input.catalogTreatment != null) {
                if (!catalogTreatments.includes(input.catalogTreatment)) throw new Error('Invalid catalog treatment.');
                update.catalogTreatment = input.catalogTreatment;
            }
            if (input.rightsInfo != null) update.rightsInfo = rightsInput(input.rightsInfo);
            if (input.archive === true) update.status = 'archived';
            const protect = isProtectedTrack({ catalogTreatment: update.catalogTreatment ?? track.catalogTreatment }) || input.archive === true;
            if (protect) Object.assign(update, { publicCanon: false, visibility: 'private', isPublic: false, showInNexus: false, nexusReviewStatus: 'draft' });
            const saved = await ReleaseTrack.findOneAndUpdate({ _id: id, ownerId: user.id, updatedAt: track.updatedAt }, { $set: update }, { new: true, runValidators: true });
            if (!saved) throw new Error('This track changed. Reload Library before saving.');
            if (protect) await removeTrackFromNexusEditorialConfig(track._id, user.id);
            return saved;
        },
        createOpportunity: async (_, { input }, { user }) => {
            requireCreator(user);
            return Opportunity.create({ ...await opportunityInput(input, user), ownerId: user.id });
        },
        updateOpportunity: async (_, { id, input, expectedUpdatedAt }, { user }) => {
            requireCreator(user);
            const record = await currentOpportunity(id, expectedUpdatedAt, user);
            return saveOpportunityChange(record, user, { $set: await opportunityInput(input, user) });
        },
        recordOpportunityResult: async (_, { id, input, expectedUpdatedAt }, { user }) => {
            requireCreator(user);
            const record = await currentOpportunity(id, expectedUpdatedAt, user);
            const statuses = {
                "action-completed": "open",
                "outcome-achieved": "achieved",
                "closed-without-outcome": "closed",
            };
            if (!Object.prototype.hasOwnProperty.call(statuses, input.classification)) {
                throw new Error("Choose a valid result.");
            }
            const status = statuses[input.classification];
            const note = opportunityText(input.note, "Result", 5000);
            const nextAction = status === "open" ? opportunityText(input.nextAction, "Next action", 500) : "";
            const followUpOn = status === "open" ? opportunityDate(input.followUpOn) : null;
            return saveOpportunityChange(record, user, {
                $set: { status, nextAction, followUpOn },
                $push: { results: { action: record.nextAction, note, classification: input.classification, recordedAt: new Date() } },
            });
        },
        // 🌟 Sacred Yes
        addSacredYes: async (_, { text, date }, { user }) => {
            if (!user) throw new Error("Unauthorized: Please sign in.");
            return await SacredYes.create({ userId: user.id, text, date });
        },

        updateSacredYes: async (_, { id, text }, { user }) => {
            if (!user) throw new Error("Unauthorized: Please sign in.");
            return await SacredYes.findOneAndUpdate(
                { _id: id, userId: user.id },
                { text },
                { new: true }
            );
        },

        deleteSacredYes: async (_, { id }, { user }) => {
            if (!user) throw new Error("Unauthorized: Please sign in.");
            return await SacredYes.findOneAndDelete({ _id: id, userId: user.id });
        },

        // 🪷 Mood Entries
        addMoodEntry: async (_, { mood, note, date }, { user }) => {
            if (!user) throw new Error("Unauthorized: Please sign in.");
            return await MoodEntry.create({ userId: user.id, mood, note, date });
        },

        updateMoodEntry: async (_, { id, mood, note }, { user }) => {
            if (!user) throw new Error("Unauthorized: Please sign in.");
            return await MoodEntry.findOneAndUpdate(
                { _id: id, userId: user.id },
                { mood, note },
                { new: true }
            );
        },

        deleteMoodEntry: async (_, { id }, { user }) => {
            if (!user) throw new Error("Unauthorized: Please sign in.");
            return await MoodEntry.findOneAndDelete({ _id: id, userId: user.id });
        },

        // 🧘 Practice Quests
        addPracticeQuest: async (_, { name, description, repetitions, date, ritualId }, { user }) => {
            if (!user) throw new Error("Unauthorized: Please sign in.");

            return await PracticeQuest.create({
                userId: user.id,
                name,
                description,
                repetitions,
                date,
                ritualId: ritualId || null,
            });
        },

        updatePracticeQuest: async (_, { id, name, description, repetitions, ritualId }, { user }) => {
            if (!user) throw new Error("Unauthorized: Please sign in.");

            const update = {};
            if (name !== undefined) update.name = name;
            if (description !== undefined) update.description = description;
            if (repetitions !== undefined) update.repetitions = repetitions;
            if (ritualId !== undefined) update.ritualId = ritualId;

            return await PracticeQuest.findOneAndUpdate(
                { _id: id, userId: user.id },
                update,
                { new: true }
            );
        },

        updatePracticeQuestProgress: async (_, { id, completedReps }, { user }) => {
            if (!user) throw new Error("Unauthorized: Please sign in.");

            const quest = await PracticeQuest.findOneAndUpdate(
                { _id: id, userId: user.id },
                { completedReps },
                { new: true }
            );

            if (quest) {
                quest.completed = completedReps >= quest.repetitions;
                await quest.save();
            }

            return quest;
        },

        markPracticeQuestComplete: async (_, { id }, { user }) => {
            if (!user) throw new Error("Unauthorized: Please sign in.");

            return await PracticeQuest.findOneAndUpdate(
                { _id: id, userId: user.id },
                { completed: true },
                { new: true }
            );
        },

        deletePracticeQuest: async (_, { id }, { user }) => {
            if (!user) throw new Error("Unauthorized: Please sign in.");
            return await PracticeQuest.findOneAndDelete({ _id: id, userId: user.id });
        },

        // 🔮 Ritual Mutations
        addRitual: async (_, { title, description }, { user }) => {
            if (!user) throw new Error("Unauthorized: Please sign in to add a ritual.");

            return await Ritual.create({
                userId: user.id,
                title,
                description,
            });
        },

        updateRitual: async (_, { id, title, description }, { user }) => {
            if (!user) throw new Error("Unauthorized: Please sign in to update a ritual.");

            return await Ritual.findOneAndUpdate(
                { _id: id, userId: user.id },
                { title, description },
                { new: true }
            );
        },

        deleteRitual: async (_, { id }, { user }) => {
            if (!user) throw new Error("Unauthorized: Please sign in to delete a ritual.");

            return await Ritual.findOneAndDelete({
                _id: id,
                userId: user.id,
            });
        },

        // ========================================
        // 🎵 MUSIC MULTIVERSE MUTATIONS
        // ========================================

        startTrial: async (_, { realmId, trialId, trialName }, { user }) => {
            if (!user) throw new Error("Unauthorized: Please sign in.");

            const userData = await User.findOne({ email: user.email });
            if (!userData) throw new Error("User not found.");

            const existingTrial = userData.completedTrials.find(
                (t) => t.realmId === realmId && t.trialId === trialId
            );

            if (existingTrial) return userData;

            userData.completedTrials.push({
                realmId,
                trialId,
                trialName,
                stepsCompleted: 0,
                totalSteps: 3,
                isComplete: false,
            });

            await userData.save();
            return userData;
        },

        completeTrialStep: async (_, { realmId, trialId }, { user }) => {
            if (!user) throw new Error("Unauthorized: Please sign in.");

            const userData = await User.findOne({ email: user.email });
            if (!userData) throw new Error("User not found.");

            const trial = userData.completedTrials.find(
                (t) => t.realmId === realmId && t.trialId === trialId
            );

            if (!trial) throw new Error("Trial not found. Start it first.");

            if (trial.isComplete) {
                return {
                    user: userData,
                    xpGained: 0,
                    leveledUp: false,
                    newLevel: userData.level,
                    message: "Trial already completed!",
                };
            }

            trial.stepsCompleted += 1;

            let xpGained = 50;
            let message = `+${xpGained} XP! Step ${trial.stepsCompleted}/${trial.totalSteps} complete!`;

            if (trial.stepsCompleted >= trial.totalSteps) {
                trial.isComplete = true;
                trial.completedAt = new Date();
                xpGained += 100;
                message = `🎉 Trial complete! +${xpGained} XP!`;
            }

            trial.xpEarned = (trial.xpEarned || 0) + xpGained;

            const { leveledUp, newLevel } = userData.awardXP(xpGained);

            await userData.save();

            if (leveledUp) {
                message += ` 🔥 LEVEL UP! You're now Level ${newLevel}!`;
            }

            return {
                user: userData,
                xpGained,
                leveledUp,
                newLevel,
                message,
            };
        },

        visitLocation: async (_, { realmId, locationId, locationName }, { user }) => {
            if (!user) throw new Error("Unauthorized: Please sign in.");

            const userData = await User.findOne({ email: user.email });
            if (!userData) throw new Error("User not found.");

            const alreadyVisited = userData.visitedLocations.find(
                (loc) => loc.realmId === realmId && loc.locationId === locationId
            );

            if (alreadyVisited) {
                return {
                    user: userData,
                    xpGained: 0,
                    leveledUp: false,
                    newLevel: userData.level,
                    message: "Already explored this location!",
                };
            }

            const xpGained = 25;

            userData.visitedLocations.push({
                realmId,
                locationId,
                locationName,
                visitedAt: new Date(),
                xpEarned: xpGained,
            });

            const { leveledUp, newLevel } = userData.awardXP(xpGained);

            await userData.save();

            let message = `Explored ${locationName}! +${xpGained} XP`;
            if (leveledUp) message += ` 🔥 LEVEL UP to ${newLevel}!`;

            return {
                user: userData,
                xpGained,
                leveledUp,
                newLevel,
                message,
            };
        },

        logMusicListen: async (_, { realmId, trackTitle, duration }, { user }) => {
            if (!user) throw new Error("Unauthorized: Please sign in.");

            const userData = await User.findOne({ email: user.email });
            if (!userData) throw new Error("User not found.");

            let trackRecord = userData.musicStats.tracksListened.find(
                (t) => t.realmId === realmId && t.trackTitle === trackTitle
            );

            let xpGained = 0;
            let isFirstListen = false;

            if (!trackRecord) {
                isFirstListen = true;
                xpGained = 50;

                userData.musicStats.tracksListened.push({
                    realmId,
                    trackTitle,
                    artist: "Cosmic 888",
                    listenCount: 1,
                    totalListenTime: duration,
                    firstListenedAt: new Date(),
                    lastListenedAt: new Date(),
                    xpEarned: xpGained,
                });
            } else {
                xpGained = 30;
                trackRecord.listenCount += 1;
                trackRecord.totalListenTime += duration;
                trackRecord.lastListenedAt = new Date();
                trackRecord.xpEarned += xpGained;
            }

            userData.musicStats.totalListeningTime += duration;

            const { leveledUp, newLevel } = userData.awardXP(xpGained);

            await userData.save();

            let message = isFirstListen
                ? `🎵 First listen to "${trackTitle}"! +${xpGained} XP!`
                : `🎵 +${xpGained} XP for vibing to "${trackTitle}"!`;

            if (leveledUp) message += ` 🔥 LEVEL UP to ${newLevel}!`;

            return {
                user: userData,
                xpGained,
                leveledUp,
                newLevel,
                message,
            };
        },

        unlockRealm: async (_, { realmId }, { user }) => {
            if (!user) throw new Error("Unauthorized: Please sign in.");

            const userData = await User.findOne({ email: user.email });
            if (!userData) throw new Error("User not found.");

            const wasUnlocked = userData.unlockRealm(realmId);

            if (wasUnlocked) {
                userData.awardXP(200);
                await userData.save();
            }

            return userData;
        },

        setCurrentRealm: async (_, { realmId }, { user }) => {
            if (!user) throw new Error("Unauthorized: Please sign in.");

            const userData = await User.findOne({ email: user.email });
            if (!userData) throw new Error("User not found.");

            if (!userData.isRealmUnlocked(realmId)) {
                throw new Error("Realm not unlocked yet!");
            }

            userData.currentRealm = realmId;

            await userData.save();
            return userData;
        },

        logDailyLogin: async (_, __, { user }) => {
            if (!user) throw new Error("Unauthorized: Please sign in.");

            const userData = await User.findOne({ email: user.email });
            if (!userData) throw new Error("User not found.");

            const today = new Date().toDateString();
            const lastLogin = userData.streaks.lastLoginDate
                ? new Date(userData.streaks.lastLoginDate).toDateString()
                : null;

            if (lastLogin === today) {
                return {
                    user: userData,
                    xpGained: 0,
                    leveledUp: false,
                    newLevel: userData.level,
                    message: "Already logged in today!",
                };
            }

            const yesterday = new Date();
            yesterday.setDate(yesterday.getDate() - 1);
            const yesterdayStr = yesterday.toDateString();

            if (lastLogin === yesterdayStr) {
                userData.streaks.currentStreak += 1;
            } else {
                userData.streaks.currentStreak = 1;
            }

            if (userData.streaks.currentStreak > userData.streaks.longestStreak) {
                userData.streaks.longestStreak = userData.streaks.currentStreak;
            }

            userData.streaks.lastLoginDate = new Date();
            userData.streaks.totalLogins += 1;

            const bonusXP = Math.min(userData.streaks.currentStreak * 5, 50);
            const xpGained = 10 + bonusXP;

            const { leveledUp, newLevel } = userData.awardXP(xpGained);

            await userData.save();

            let message = `Daily login! +${xpGained} XP! 🔥 ${userData.streaks.currentStreak} day streak!`;
            if (leveledUp) message += ` 🎉 LEVEL UP to ${newLevel}!`;

            return {
                user: userData,
                xpGained,
                leveledUp,
                newLevel,
                message,
            };
        },

        // ========================================
        // 🌱 CREATOR ONBOARDING MUTATIONS
        // ========================================

        saveCreatorOnboardingProfile: async (
            _,
            { input },
            { user }
        ) => {
            requireCreatorOnboarding(user);

            const artistName = String(input.artistName || "").trim();
            const displayName = String(
                input.displayName || artistName
            ).trim();
            const slug = normalizeCreatorSlug(input.slug);

            if (!artistName) {
                throw new Error("Artist name is required.");
            }

            if (artistName.length > 80) {
                throw new Error("Artist name must be 80 characters or fewer.");
            }

            const existingSlugOwner = await CreativeProfile.findOne({
                slug,
                ownerId: { $ne: user.id },
            }).select("_id");

            if (existingSlugOwner) {
                throw new Error(
                    "That creator URL is already in use. Choose another slug."
                );
            }

            const existingProfile = await getPrimaryCreativeProfile(user.id);

            const update = {
                artistName,
                displayName: displayName || artistName,
                slug,
                tagline: String(input.tagline || "").trim(),
                bio: String(input.bio || "").trim(),
                isPublic: Boolean(input.isPublic),
                isFeatured: existingProfile
                    ? Boolean(existingProfile.isFeatured)
                    : true,
            };

            if (existingProfile) {
                Object.assign(existingProfile, update);
                await existingProfile.save();
                return existingProfile;
            }

            return await CreativeProfile.create({
                ...update,
                ownerId: user.id,
                featuredReleaseWorldId: null,
            });
        },

        saveCreatorOnboardingRelease: async (
            _,
            { input },
            { user }
        ) => {
            requireCreatorOnboarding(user);

            const profile = await getPrimaryCreativeProfile(user.id);

            if (!profile) {
                throw new Error(
                    "Create your artist identity before creating a release world."
                );
            }

            const title = String(input.title || "").trim();
            const slug = normalizeCreatorSlug(input.slug);
            const releaseType = String(
                input.releaseType || "single"
            ).trim().toLowerCase();

            if (!title) {
                throw new Error("Release title is required.");
            }

            if (title.length > 120) {
                throw new Error(
                    "Release title must be 120 characters or fewer."
                );
            }

            const existingRelease = await ReleaseWorld.findOne({
                ownerId: user.id,
                creativeProfileId: profile._id,
                status: { $ne: "archived" },
            }).sort({
                lastOpenedAt: -1,
                updatedAt: -1,
                createdAt: -1,
            });

            const slugOwner = await ReleaseWorld.findOne({
                slug,
                ...(existingRelease
                    ? { _id: { $ne: existingRelease._id } }
                    : {}),
            }).select("_id");

            if (slugOwner) {
                throw new Error(
                    "That release URL is already in use. Choose another slug."
                );
            }

            const update = {
                title,
                slug,
                releaseType,
                oneLineSummary: String(
                    input.oneLineSummary || ""
                ).trim(),
                story: String(input.story || "").trim(),
                fullDropDate: input.fullDropDate
                    ? new Date(input.fullDropDate)
                    : null,
                status: existingRelease
                    ? existingRelease.status
                    : "draft",
                visibility: existingRelease
                    ? existingRelease.visibility
                    : "private",
                isFeatured: existingRelease
                    ? Boolean(existingRelease.isFeatured)
                    : true,
                lastOpenedAt: new Date(),
            };

            if (existingRelease) {
                Object.assign(existingRelease, update);
                await existingRelease.save();
                return existingRelease;
            }

            return await ReleaseWorld.create({
                ...update,
                ownerId: user.id,
                creativeProfileId: profile._id,
                currentFocus: "",
                secondFocus: "",
                coverArtUrl: "",
                coverAssetId: null,
            });
        },

        saveCreatorOnboardingTrack: async (
            _,
            { input },
            { user }
        ) => {
            requireCreatorOnboarding(user);

            const profile = await getPrimaryCreativeProfile(user.id);

            if (!profile) {
                throw new Error(
                    "Create your artist identity before adding a track."
                );
            }

            const releaseWorld = await ReleaseWorld.findOne({
                ownerId: user.id,
                creativeProfileId: profile._id,
                status: { $ne: "archived" },
            }).sort({
                lastOpenedAt: -1,
                updatedAt: -1,
                createdAt: -1,
            });

            if (!releaseWorld) {
                throw new Error(
                    "Create your first release world before adding a track."
                );
            }

            const title = String(input.title || "").trim();
            const slug = normalizeTrackSlug(input.slug, title);

            if (!title) {
                throw new Error("Track title is required.");
            }

            if (!slug) {
                throw new Error("Choose a valid track slug.");
            }

            const existingTrack = await ReleaseTrack.findOne({
                ownerId: user.id,
                releaseWorldId: releaseWorld._id,
                status: { $ne: "archived" },
            }).sort({
                trackNumber: 1,
                createdAt: 1,
            });

            const slugOwner = await ReleaseTrack.findOne({
                releaseWorldId: releaseWorld._id,
                slug,
                ...(existingTrack
                    ? { _id: { $ne: existingTrack._id } }
                    : {}),
            }).select("_id");

            if (slugOwner) {
                throw new Error(
                    "That track URL is already in use inside this release."
                );
            }

            const parsedBpm =
                input.bpm === undefined ||
                    input.bpm === null ||
                    input.bpm === ""
                    ? null
                    : Number(input.bpm);

            if (
                parsedBpm !== null &&
                (!Number.isFinite(parsedBpm) ||
                    parsedBpm < 1 ||
                    parsedBpm > 300)
            ) {
                throw new Error("BPM must be between 1 and 300.");
            }

            const update = {
                title,
                slug,
                trackNumber: existingTrack
                    ? existingTrack.trackNumber
                    : 1,
                role: String(input.role || "lead-single").trim(),
                bpm: parsedBpm,
                keySignature: String(
                    input.keySignature || ""
                ).trim(),
                mood: String(input.mood || "").trim(),
                hook: String(input.hook || "").trim(),
                notes: String(input.notes || "").trim(),
                status: existingTrack
                    ? existingTrack.status
                    : "idea",
                visibility: existingTrack
                    ? existingTrack.visibility
                    : "private",
                playbackStatus: existingTrack
                    ? existingTrack.playbackStatus
                    : "playable",
                isPublic: existingTrack
                    ? Boolean(existingTrack.isPublic)
                    : false,
                showInNexus: existingTrack
                    ? Boolean(existingTrack.showInNexus)
                    : false,
                isFocusTrack: existingTrack
                    ? Boolean(existingTrack.isFocusTrack)
                    : true,
                lastOpenedAt: new Date(),
            };

            if (existingTrack) {
                Object.assign(existingTrack, update);
                await existingTrack.save();
                await syncReleaseWorldFocusFromTrack(
                    existingTrack,
                    user.id
                );
                return existingTrack;
            }

            const track = await ReleaseTrack.create({
                ...update,
                ownerId: user.id,
                releaseWorldId: releaseWorld._id,
                previewAudioUrl: "",
                audioUrl: "",
                platformUrl: "",
                dropDate: null,
                unlockDate: null,
                isSecondFocus: false,
                realmId: null,
                nexusRole: "public",
                isRealmAnchor: false,
                isPublicPick: false,
                nexusSortOrder: 0,
            });

            await syncReleaseWorldFocusFromTrack(track, user.id);

            return track;
        },

        saveCreatorOnboardingArtwork: async (
            _,
            { input },
            { user }
        ) => {
            requireCreatorOnboarding(user);

            const profile = await getPrimaryCreativeProfile(user.id);

            if (!profile) {
                throw new Error(
                    "Create your artist identity before adding artwork."
                );
            }

            const releaseWorld = await ReleaseWorld.findOne({
                ownerId: user.id,
                creativeProfileId: profile._id,
                status: { $ne: "archived" },
            }).sort({
                lastOpenedAt: -1,
                updatedAt: -1,
                createdAt: -1,
            });

            if (!releaseWorld) {
                throw new Error(
                    "Create your first release world before adding artwork."
                );
            }

            const url = String(input.url || "").trim();
            const title = String(
                input.title || `${releaseWorld.title} Cover`
            ).trim();
            const description = String(
                input.description || ""
            ).trim();
            const fileName = String(input.fileName || "").trim();
            const mimeType = String(input.mimeType || "").trim();

            if (!url) {
                throw new Error("Artwork URL is required.");
            }

            validateReleaseAssetShape({
                kind: "cover",
                usage: "cover",
                mimeType,
                fileName,
                url,
            });

            let artwork = null;

            if (releaseWorld.coverAssetId) {
                artwork = await ReleaseAsset.findOne({
                    _id: releaseWorld.coverAssetId,
                    ownerId: user.id,
                    releaseWorldId: releaseWorld._id,
                });
            }

            if (!artwork) {
                artwork = await ReleaseAsset.findOne({
                    ownerId: user.id,
                    releaseWorldId: releaseWorld._id,
                    $or: [
                        { usage: "cover" },
                        { kind: "cover" },
                    ],
                }).sort({
                    updatedAt: -1,
                    createdAt: -1,
                });
            }

            const update = {
                kind: "cover",
                usage: "cover",
                title: title || `${releaseWorld.title} Cover`,
                description,
                url,
                fileName,
                mimeType,
                size:
                    input.size === undefined ||
                        input.size === null
                        ? artwork?.size || null
                        : Number(input.size),
                isPublic: artwork
                    ? Boolean(artwork.isPublic)
                    : false,
                lastOpenedAt: new Date(),
            };

            if (artwork) {
                Object.assign(artwork, update);
                await artwork.save();
            } else {
                artwork = await ReleaseAsset.create({
                    ...update,
                    ownerId: user.id,
                    releaseWorldId: releaseWorld._id,
                    trackId: null,
                    boardArtifactId: null,
                });
            }

            await syncReleaseAssetTargets(artwork, user.id);

            return artwork;
        },

        publishDueScheduledReleaseWorld: async (_, { releaseWorldId }, { user }) => {
            requireCreator(user);
            const world = await getOwnedReleaseWorld(releaseWorldId, user.id);
            if (!world) throw new Error("Release world not found.");
            const dueAt = world.fullDropDate && new Date(world.fullDropDate).getTime();
            if (world.status !== "scheduled" || world.visibility !== "private" ||
                !Number.isFinite(dueAt) || dueAt > Date.now()) {
                throw new Error("This World is not due for scheduled publication.");
            }
            // Reuse the explicit owner-authorized readiness and publication operation.
            return module.exports.Mutation.publishReleaseWorld(null, { releaseWorldId }, { user });
        },

        publishReleaseWorld: async (
            _,
            { releaseWorldId },
            { user }
        ) => {
            requireCreator(user);

            const releaseWorld = await getOwnedReleaseWorld(
                releaseWorldId,
                user.id
            );

            if (!releaseWorld) {
                throw new Error("Release world not found.");
            }

            const readiness =
                await evaluateReleasePublishingReadiness(
                    releaseWorld,
                    user.id
                );

            if (!readiness.ready) {
                const blockerSummary = readiness.blockingIssues
                    .map((issue) => issue.message)
                    .join("; ");

                throw new Error(
                    blockerSummary
                        ? `Release is not ready to publish: ${blockerSummary}`
                        : "Release is not ready to publish."
                );
            }

            return await applyPublishedReleaseState(
                releaseWorld,
                user.id
            );
        },

        dropReleaseWorld: async (
            _,
            { releaseWorldId },
            { user }
        ) => {
            requireCreator(user);

            const releaseWorld = await getOwnedReleaseWorld(
                releaseWorldId,
                user.id
            );

            if (!releaseWorld) {
                throw new Error("Release world not found.");
            }

            if (releaseWorld.status === "archived") {
                throw new Error(
                    "Restore the release before dropping it."
                );
            }

            const readiness =
                await evaluateReleasePublishingReadiness(
                    releaseWorld,
                    user.id
                );

            if (!readiness.ready) {
                const blockerSummary = readiness.blockingIssues
                    .map((issue) => issue.message)
                    .join("; ");

                throw new Error(
                    blockerSummary
                        ? `EP is not ready to drop: ${blockerSummary}`
                        : "EP is not ready to drop."
                );
            }

            return await applyDroppedReleaseState(
                releaseWorld,
                user.id
            );
        },

        unpublishReleaseWorld: async (
            _,
            { releaseWorldId },
            { user }
        ) => {
            requireCreator(user);

            const releaseWorld = await getOwnedReleaseWorld(
                releaseWorldId,
                user.id
            );

            if (!releaseWorld) {
                throw new Error("Release world not found.");
            }

            releaseWorld.visibility = "private";
            releaseWorld.status =
                releaseWorld.status === "archived"
                    ? "archived"
                    : "draft";
            releaseWorld.lastOpenedAt = new Date();

            await releaseWorld.save();

            return releaseWorld;
        },

        scheduleReleaseWorld: async (
            _,
            { releaseWorldId, publishAt },
            { user }
        ) => {
            requireCreator(user);

            const releaseWorld = await getOwnedReleaseWorld(
                releaseWorldId,
                user.id
            );

            if (!releaseWorld) {
                throw new Error("Release world not found.");
            }

            if (releaseWorld.status === "archived") {
                throw new Error(
                    "Restore the release before scheduling it."
                );
            }

            if (releaseWorld.visibility === "public") {
                throw new Error("Unpublish this World explicitly before scheduling it.");
            }

            const scheduledAt = new Date(publishAt);

            if (Number.isNaN(scheduledAt.getTime())) {
                throw new Error(
                    "Choose a valid publication date and time."
                );
            }

            if (scheduledAt.getTime() <= Date.now()) {
                throw new Error(
                    "Scheduled publication must be in the future."
                );
            }

            releaseWorld.fullDropDate = scheduledAt;

            const readiness =
                await evaluateReleasePublishingReadiness(
                    releaseWorld,
                    user.id
                );

            if (!readiness.ready) {
                const summary = readiness.blockingIssues
                    .map((issue) => issue.message)
                    .join("; ");

                throw new Error(
                    summary
                        ? `Release is not ready to schedule: ${summary}`
                        : "Release is not ready to schedule."
                );
            }

            releaseWorld.status = "scheduled";
            releaseWorld.visibility = "private";
            releaseWorld.lastOpenedAt = new Date();

            await releaseWorld.save();
            return releaseWorld;
        },

        cancelScheduledReleaseWorld: async (
            _,
            { releaseWorldId },
            { user }
        ) => {
            requireCreator(user);

            const releaseWorld = await getOwnedReleaseWorld(
                releaseWorldId,
                user.id
            );

            if (!releaseWorld) {
                throw new Error("Release world not found.");
            }

            if (releaseWorld.status === "scheduled") {
                releaseWorld.status = "draft";
                releaseWorld.visibility = "private";
                releaseWorld.lastOpenedAt = new Date();
                await releaseWorld.save();
            }

            return releaseWorld;
        },

        restoreReleaseWorld: async (_, { releaseWorldId }, { user }) => {
            requireCreator(user);
            const releaseWorld = await getOwnedReleaseWorld(releaseWorldId, user.id);
            if (!releaseWorld) throw new Error("Release world not found.");
            if (releaseWorld.status !== "archived") return releaseWorld;
            releaseWorld.status = "draft";
            releaseWorld.visibility = "private";
            releaseWorld.lastOpenedAt = new Date();
            await releaseWorld.save();
            return releaseWorld;
        },

        // ========================================
        // 🚀 SELF-SERVICE CREATOR LIFECYCLE
        // ========================================

        beginCreatorOnboarding: async (_, __, { user }) => {
            requireUser(user);

            const currentUser = await User.findById(user.id);

            if (!currentUser) {
                throw new Error("User not found.");
            }

            if (currentUser.role === "admin" || currentUser.role === "owner") {
                throw new Error(
                    "Administrator and owner accounts already have creator access."
                );
            }

            if (
                currentUser.role === "creator" &&
                currentUser.creatorStatus === "suspended"
            ) {
                throw new Error(
                    "Suspended creator accounts cannot restart onboarding."
                );
            }

            if (
                currentUser.role === "creator" &&
                ["invited", "active"].includes(currentUser.creatorStatus)
            ) {
                return currentUser;
            }

            if (
                currentUser.role !== "listener" ||
                currentUser.creatorStatus !== "none"
            ) {
                throw new Error(
                    "This account cannot enter creator onboarding from its current state."
                );
            }

            currentUser.role = "creator";
            currentUser.creatorStatus = "invited";
            currentUser.creatorActivationPolicy = "self-service";
            await currentUser.save();

            return currentUser;
        },

        activateMyCreatorAccount: async (_, __, { user }) => {
            requireUser(user);

            const currentUser = await User.findById(user.id);

            if (!currentUser) {
                throw new Error("User not found.");
            }

            if (currentUser.role !== "creator") {
                throw new Error("Only creator accounts can activate Creator OS.");
            }

            if (currentUser.creatorStatus === "suspended") {
                throw new Error(
                    "Suspended creator accounts cannot self-activate."
                );
            }

            if (currentUser.creatorStatus === "active") {
                return currentUser;
            }

            if (currentUser.creatorStatus !== "invited") {
                throw new Error(
                    "Creator onboarding must be started before activation."
                );
            }

            if (currentUser.creatorActivationPolicy !== "self-service") {
                throw new Error(
                    "This creator account requires administrator activation."
                );
            }

            const onboarding = await getCreatorOnboardingState({
                id: currentUser._id.toString(),
                role: currentUser.role,
                creatorStatus: currentUser.creatorStatus,
            });

            if (!onboarding.isReadyForActivation) {
                throw new Error(
                    "Complete creator onboarding before activating Creator OS."
                );
            }

            currentUser.creatorStatus = "active";
            await currentUser.save();

            return currentUser;
        },

        // ========================================
        // 🛡️ PLATFORM ADMINISTRATION MUTATIONS
        // ========================================

        inviteCreator: async (_, { userId }, { user }) => {
            requireAdmin(user);

            const targetUser = await User.findById(userId);

            if (!targetUser) {
                throw new Error("User not found.");
            }

            if (String(targetUser._id) === String(user.id)) {
                throw new Error("You cannot invite your own account as a creator.");
            }

            if (targetUser.role === "owner") {
                throw new Error("Owner accounts cannot enter the creator invitation lifecycle.");
            }

            if (targetUser.role === "admin" && !isPlatformOwner(user)) {
                throw new Error("Administrators cannot modify another administrator.");
            }

            if (targetUser.role === "admin") {
                throw new Error("Change the administrator's role before inviting them as a creator.");
            }

            targetUser.role = "creator";
            targetUser.creatorStatus = "invited";
            targetUser.creatorActivationPolicy = "admin";
            await targetUser.save();

            return targetUser;
        },

        activateCreator: async (_, { userId }, { user }) => {
            requireAdmin(user);

            const targetUser = await User.findById(userId);

            if (!targetUser) {
                throw new Error("User not found.");
            }

            if (String(targetUser._id) === String(user.id)) {
                throw new Error("You cannot activate your own creator access.");
            }

            if (targetUser.role !== "creator") {
                throw new Error("Only creator accounts can be activated.");
            }

            targetUser.creatorStatus = "active";
            await targetUser.save();

            return targetUser;
        },

        suspendCreator: async (_, { userId }, { user }) => {
            requireAdmin(user);

            const targetUser = await User.findById(userId);

            if (!targetUser) {
                throw new Error("User not found.");
            }

            if (String(targetUser._id) === String(user.id)) {
                throw new Error("You cannot suspend your own creator access.");
            }

            if (targetUser.role !== "creator") {
                throw new Error("Only creator accounts can be suspended.");
            }

            targetUser.creatorStatus = "suspended";
            await targetUser.save();

            return targetUser;
        },

        restoreCreator: async (_, { userId }, { user }) => {
            requireAdmin(user);

            const targetUser = await User.findById(userId);

            if (!targetUser) {
                throw new Error("User not found.");
            }

            if (String(targetUser._id) === String(user.id)) {
                throw new Error("You cannot restore your own creator access.");
            }

            if (targetUser.role !== "creator") {
                throw new Error("Only creator accounts can be restored.");
            }

            targetUser.creatorStatus = "active";
            await targetUser.save();

            return targetUser;
        },

        setCreatorStatus: async (
            _,
            { userId, creatorStatus },
            { user }
        ) => {
            requireAdmin(user);

            const nextCreatorStatus = normalizeCreatorStatus(creatorStatus);

            if (!CREATOR_STATUSES.has(nextCreatorStatus)) {
                throw new Error(
                    "Invalid creator status. Choose none, invited, active, or suspended."
                );
            }

            const targetUser = await User.findById(userId);

            if (!targetUser) {
                throw new Error("User not found.");
            }

            const actingOnSelf = String(targetUser._id) === String(user.id);

            if (actingOnSelf) {
                throw new Error("You cannot change your own creator status.");
            }

            if (targetUser.role === "owner" && !isPlatformOwner(user)) {
                throw new Error(
                    "Administrators cannot change an owner's creator status."
                );
            }

            if (targetUser.role === "admin" && !isPlatformOwner(user)) {
                throw new Error(
                    "Administrators cannot change another administrator's creator status."
                );
            }

            targetUser.creatorStatus = nextCreatorStatus;
            await targetUser.save();

            return targetUser;
        },

        setPlatformRole: async (_, { userId, role }, { user }) => {
            requireOwner(user);

            const nextRole = normalizePlatformRole(role);

            if (!PLATFORM_ROLES.has(nextRole)) {
                throw new Error(
                    "Invalid platform role. Choose listener, creator, admin, or owner."
                );
            }

            const targetUser = await User.findById(userId);

            if (!targetUser) {
                throw new Error("User not found.");
            }

            const actingOnSelf = String(targetUser._id) === String(user.id);

            if (actingOnSelf) {
                throw new Error("You cannot change your own platform role.");
            }

            if (targetUser.role === "owner" && nextRole !== "owner") {
                const ownerCount = await User.countDocuments({ role: "owner" });

                if (ownerCount <= 1) {
                    throw new Error("The final platform owner cannot be demoted.");
                }
            }

            targetUser.role = nextRole;

            if (nextRole === "creator" && targetUser.creatorStatus === "none") {
                targetUser.creatorStatus = "invited";
                targetUser.creatorActivationPolicy = "admin";
            }

            if (nextRole === "listener") {
                targetUser.creatorStatus = "none";
                targetUser.creatorActivationPolicy = "admin";
            }

            await targetUser.save();

            return targetUser;
        },


        setPlatformPermissions: async (_, { userId, permissions }, { user }) => {
            requireOwner(user);

            const targetUser = await User.findById(userId);
            if (!targetUser) throw new Error("User not found.");

            if (targetUser.role !== "admin") {
                throw new Error("Fine-grained platform permissions can only be assigned to administrators.");
            }

            const normalizedPermissions = [...new Set(
                (permissions || []).map(normalizePlatformPermission).filter(Boolean)
            )];

            for (const permission of normalizedPermissions) {
                if (!PLATFORM_PERMISSION_VALUES.has(permission)) {
                    throw new Error(`Invalid platform permission: ${permission}.`);
                }
            }

            targetUser.platformPermissions = normalizedPermissions;
            await targetUser.save();
            return targetUser;
        },

        grantAdminCreatorAccess: async (
            _,
            { adminUserId, creatorUserId },
            { user }
        ) => {
            requireOwner(user);

            const [adminUser, creatorUser] = await Promise.all([
                User.findById(adminUserId),
                User.findById(creatorUserId),
            ]);

            if (!adminUser) throw new Error("Administrator not found.");
            if (!creatorUser) throw new Error("Creator not found.");
            if (adminUser.role !== "admin") {
                throw new Error("Creator support access can only be granted to an administrator.");
            }
            if (creatorUser.role !== "creator") {
                throw new Error("Support access must target a creator account.");
            }

            const creatorOwnerId = String(creatorUser._id);
            const grants = new Set(
                (adminUser.creatorAccessOwnerIds || []).map((value) => String(value))
            );
            grants.add(creatorOwnerId);

            adminUser.creatorAccessOwnerIds = [...grants];
            await adminUser.save();
            return adminUser;
        },

        revokeAdminCreatorAccess: async (
            _,
            { adminUserId, creatorUserId },
            { user }
        ) => {
            requireOwner(user);

            const [adminUser, creatorUser] = await Promise.all([
                User.findById(adminUserId),
                User.findById(creatorUserId),
            ]);

            if (!adminUser) throw new Error("Administrator not found.");
            if (!creatorUser) throw new Error("Creator not found.");
            if (adminUser.role !== "admin") {
                throw new Error("Creator support access can only be revoked from an administrator.");
            }

            const creatorOwnerId = String(creatorUser._id);
            adminUser.creatorAccessOwnerIds = (adminUser.creatorAccessOwnerIds || [])
                .map((value) => String(value))
                .filter((value) => value !== creatorOwnerId);

            await adminUser.save();
            return adminUser;
        },
        // ========================================
        // 🌌 CREATOR WORLD MUTATIONS
        // ========================================

        createCreativeProfile: async (_, { input }, { user }) => {
            requireCreator(user);

            return await CreativeProfile.create({
                ...input,
                slug: normalizeSlug(input.slug),
                ownerId: user.id,
            });
        },

        createReleaseWorld: async (_, { input }, { user }) => {
            requireCreator(user);

            const profile = await CreativeProfile.findOne({
                _id: input.creativeProfileId,
                ownerId: user.id,
            });

            if (!profile) {
                throw new Error("Creative profile not found.");
            }

            return await ReleaseWorld.create({
                ...input,
                slug: normalizeSlug(input.slug),
                ownerId: user.id,
                creativeProfileId: profile._id,
                fullDropDate: input.fullDropDate ? new Date(input.fullDropDate) : null,
                coverAssetId: normalizeOptionalId(input.coverAssetId),
                coverArtUrl: input.coverArtUrl || "",
                lastOpenedAt: new Date(),
            });
        },

        updateReleaseWorld: async (_, { id, input }, { user }) => {
            requireCreator(user);

            const update = {
                ...input,
                lastOpenedAt: new Date(),
            };

            if (input.slug !== undefined) {
                update.slug = normalizeSlug(input.slug);
            }

            if (input.fullDropDate !== undefined) {
                update.fullDropDate = input.fullDropDate
                    ? new Date(input.fullDropDate)
                    : null;
            }

            if (input.coverAssetId !== undefined) {
                update.coverAssetId = normalizeOptionalId(input.coverAssetId);
            }

            return await ReleaseWorld.findOneAndUpdate(
                { _id: id, ownerId: user.id },
                update,
                { new: true }
            );
        },

        archiveReleaseWorld: async (_, { id }, { user }) => {
            requireCreator(user);

            const releaseWorld = await getOwnedReleaseWorld(
                id,
                user.id
            );

            if (!releaseWorld) {
                throw new Error("Release world not found.");
            }

            const releaseTracks = await ReleaseTrack.find({ releaseWorldId: releaseWorld._id, ownerId: user.id });
            const trackIds = releaseTracks.map(track => track._id);
            const [profileReference, editorialReference, collectionReference] = await Promise.all([
                CreativeProfile.exists({ featuredReleaseWorldId: releaseWorld._id }),
                NexusEditorialConfig.exists({ $or: [
                    { featuredTrackId: { $in: trackIds } },
                    { "realmAnchors.trackId": { $in: trackIds } },
                    { "realmOrders.trackIds": { $in: trackIds } },
                ] }),
                MusicCollection.exists({ isActive: true, $or: [
                    { releaseWorldId: releaseWorld._id }, { trackIds: { $in: trackIds } },
                ] }),
            ]);
            const blocked = archiveBlockReason(releaseWorld, {
                profileReference: Boolean(profileReference), editorialReference: Boolean(editorialReference),
                collectionReference: Boolean(collectionReference),
                trackPublication: releaseTracks.some(track => track.showInNexus || ["in-review", "approved", "published"].includes(track.nexusReviewStatus)),
            });
            if (blocked) throw new Error(blocked);

            releaseWorld.status = "archived";
            releaseWorld.visibility = "private";
            releaseWorld.lastOpenedAt = new Date();

            await releaseWorld.save();
            return releaseWorld;
        },

        setFeaturedReleaseWorld: async (_, { releaseWorldId }, { user }) => {
            requireCreator(user);

            const releaseWorld = await getOwnedReleaseWorld(releaseWorldId, user.id);

            if (!releaseWorld) {
                throw new Error("Release world not found.");
            }
            if (releaseWorld.status === "archived") {
                throw new Error("Restore this release world before featuring it.");
            }

            const creativeProfile = await CreativeProfile.findOne({
                _id: releaseWorld.creativeProfileId,
                ownerId: user.id,
            });

            if (!creativeProfile) {
                throw new Error("Creative profile not found for this release world.");
            }

            await ReleaseWorld.updateMany(
                {
                    ownerId: user.id,
                    _id: { $ne: releaseWorld._id },
                },
                { isFeatured: false }
            );

            await CreativeProfile.updateMany(
                {
                    ownerId: user.id,
                    _id: { $ne: creativeProfile._id },
                },
                { isFeatured: false }
            );

            releaseWorld.isFeatured = true;
            releaseWorld.lastOpenedAt = new Date();
            await releaseWorld.save();

            creativeProfile.isFeatured = true;
            creativeProfile.featuredReleaseWorldId = releaseWorld._id;
            await creativeProfile.save();

            return releaseWorld;
        },

        createReleaseTrack: async (_, { input }, { user }) => {
            requireCreator(user);
            validateAudioIdentity(input);

            const releaseWorld = input.releaseWorldId
                ? await getOwnedReleaseWorld(input.releaseWorldId, user.id)
                : null;

            if (input.releaseWorldId && !releaseWorld) {
                throw new Error("Release world not found.");
            }

            const existingTracksCount = await ReleaseTrack.countDocuments({
                ownerId: user.id,
                releaseWorldId: releaseWorld?._id || null,
            });

            const trackNumber = input.trackNumber || existingTracksCount + 1;
            const slug = normalizeTrackSlug(input.slug, input.title);

            if (input.nexusRole === "flagship" && !canManageNexusEditorial(user)) {
                throw new Error("Nexus Featured Signal is controlled by platform editorial.");
            }

            const createPayload = {
                ownerId: user.id,
                workingCoverStyle: input.workingCoverStyle ?? undefined,
                audioContentHash: input.audioContentHash ?? null,
                sourceFileName: input.sourceFileName ?? null,
                sourceFileSize: input.sourceFileSize ?? null,
                releaseWorldId: releaseWorld?._id || null,
                title: input.title,
                slug,
                trackNumber,
                role: input.role || "unknown",
                status: input.status || "idea",
                bpm: input.bpm || null,
                keySignature: input.keySignature || "",
                mood: input.mood || "",
                hook: input.hook || "",
                notes: input.notes || "",
                audioUrl: input.audioUrl || "",
                previewAudioUrl: input.previewAudioUrl || "",
                platformUrl: input.platformUrl || "",
                visibility: input.visibility || (input.isPublic ? "public" : "private"),
                accessTier: input.accessTier || "public",
                playbackStatus: input.playbackStatus || "playable",
                dropDate: input.dropDate || null,
                unlockDate: input.unlockDate || null,
                isFocusTrack: input.isFocusTrack || false,
                isSecondFocus: input.isSecondFocus || false,
                isPublic:
                    input.isPublic !== undefined
                        ? input.isPublic
                        : input.visibility === "public",
                realmId: input.realmId === undefined ? null : input.realmId,
                showInNexus: canPublishToNexus(user) ? Boolean(input.showInNexus) : false,
                nexusRole: canManageNexusEditorial(user) ? (input.nexusRole || "public") : "public",
                nexusReviewStatus: "draft",
                isRealmAnchor: input.isRealmAnchor || false,
                isPublicPick: input.isPublicPick || false,
                nexusSortOrder:
                    input.nexusSortOrder === undefined || input.nexusSortOrder === null
                        ? 999
                        : input.nexusSortOrder,
                realmFinderSuggestedRealmId:
                    input.realmFinderSuggestedRealmId === undefined ? null : input.realmFinderSuggestedRealmId,
                realmFinderSecondaryRealmId:
                    input.realmFinderSecondaryRealmId === undefined ? null : input.realmFinderSecondaryRealmId,
                realmFinderTraceRealmId:
                    input.realmFinderTraceRealmId === undefined ? null : input.realmFinderTraceRealmId,
                realmFinderAlignment:
                    input.realmFinderAlignment === undefined ? null : input.realmFinderAlignment,
                realmFinderSignals: Array.isArray(input.realmFinderSignals) ? input.realmFinderSignals : [],
                realmFinderSummary: String(input.realmFinderSummary || "").trim(),
                realmFinderDominantSignal: String(input.realmFinderDominantSignal || "").trim(),
                realmFinderExplanation: String(input.realmFinderExplanation || "").trim(),
                realmFinderScores: input.realmFinderScores || undefined,
                realmFinderVersion: String(input.realmFinderVersion || "").trim(),
                lastOpenedAt: new Date(),
            };

            if (releaseWorld) {
                validateNexusPublication(createPayload, releaseWorld);
            } else if (createPayload.showInNexus) {
                throw new Error("Catalog tracks must be attached to a Release World before Nexus publication.");
            }

            const track = await ReleaseTrack.create(createPayload);

            await syncReleaseWorldFocusFromTrack(track, user.id);

            if (releaseWorld) {
                releaseWorld.lastOpenedAt = new Date();
                await releaseWorld.save();
            }

            return track;
        },

        setTrackCreativeSignal: async (_, { id, signal, enabled }, { user }) => {
            requireCreator(user);
            if (!require('../lib/creativeFingerprint').signals.includes(signal)) throw new Error('Unknown creative signal.');
            const track = await ReleaseTrack.findOneAndUpdate({ _id: id, ownerId: user.id }, enabled ? { $addToSet: { creativeSignals: signal } } : { $pull: { creativeSignals: signal } }, { new: true, runValidators: true });
            if (!track) throw new Error('Release track not found.');
            return track;
        },
        setTrackArtistPresentation: async (_, {id,included,expectedUpdatedAt}, {user}) => {
            requireCreator(user);
            return setArtistPresentation(ReleaseTrack,user.id,id,included,expectedUpdatedAt);
        },
        setWorldArtistPresentation: async (_, {id,included,expectedUpdatedAt}, {user}) => {
            requireCreator(user);
            return setArtistPresentation(ReleaseWorld,user.id,id,included,expectedUpdatedAt);
        },
        updateReleaseTrack: async (_, { id, input }, { user }) => {
            requireCreator(user);

            const existingTrack = await ReleaseTrack.findOne({
                _id: id,
                ownerId: user.id,
            });

            if (!existingTrack) {
                throw new Error("Release track not found.");
            }

            if (input.showInNexus !== undefined && !canPublishToNexus(user)) {
                delete input.showInNexus;
            }

            if (input.nexusRole !== undefined && !canManageNexusEditorial(user)) {
                delete input.nexusRole;
            }

            const releaseWorld = existingTrack.releaseWorldId
                ? await getOwnedReleaseWorld(existingTrack.releaseWorldId, user.id)
                : null;

            if (existingTrack.releaseWorldId && !releaseWorld) {
                throw new Error("Release world not found.");
            }

            const update = {
                ...input,
                lastOpenedAt: new Date(),
            };

            if (existingTrack.publicCanon != null && (['private', 'listed'].includes(input.visibility) || input.isPublic === false)) update.publicCanon = false;

            if (input.creativeDecision) {
                const decision = require('../lib/creativeFingerprint').realmDecision(input.creativeDecision, input.realmId, existingTrack);
                delete update.creativeDecision;
                update.$push = { creativeDecisions: { $each: [decision], $slice: -20 } };
            }

            // Identity belongs to the uploaded bytes, never to a replacement URL.
            if (input.audioUrl !== undefined && input.audioUrl !== existingTrack.audioUrl) {
                update.audioContentHash = null;
                update.sourceFileName = null;
                update.sourceFileSize = null;
            }

            if (input.visibility !== undefined) {
                update.isPublic = ["public", "listed"].includes(input.visibility);
            }

            if (input.isPublic !== undefined && input.visibility === undefined) {
                update.visibility = input.isPublic ? "public" : "private";
            }

            if (input.slug !== undefined || input.title !== undefined) {
                update.slug = normalizeTrackSlug(
                    input.slug,
                    input.title || existingTrack.title
                );
            }

            if (input.bpm === undefined) {
                delete update.bpm;
            }

            const materialNexusFields = [
                "audioUrl", "previewAudioUrl", "realmId", "visibility", "isPublic",
                "playbackStatus", "dropDate", "unlockDate", "status"
            ];
            const hasMaterialNexusChange = materialNexusFields.some(
                (field) => Object.prototype.hasOwnProperty.call(input, field) &&
                    String(input[field] ?? "") !== String(existingTrack[field] ?? "")
            );

            if (
                hasMaterialNexusChange &&
                ["approved", "published"].includes(existingTrack.nexusReviewStatus || "draft") &&
                !canPublishToNexus(user)
            ) {
                update.showInNexus = false;
                update.nexusReviewStatus = "draft";
                update.nexusSubmittedAt = null;
                update.nexusReviewedAt = null;
                update.nexusReviewedBy = "";
                update.nexusReviewNotes = "Material track changes require a new Nexus review.";
            }

            if (isProtectedTrack(existingTrack) && (update.visibility && update.visibility !== 'private' || update.isPublic === true || update.showInNexus === true)) {
                throw new Error('Return this track to Current in Library before changing public exposure.');
            }
            const publicationCandidate = getNexusPublicationCandidate(existingTrack, update);
            if (releaseWorld) {
                validateNexusPublication(publicationCandidate, releaseWorld);
            } else if (publicationCandidate.showInNexus) {
                throw new Error("Catalog tracks must be attached to a Release World before Nexus publication.");
            }

            const updatedTrack = await ReleaseTrack.findOneAndUpdate(
                {
                    _id: id,
                    ownerId: user.id,
                },
                update,
                { new: true }
            );

            if (hasMaterialNexusChange) {
                await removeTrackFromNexusEditorialConfig(updatedTrack._id, user.id);
            }

            await syncReleaseWorldFocusFromTrack(updatedTrack, user.id);

            if (releaseWorld) {
                releaseWorld.lastOpenedAt = new Date();
                await releaseWorld.save();
            }

            return updatedTrack;
        },



        deleteCatalogTrack: async (_, { trackId }, { user }) => {
            requireCreator(user);

            const track = await ReleaseTrack.findOne({
                _id: trackId,
                ownerId: user.id,
            });

            if (!track) {
                throw new Error("Catalog track not found.");
            }

            if (track.releaseWorldId) {
                throw new Error(
                    "Only Unsorted catalog tracks can be removed from the Library. Manage project tracks from their Signal Board."
                );
            }

            if (
                track.showInNexus ||
                ["in-review", "approved", "published"].includes(
                    String(track.nexusReviewStatus || "draft")
                )
            ) {
                throw new Error(
                    "This track has active Nexus state and cannot be removed from the Library."
                );
            }

            const deletedTrack = await ReleaseTrack.findOneAndDelete({
                _id: track._id,
                ownerId: user.id,
                $or: [
                    { releaseWorldId: null },
                    { releaseWorldId: { $exists: false } },
                ],
            });

            if (!deletedTrack) {
                throw new Error("Catalog track could not be removed.");
            }

            const blobUrls = [
                deletedTrack.audioUrl,
                deletedTrack.previewAudioUrl,
            ]
                .map((value) => String(value || "").trim())
                .filter(Boolean);

            for (const url of [...new Set(blobUrls)]) {
                await tryDeleteBlobForAsset({
                    _id: deletedTrack._id,
                    url,
                });
            }

            return deletedTrack;
        },

        attachTrackToReleaseWorld: async (
            _,
            { trackId, releaseWorldId },
            { user }
        ) => {
            requireCreator(user);

            return await attachOwnedCatalogTrackToReleaseWorld(
                trackId,
                releaseWorldId,
                user.id
            );
        },

        repairCatalogTrackProjectLink: async (_, { trackId }, { user }) => {
            requireCreator(user);
            const track = await getOwnedReleaseTrack(trackId, user.id);
            if (!track) throw new Error("Catalog track not found.");
            if (!track.releaseWorldId) return track;
            if (await getOwnedReleaseWorld(track.releaseWorldId, user.id)) {
                throw new Error("This track belongs to a valid Release World. Repair cannot detach it.");
            }
            const repaired = await ReleaseTrack.findOneAndUpdate(
                { _id: track._id, ownerId: user.id, releaseWorldId: track.releaseWorldId },
                { $set: { releaseWorldId: null } },
                { new: true, runValidators: true, timestamps: false }
            );
            if (!repaired) throw new Error("Project link changed. Reload the Library before repairing.");
            return repaired;
        },

        createSingleFromTrack: async (_, { trackId }, { user }) => {
            requireCreator(user);

            const track = await ReleaseTrack.findOne({
                _id: trackId,
                ownerId: user.id,
            });

            if (!track) {
                throw new Error("Catalog track not found.");
            }

            if (track.releaseWorldId) {
                throw new Error(
                    "This track already belongs to a Release World."
                );
            }

            if (
                track.showInNexus ||
                ["in-review", "approved", "published"].includes(
                    String(track.nexusReviewStatus || "draft")
                )
            ) {
                throw new Error(
                    "This catalog track has active Nexus state and cannot become a new Single until that state is cleared."
                );
            }

            const profile = await getPrimaryCreativeProfile(user.id);

            if (!profile) {
                throw new Error(
                    "Create a Creative Profile before turning this track into a Single."
                );
            }

            const title = String(track.title || "").trim();

            if (!title) {
                throw new Error(
                    "Give this track a title before turning it into a Single."
                );
            }

            const slug = await createUniqueReleaseWorldSlug(title);

            let releaseWorld = null;

            try {
                releaseWorld = await ReleaseWorld.create({
                    ownerId: user.id,
                    creativeProfileId: profile._id,
                    title,
                    slug,
                    releaseType: "single",
                    status: "draft",
                    visibility: "private",
                    isFeatured: false,
                    oneLineSummary: "",
                    story: "",
                    currentFocus: "",
                    secondFocus: "",
                    fullDropDate: null,
                    coverArtUrl: "",
                    coverAssetId: null,
                    lastOpenedAt: new Date(),
                });

                const attachedTrack =
                    await attachOwnedCatalogTrackToReleaseWorld(
                        track._id,
                        releaseWorld._id,
                        user.id
                    );

                if (
                    !attachedTrack.role ||
                    attachedTrack.role === "unknown"
                ) {
                    attachedTrack.role = "lead-single";
                    await attachedTrack.save();
                }

                return releaseWorld;
            } catch (error) {
                // A later save can fail after attachment. Never delete a parent still in use.
                if (releaseWorld?._id && !await ReleaseTrack.exists({ releaseWorldId: releaseWorld._id })) {
                    await ReleaseWorld.deleteOne({
                        _id: releaseWorld._id,
                        ownerId: user.id,
                    });
                }

                throw error;
            }
        },

        // Creator submission path: validates readiness but does not publish to Nexus.
        submitTrackForNexusReview: async (_, { trackId }, { user }) => {
            requireCreator(user);

            const track = await getOwnedReleaseTrack(trackId, user.id);
            if (!track) throw new Error("Track not found.");

            if (!track.releaseWorldId) {
                throw new Error("Attach this catalog track to a Release World before submitting it to Nexus.");
            }

            const releaseWorld = await getOwnedReleaseWorld(track.releaseWorldId, user.id);
            if (!releaseWorld) throw new Error("Release world not found.");

            validateNexusPublication(
                getNexusPublicationCandidate(track, { showInNexus: true }),
                releaseWorld
            );

            track.showInNexus = false;
            track.nexusReviewStatus = "in-review";
            track.nexusSubmittedAt = new Date();
            track.nexusReviewedAt = null;
            track.nexusReviewedBy = "";
            track.nexusReviewNotes = "";
            track.lastOpenedAt = new Date();
            await track.save();

            return track;
        },

        reviewNexusSubmission: async (_, { trackId, decision, realmId, notes }, { user }) => {
            requireNexusReview(user);

            const track = await ReleaseTrack.findById(trackId);
            if (!track) throw new Error("Track not found.");

            if (track.nexusReviewStatus !== "in-review") {
                throw new Error("Only submissions currently in review can be reviewed.");
            }

            const normalizedDecision = String(decision || "").trim().toLowerCase();
            if (!["approve", "needs-changes"].includes(normalizedDecision)) {
                throw new Error("Choose approve or needs-changes.");
            }

            if (realmId !== undefined && realmId !== null) {
                const normalizedRealm = Number(realmId);
                if (!NEXUS_REALM_IDS.has(normalizedRealm)) {
                    throw new Error("Choose a valid Realm.");
                }
                track.realmId = normalizedRealm;
            }

            const normalizedNotes = String(notes || "").trim();
            if (normalizedDecision === "needs-changes" && !normalizedNotes) {
                throw new Error("Add a review note before requesting changes.");
            }

            if (normalizedDecision === "approve") await requireEditorialSource(track);

            track.showInNexus = false;
            track.nexusReviewStatus = normalizedDecision === "approve" ? "approved" : "needs-changes";
            track.nexusReviewedAt = new Date();
            track.nexusReviewedBy = String(user.id || "");
            track.nexusReviewNotes = normalizedNotes;
            track.lastOpenedAt = new Date();
            await track.save();

            return track;
        },

        publishTrackToNexus: async (_, { trackId }, { user }) => {
            requireNexusPublish(user);

            const track = await ReleaseTrack.findById(trackId);
            if (!track) throw new Error("Track not found.");

            if (track.nexusReviewStatus !== "approved" && track.nexusReviewStatus !== "published") {
                throw new Error("Approve this submission before publishing it to Nexus.");
            }

            await requireEditorialSource(track);

            track.showInNexus = true;
            track.nexusReviewStatus = "published";
            track.nexusPublishedAt = new Date();
            track.nexusPublishedBy = String(user.id || "");
            track.lastOpenedAt = new Date();
            await track.save();

            return track;
        },

        unpublishTrackFromNexus: async (_, { trackId, notes }, { user }) => {
            requireNexusPublish(user);

            const track = await ReleaseTrack.findById(trackId);
            if (!track) throw new Error("Track not found.");

            if (!track.showInNexus || track.nexusReviewStatus !== "published") {
                throw new Error("Only a published Nexus signal can be unpublished.");
            }

            const normalizedNotes = String(notes || "").trim();
            track.showInNexus = false;
            track.nexusReviewStatus = "approved";
            track.nexusUnpublishedAt = new Date();
            track.nexusUnpublishedBy = String(user.id || "");
            if (normalizedNotes) track.nexusReviewNotes = normalizedNotes;
            track.lastOpenedAt = new Date();
            await track.save();
            await removeTrackFromNexusEditorialConfig(track._id, user.id, true);

            return track;
        },

        setNexusRealmSampler: async (_, {realmId,trackIds,expectedRevision}, {user}) => {
            requireNexusEditorial(user);
            const config=await getOrCreateNexusEditorialConfig();
            if ((config.samplerRevision||0)!==expectedRevision) throw new Error('Sampler changed. Reload before saving.');
            const eligible=await module.exports.Query.getPublicNexusTracks(null,{realmId},{},EDITORIAL_READ_ONLY);
            const playable=eligible.filter(t=>canAccessTrackAudio(t,null)&&Boolean(t.playbackStatus==='preview'?t.previewAudioUrl:t.audioUrl||t.previewAudioUrl));
            const ids=require('../lib/realmSampler').validateSampler(realmId,trackIds,playable);
            const samplers=(config.nexusRealmSamplers||[]).filter(s=>s.realmId!==realmId).map(s=>({realmId:s.realmId,trackIds:s.trackIds}));
            samplers.push({realmId,trackIds:ids});
            const version=expectedRevision===0?{$or:[{samplerRevision:0},{samplerRevision:{$exists:false}}]}:{samplerRevision:expectedRevision};
            const saved=await NexusEditorialConfig.findOneAndUpdate({_id:config._id,...version},{
                $set:{nexusRealmSamplers:samplers,updatedBy:user.id},$inc:{samplerRevision:1},
                $push:placementAudit(user,'nexus-realm-sampler',ids.join(','),ids.length>0,realmId,'replace-order')
            },{new:true,runValidators:true});
            if (!saved) throw new Error('Sampler changed. Reload before saving.');
            return saved;
        },
        setRealmDiscovery: async (_, {worldId, realmId, selected}, {user}) => {
            requireNexusEditorial(user);
            if (!realmEditorial.REALMS.includes(realmId)) throw new Error('Choose a valid Realm.');
            if (selected) {
                const world=await ReleaseWorld.findOne({_id:worldId,...realmEditorial.publicWorld});
                if (!await publicProjectCreator(world)) throw new Error('Choose an eligible public World.');
            }
            const config=await getOrCreateNexusEditorialConfig();
            return NexusEditorialConfig.findOneAndUpdate({_id:config._id}, selected
                ? {$addToSet:{realmDiscovery:{worldId,realmId}},$set:{updatedBy:user.id},$push:placementAudit(user,'realm-discovery',worldId,selected,realmId)}
                : {$pull:{realmDiscovery:{worldId,realmId}},$set:{updatedBy:user.id},$push:placementAudit(user,'realm-discovery',worldId,selected,realmId)}, {new:true,runValidators:true});
        },
        setRealmSoundtrack: async (_, {trackId, realmId, selected}, {user}) => {
            requireNexusEditorial(user);
            if (!realmEditorial.REALMS.includes(realmId)) throw new Error('Choose a valid Realm.');
            let track;
            if (selected) {
                track=await ReleaseTrack.findOne({_id:trackId,realmId,...realmEditorial.publicTrack});
                const world=track && await ReleaseWorld.findOne({_id:track.releaseWorldId,ownerId:track.ownerId,...realmEditorial.publicWorld});
                if (!track || !await publicProjectCreator(world)) throw new Error('Choose an eligible public track in this Realm and World.');
                if (!['approved','published'].includes(track.nexusReviewStatus)) throw new Error('Approve the submission before soundtrack selection.');
                validateNexusPublication(getNexusPublicationCandidate(track,{showInNexus:true}),world);
            }
            const config=await getOrCreateNexusEditorialConfig();
            return NexusEditorialConfig.findOneAndUpdate({_id:config._id}, selected
                ? {$addToSet:{realmSoundtracks:{trackId,worldId:track.releaseWorldId,realmId}},$pull:{soundtrackWithdrawnTrackIds:trackId},$set:{updatedBy:user.id},$push:placementAudit(user,'realm-soundtrack',trackId,selected,realmId)}
                : {$pull:{realmSoundtracks:{trackId,realmId}},$addToSet:{soundtrackWithdrawnTrackIds:trackId},$set:{updatedBy:user.id},$push:placementAudit(user,'realm-soundtrack',trackId,selected,realmId)}, {new:true,runValidators:true});
        },
        setNexusProjectSelection: async (_, { worldId, selected }, { user }) => {
            requireNexusEditorial(user);
            if (selected) {
                const world = await ReleaseWorld.findOne({ _id: worldId, ...publicWorldFilter });
                if (!await publicProjectCreator(world)) throw new Error('Select a public Canon Release World with a valid owner and profile.');
            }
            const config = await getOrCreateNexusEditorialConfig();
            return NexusEditorialConfig.findOneAndUpdate({ _id: config._id }, { [selected ? '$addToSet' : '$pull']: { selectedWorldIds: worldId }, $set: { updatedBy: user.id }, $push:placementAudit(user,'nexus-world',worldId,selected) }, { new: true, runValidators: true });
        },
        setNexusFeaturedSignal: async (_, { trackId }, { user }) => {
            requireNexusEditorial(user);
            const track = await requirePublishedNexusTrack(trackId);
            const world = await ReleaseWorld.findOne({ _id: track.releaseWorldId, ownerId: track.ownerId, visibility: 'public', publicCanon: { $ne: false }, status: { $ne: 'archived' } });
            if (!world) throw new Error('The World is not eligible for Spotlight.');
            const config = await getOrCreateNexusEditorialConfig();
            config.featuredTrackId = track._id;
            config.updatedBy = String(user.id || "");
            await config.save();
            await syncLegacyEditorialFields(config);
            return config;
        },

        setNexusRealmAnchor: async (_, { realmId, trackId }, { user }) => {
            requireNexusEditorial(user);
            const normalizedRealm = Number(realmId);
            if (!NEXUS_REALM_IDS.has(normalizedRealm)) throw new Error("Choose a valid Realm.");
            const track = await requirePublishedNexusTrack(trackId, normalizedRealm);
            const config = await getOrCreateNexusEditorialConfig();
            let entry = getRealmEditorialEntry(config.realmAnchors, normalizedRealm);
            if (!entry) {
                config.realmAnchors.push({ realmId: normalizedRealm, trackId: track._id });
            } else {
                entry.trackId = track._id;
            }
            config.updatedBy = String(user.id || "");
            config.markModified("realmAnchors");
            await config.save();
            await syncLegacyEditorialFields(config);
            return config;
        },

        setNexusRealmOrder: async (_, { realmId, orderedTrackIds }, { user }) => {
            requireNexusEditorial(user);
            const normalizedRealm = Number(realmId);
            if (!NEXUS_REALM_IDS.has(normalizedRealm)) throw new Error("Choose a valid Realm.");
            const ids = Array.isArray(orderedTrackIds) ? orderedTrackIds.map(String) : [];
            const uniqueIds = [...new Set(ids)];
            if (uniqueIds.length !== ids.length) throw new Error("Editorial order contains duplicate tracks.");

            const publishedTracks = await ReleaseTrack.find({
                _id: { $in: uniqueIds },
                realmId: normalizedRealm,
                showInNexus: true,
                nexusReviewStatus: "published",
            });
            if (publishedTracks.length !== uniqueIds.length) {
                throw new Error("Editorial order may only contain published signals from this Realm.");
            }

            const config = await getOrCreateNexusEditorialConfig();
            let entry = getRealmEditorialEntry(config.realmOrders, normalizedRealm);
            if (!entry) {
                config.realmOrders.push({ realmId: normalizedRealm, trackIds: uniqueIds });
            } else {
                entry.trackIds = uniqueIds;
            }
            config.updatedBy = String(user.id || "");
            config.markModified("realmOrders");
            await config.save();
            await syncLegacyEditorialFields(config);
            return config;
        },

        setFeaturedSignal: async (_, { trackId }, { user }) => {
            requireNexusEditorial(user);

            const track = await ReleaseTrack.findById(trackId);
            if (!track) throw new Error("Track not found.");

            if (!track.showInNexus || track.nexusReviewStatus !== 'published') {
                throw new Error("Publish this track to Nexus + Realm before making it the Featured Signal.");
            }

            const releaseWorld = await ReleaseWorld.findById(track.releaseWorldId);
            if (releaseWorld?.publicCanon === false) throw new Error('The World is not eligible for Spotlight.');

            validateNexusPublication(
                getNexusPublicationCandidate(track, {
                    showInNexus: true,
                    nexusRole: "flagship",
                }),
                releaseWorld
            );

            await ReleaseTrack.updateMany(
                {
                    _id: { $ne: track._id },
                    nexusRole: "flagship",
                },
                {
                    $set: {
                        nexusRole: "featured",
                        lastOpenedAt: new Date(),
                    },
                }
            );

            track.nexusRole = "flagship";
            track.showInNexus = true;
            track.nexusReviewStatus = "published";
            track.nexusReviewedAt = new Date();
            track.nexusReviewedBy = String(user.id || "");
            track.lastOpenedAt = new Date();
            await track.save();

            const config = await getOrCreateNexusEditorialConfig();
            config.featuredTrackId = track._id;
            config.updatedBy = String(user.id || "");
            await config.save();
            await syncLegacyEditorialFields(config);

            return track;
        },

        deleteReleaseTrack: async (_, { id }, { user }) => {
            requireCreator(user);

            const track = await ReleaseTrack.findOne({
                _id: id,
                ownerId: user.id,
            });

            if (!track) {
                throw new Error("Release track not found.");
            }

            const releaseWorld = await getOwnedReleaseWorld(track.releaseWorldId, user.id);

            if (!releaseWorld) {
                throw new Error("Release world not found.");
            }

            const deletedTrack = await ReleaseTrack.findOneAndDelete({
                _id: id,
                ownerId: user.id,
            });

            if (deletedTrack) {
                await removeTrackFromNexusEditorialConfig(deletedTrack._id, user.id);
            }

            if (deletedTrack?.isFocusTrack) {
                releaseWorld.currentFocus = "";
            }

            if (deletedTrack?.isSecondFocus) {
                releaseWorld.secondFocus = "";
            }

            releaseWorld.lastOpenedAt = new Date();
            await releaseWorld.save();

            return deletedTrack;
        },

        reorderReleaseTracks: async (_, { releaseWorldId, orderedTrackIds }, { user }) => {
            requireCreator(user);

            const releaseWorld = await getOwnedReleaseWorld(releaseWorldId, user.id);

            if (!releaseWorld) {
                throw new Error("Release world not found.");
            }

            const tracks = await ReleaseTrack.find({
                ownerId: user.id,
                releaseWorldId,
                _id: { $in: orderedTrackIds },
            });

            if (tracks.length !== orderedTrackIds.length) {
                throw new Error("One or more tracks could not be found.");
            }

            await Promise.all(
                orderedTrackIds.map((trackId, index) =>
                    ReleaseTrack.findOneAndUpdate(
                        {
                            _id: trackId,
                            ownerId: user.id,
                            releaseWorldId,
                        },
                        {
                            trackNumber: index + 1,
                            lastOpenedAt: new Date(),
                        },
                        { new: true }
                    )
                )
            );

            releaseWorld.lastOpenedAt = new Date();
            await releaseWorld.save();

            return await ReleaseTrack.find({
                ownerId: user.id,
                releaseWorldId,
            }).sort({
                trackNumber: 1,
                createdAt: 1,
            });
        },

        createReleaseAsset: async (_, { input }, { user }) => {
            requireCreator(user);

            const releaseWorld = await getOwnedReleaseWorld(input.releaseWorldId, user.id);

            if (!releaseWorld) {
                throw new Error("Release world not found.");
            }

            const normalizedTrackId = normalizeOptionalId(input.trackId);
            const normalizedBoardArtifactId = normalizeOptionalId(input.boardArtifactId);

            if (input.usage === "track-artwork" && !normalizedTrackId) {
                throw new Error("Track artwork must be connected to a track.");
            }

            if (normalizedTrackId) {
                const track = await getOwnedReleaseTrack(
                    normalizedTrackId,
                    user.id,
                    releaseWorld._id
                );

                if (!track) {
                    throw new Error("Track not found for this release world.");
                }
            }

            if (normalizedBoardArtifactId) {
                const artifact = await getOwnedBoardArtifact(
                    normalizedBoardArtifactId,
                    user.id,
                    releaseWorld._id
                );

                if (!artifact) {
                    throw new Error("Board artifact not found for this release world.");
                }
            }

            const assetShape = {
                kind: input.kind || "image",
                usage: input.usage || "other",
                mimeType: input.mimeType || "",
                fileName: input.fileName || "",
                url: input.url || "",
            };

            validateReleaseAssetShape(assetShape);

            const asset = await ReleaseAsset.create({
                ownerId: user.id,
                releaseWorldId: releaseWorld._id,
                trackId: normalizedTrackId,
                boardArtifactId: normalizedBoardArtifactId,
                kind: assetShape.kind,
                usage: assetShape.usage,
                title: input.title,
                description: input.description || "",
                url: input.url,
                fileName: input.fileName || "",
                mimeType: input.mimeType || "",
                size: input.size === undefined || input.size === null ? null : input.size,
                isPublic: input.isPublic || false,
                lastOpenedAt: new Date(),
            });

            await syncReleaseAssetTargets(asset, user.id);

            releaseWorld.lastOpenedAt = new Date();
            await releaseWorld.save();

            return asset;
        },

        updateReleaseAsset: async (_, { id, input }, { user }) => {
            requireCreator(user);

            const existingAsset = await ReleaseAsset.findOne({
                _id: id,
                ownerId: user.id,
            });

            if (!existingAsset) {
                throw new Error("Release asset not found.");
            }

            const releaseWorld = await getOwnedReleaseWorld(
                existingAsset.releaseWorldId,
                user.id
            );

            if (!releaseWorld) {
                throw new Error("Release world not found.");
            }

            const update = {
                lastOpenedAt: new Date(),
            };

            if (input.trackId !== undefined) {
                const normalizedTrackId = normalizeOptionalId(input.trackId);

                if (normalizedTrackId) {
                    const track = await getOwnedReleaseTrack(
                        normalizedTrackId,
                        user.id,
                        releaseWorld._id
                    );

                    if (!track) {
                        throw new Error("Track not found for this release world.");
                    }
                }

                update.trackId = normalizedTrackId;
            }

            if (input.boardArtifactId !== undefined) {
                const normalizedBoardArtifactId = normalizeOptionalId(
                    input.boardArtifactId
                );

                if (normalizedBoardArtifactId) {
                    const artifact = await getOwnedBoardArtifact(
                        normalizedBoardArtifactId,
                        user.id,
                        releaseWorld._id
                    );

                    if (!artifact) {
                        throw new Error("Board artifact not found for this release world.");
                    }
                }

                update.boardArtifactId = normalizedBoardArtifactId;
            }

            if (input.kind !== undefined) update.kind = input.kind || "image";
            if (input.usage !== undefined) update.usage = input.usage || "other";
            if (input.title !== undefined) update.title = input.title;
            if (input.description !== undefined) update.description = input.description || "";
            if (input.url !== undefined) update.url = input.url;
            if (input.fileName !== undefined) update.fileName = input.fileName || "";
            if (input.mimeType !== undefined) update.mimeType = input.mimeType || "";
            if (input.size !== undefined) {
                update.size = input.size === null ? null : input.size;
            }
            if (input.isPublic !== undefined) update.isPublic = input.isPublic;

            const effectiveUsage =
                update.usage !== undefined ? update.usage : existingAsset.usage;
            const effectiveTrackId =
                update.trackId !== undefined ? update.trackId : existingAsset.trackId;

            if (effectiveUsage === "track-artwork" && !effectiveTrackId) {
                throw new Error("Track artwork must be connected to a track.");
            }

            const nextAssetShape = {
                kind: update.kind !== undefined ? update.kind : existingAsset.kind,
                usage: update.usage !== undefined ? update.usage : existingAsset.usage,
                mimeType:
                    update.mimeType !== undefined ? update.mimeType : existingAsset.mimeType,
                fileName:
                    update.fileName !== undefined ? update.fileName : existingAsset.fileName,
                url: update.url !== undefined ? update.url : existingAsset.url,
            };

            validateReleaseAssetShape(nextAssetShape);

            await clearReleaseAssetTargets(existingAsset, user.id);

            const updatedAsset = await ReleaseAsset.findOneAndUpdate(
                {
                    _id: id,
                    ownerId: user.id,
                },
                update,
                { new: true }
            );

            await syncReleaseAssetTargets(updatedAsset, user.id);

            releaseWorld.lastOpenedAt = new Date();
            await releaseWorld.save();

            return updatedAsset;
        },

        deleteReleaseAsset: async (_, { id, deleteBlob = true }, { user }) => {
            requireCreator(user);

            const asset = await ReleaseAsset.findOne({
                _id: id,
                ownerId: user.id,
            });

            if (!asset) {
                throw new Error("Release asset not found.");
            }

            const releaseWorld = await getOwnedReleaseWorld(asset.releaseWorldId, user.id);

            if (!releaseWorld) {
                throw new Error("Release world not found.");
            }

            await clearReleaseAssetTargets(asset, user.id);

            const deletedAsset = await ReleaseAsset.findOneAndDelete({
                _id: id,
                ownerId: user.id,
            });

            if (deleteBlob) {
                await tryDeleteBlobForAsset(asset);
            }

            releaseWorld.lastOpenedAt = new Date();
            await releaseWorld.save();

            return deletedAsset;
        },

        saveBoardArtifacts: async (_, { releaseWorldId, artifacts }, { user }) => {
            requireCreator(user);

            const releaseWorld = await ReleaseWorld.findOne({
                _id: releaseWorldId,
                ownerId: user.id,
            });

            if (!releaseWorld) {
                throw new Error("Release world not found.");
            }

            const previousArtifacts = await BoardArtifact.find({ownerId:user.id,releaseWorldId});
            const previousById = new Map(previousArtifacts.map(a=>[String(a._id),a]));
            // Validate all publication consent before the existing replacement operation.
            const permissions = artifacts.map(a=>collaborationConsent.consentForSave(a,previousById.get(String(a.id))));

            await BoardArtifact.deleteMany({
                ownerId: user.id,
                releaseWorldId,
            });

            if (!artifacts.length) {
                releaseWorld.lastOpenedAt = new Date();
                await releaseWorld.save();
                return [];
            }

            const docs = await BoardArtifact.insertMany(
                artifacts.map((artifact, index) => ({
                    ...permissions[index],
                    ownerId: user.id,
                    releaseWorldId,
                    kind: artifact.kind,
                    eyebrow: artifact.eyebrow || "",
                    title: artifact.title,
                    body: artifact.body || "",
                    meta: artifact.meta || "",
                    href: artifact.href || "",
                    connectedTrackSlug: artifact.connectedTrackSlug || "",
                    position: {
                        x: artifact.x,
                        y: artifact.y,
                        rotate: artifact.rotate || 0,
                    },
                    style: {
                        color: artifact.color || "cream",
                        size: artifact.size || "md",
                        layer: artifact.layer || 4,
                    },
                    isGenerated: artifact.isGenerated || false,
                    isUserCreated:
                        artifact.isUserCreated === undefined
                            ? true
                            : artifact.isUserCreated,

                    isPublic: artifact.isPublic || false,
                    pageSection: artifact.pageSection || "story",
                    pageOrder:
                        artifact.pageOrder === undefined || artifact.pageOrder === null
                            ? 1
                            : artifact.pageOrder,
                }))
            );

            releaseWorld.lastOpenedAt = new Date();
            await releaseWorld.save();

            return docs;
        },
    },

    BoardArtifact: { consentConfirmed: parent => collaborationConsent.consented(parent) },

    PracticeQuest: {
        ritual: async (parent, _, { user }) => {
            if (!parent.ritualId) return null;
            return await Ritual.findOne({ _id: parent.ritualId, userId: user.id });
        },
    },
};