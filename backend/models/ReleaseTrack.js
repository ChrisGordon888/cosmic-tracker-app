const mongoose = require("mongoose");

const ReleaseTrackSchema = new mongoose.Schema(
  {
    catalogTreatment: { type: String, enum: ["current", "vault", "test"], default: "current", index: true },
    rightsInfo: {
      sourceType: { type: String, enum: require('../lib/trackVault').sourceTypes, default: 'unknown' },
      reviewStatus: { type: String, enum: require('../lib/trackVault').reviewStatuses, default: 'unknown' },
      producerName: { type: String, default: '', maxlength: 200 },
      sourceUrl: { type: String, default: '', maxlength: 1000 },
      notes: { type: String, default: '', maxlength: 4000 },
      documentationRecorded: { type: Boolean, default: false },
      commercialIntent: { type: Boolean, default: null },
    },
    lyrics: {
      text: { type: String, default: '', maxlength: 30000 },
      status: { type: String, enum: ['DRAFT', 'PARTIAL', 'COMPLETE'], default: 'DRAFT' },
      updatedAt: { type: Date, default: null },
    },
    songMoments: { type: [new mongoose.Schema({
      timeSeconds: { type: Number, required: true, min: 0, max: 86400 },
      endTimeSeconds: { type: Number, default: null, min: 0, max: 86400 },
      type: { type: String, enum: require('../lib/songMoments').momentTypes, required: true },
      label: { type: String, default: '', maxlength: 200 },
      note: { type: String, default: '', maxlength: 2000 },
      lyricExcerpt: { type: String, default: '', maxlength: 1000 },
    }, { timestamps: true })], default: [] },
    creatorContext: {
      meaning: { type: String, default: '', maxlength: 4000 },
      emotionalStart: { type: String, default: '', maxlength: 500 },
      emotionalEnd: { type: String, default: '', maxlength: 500 },
      referenceNotes: { type: String, default: '', maxlength: 4000 },
      creatorRole: { type: String, default: '', maxlength: 500 },
    },
    creativeSignals: { type: [{ type: String, enum: require('../lib/creativeFingerprint').signals }], default: [] },
    creativeDecisions: { type: [{ _id: false, realmId: Number, suggestedRealmId: Number, action: String, engineVersion: String, signals: [String], at: Date }], default: [] },
    ownerId: { type: String, required: true, index: true },
    releaseWorldId: { type: mongoose.Schema.Types.ObjectId, ref: "ReleaseWorld", default: null, index: true },
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, lowercase: true, trim: true },
    trackNumber: { type: Number, default: 1, min: 1, index: true },
    role: { type: String, enum: ["intro","lead-single","second-single","focus-track","deep-cut","interlude","outro","bonus","unknown"], default: "unknown" },
    status: { type: String, enum: ["idea","writing","demo","recording","mixing","mastered","released","archived"], default: "idea", index: true },
    publicCanon: { type: Boolean },
    artistUniverseIncluded: { type: Boolean },
    visibility: { type: String, enum: ["private","listed","public"], default: "private", index: true },
    // Listener access is independent from release/Nexus publication.
    accessTier: { type: String, enum: ["public","signup","premium"], default: "public", index: true },
    legacyRegistryId: { type: String, default: "", trim: true, index: true, sparse: true },
    legacyReleaseBatch: { type: String, default: "" },
    legacyEnergy: { type: String, enum: ["","low","medium","high"], default: "" },
    legacyVibe: { type: [String], default: [] },
    legacyBestUse: { type: [String], default: [] },
    legacyImportedAt: { type: Date, default: null },
    playbackStatus: { type: String, enum: ["locked","preview","playable","coming-soon"], default: "playable", index: true },
    dropDate: { type: Date, default: null },
    unlockDate: { type: Date, default: null },
    workingCoverStyle: { type: String, enum: ["minimal", "atmospheric", "signal", "artifact", "none"], default: undefined },
    bpm: { type: Number, default: null },
    keySignature: { type: String, default: "" },
    mood: { type: String, default: "" },
    hook: { type: String, default: "" },
    notes: { type: String, default: "" },
    audioContentHash: { type: String, default: null, match: /^[a-f0-9]{64}$/ },
    sourceFileName: { type: String, default: null, maxlength: 512 },
    sourceFileSize: { type: Number, default: null, min: 0 },
    audioUrl: { type: String, default: "" },
    previewAudioUrl: { type: String, default: "" },
    platformUrl: { type: String, default: "" },
    isFocusTrack: { type: Boolean, default: false, index: true },
    isSecondFocus: { type: Boolean, default: false, index: true },
    isPublic: { type: Boolean, default: false, index: true },

    // Creator chooses the Realm they believe best fits the signal. Admin/Owner
    // review can approve or change this value before Nexus publication.
    realmId: { type: Number, enum: [303, 202, 101, 55, 44, 0, null], default: null, index: true },

    // Nexus review workflow. showInNexus means actually published to Nexus;
    // creators submit through nexusReviewStatus instead of setting it directly.
    nexusReviewStatus: {
      type: String,
      enum: ["draft", "in-review", "needs-changes", "approved", "published"],
      default: "draft",
      index: true,
    },
    nexusSubmittedAt: { type: Date, default: null },
    nexusReviewedAt: { type: Date, default: null },
    nexusReviewedBy: { type: String, default: "" },
    nexusReviewNotes: { type: String, default: "" },
    nexusPublishedAt: { type: Date, default: null },
    nexusPublishedBy: { type: String, default: "" },
    nexusUnpublishedAt: { type: Date, default: null },
    nexusUnpublishedBy: { type: String, default: "" },

    // Realm Finder stores a lightweight creative snapshot for editorial review.
    // It is advisory only; realmId remains the creator/admin placement field.
    realmFinderSuggestedRealmId: {
      type: Number,
      enum: [303, 202, 101, 55, 44, 0, null],
      default: null,
    },
    realmFinderSecondaryRealmId: {
      type: Number,
      enum: [303, 202, 101, 55, 44, 0, null],
      default: null,
    },
    realmFinderTraceRealmId: {
      type: Number,
      enum: [303, 202, 101, 55, 44, 0, null],
      default: null,
    },
    realmFinderAlignment: { type: Number, min: 0, max: 100, default: null },
    realmFinderSignals: { type: [String], default: [] },
    realmFinderSummary: { type: String, default: "" },
    realmFinderDominantSignal: { type: String, default: "" },
    realmFinderExplanation: { type: String, default: "" },
    realmFinderScores: {
      realm303: { type: Number, min: 0, max: 100, default: 0 },
      realm202: { type: Number, min: 0, max: 100, default: 0 },
      realm101: { type: Number, min: 0, max: 100, default: 0 },
      realm55: { type: Number, min: 0, max: 100, default: 0 },
      realm44: { type: Number, min: 0, max: 100, default: 0 },
      realm0: { type: Number, min: 0, max: 100, default: 0 },
    },
    realmFinderVersion: { type: String, default: "" },

    showInNexus: { type: Boolean, default: false, index: true },
    nexusRole: { type: String, enum: ["flagship","anchor","public","featured","expansion","vault","premium"], default: "public" },
    isRealmAnchor: { type: Boolean, default: false, index: true },
    isPublicPick: { type: Boolean, default: false, index: true },
    nexusSortOrder: { type: Number, default: 999, index: true },
    lastOpenedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

ReleaseTrackSchema.index({ ownerId: 1, releaseWorldId: 1, trackNumber: 1 });
ReleaseTrackSchema.index(
  { ownerId: 1, releaseWorldId: 1, slug: 1 },
  { unique: true, partialFilterExpression: { releaseWorldId: { $type: "objectId" } } }
);
ReleaseTrackSchema.index(
  { ownerId: 1, slug: 1 },
  { unique: true, partialFilterExpression: { releaseWorldId: null } }
);
ReleaseTrackSchema.index({ ownerId: 1, legacyRegistryId: 1 }, { unique: true, partialFilterExpression: { legacyRegistryId: { $type: "string", $ne: "" } } });
ReleaseTrackSchema.index({ releaseWorldId: 1, status: 1 });
ReleaseTrackSchema.index({ releaseWorldId: 1, visibility: 1, playbackStatus: 1 });
ReleaseTrackSchema.index({ showInNexus: 1, realmId: 1, visibility: 1, playbackStatus: 1, nexusSortOrder: 1 });
ReleaseTrackSchema.index({ ownerId: 1, showInNexus: 1, realmId: 1 });
ReleaseTrackSchema.index({ nexusReviewStatus: 1, nexusSubmittedAt: -1 });

module.exports = mongoose.model("ReleaseTrack", ReleaseTrackSchema);
