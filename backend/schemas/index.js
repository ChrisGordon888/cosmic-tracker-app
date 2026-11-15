const { gql } = require("apollo-server-express");

const typeDefs = gql`
  # 🌟 Sacred Yes
  type SacredYes {
    id: ID!
    userId: String!
    text: String!
    date: String!
  }

  # 🪷 Mood Entry
  type MoodEntry {
    id: ID!
    userId: String!
    mood: Int!
    note: String
    date: String!
  }

  # 🧘 Practice Quest
  type PracticeQuest {
    id: ID!
    userId: String!
    name: String!
    description: String
    repetitions: Int!
    completedReps: Int!
    completed: Boolean!
    date: String!
    ritualId: ID
    ritual: Ritual
  }

  # 🔮 Ritual
  type Ritual {
    id: ID!
    userId: String!
    title: String!
    description: String!
    createdAt: String
    updatedAt: String
  }

  # 👤 USER
  type User {
    id: ID!
    email: String!
    name: String
    image: String
    role: String!
    creatorStatus: String!
    platformPermissions: [String!]!
    creatorAccessOwnerIds: [String!]!

    level: Int!
    xp: Int!
    xpToNextLevel: Int!

    currentRealm: Int!
    unlockedRealms: [Int!]!
    completedTrials: [CompletedTrial!]!
    visitedLocations: [VisitedLocation!]!

    musicStats: MusicStats!
    streaks: Streaks!

    createdAt: String
    updatedAt: String
  }

  # ========================================
  # 🛡️ PLATFORM ADMINISTRATION
  # ========================================

  type PlatformUser {
    id: ID!
    email: String!
    name: String
    image: String
    role: String!
    creatorStatus: String!
    platformPermissions: [String!]!
    creatorAccessOwnerIds: [String!]!
    createdAt: String
    updatedAt: String
  }

  type CompletedTrial {
    realmId: Int!
    trialId: String!
    trialName: String
    stepsCompleted: Int!
    totalSteps: Int!
    isComplete: Boolean!
    completedAt: String
    xpEarned: Int!
  }

  type VisitedLocation {
    realmId: Int!
    locationId: String!
    locationName: String!
    visitedAt: String!
    xpEarned: Int!
  }

  type MusicStats {
    tracksListened: [TrackListen!]!
    totalListeningTime: Int!
    favoriteRealm: Int
    totalTracksUnlocked: Int!
  }

  type TrackListen {
    realmId: Int!
    trackTitle: String!
    artist: String!
    listenCount: Int!
    totalListenTime: Int!
    firstListenedAt: String
    lastListenedAt: String!
    xpEarned: Int!
  }

  type Streaks {
    currentStreak: Int!
    longestStreak: Int!
    lastLoginDate: String
    totalLogins: Int!
  }

  type PublicLeaderboardIdentity {
    id: ID!
    name: String
    image: String
    level: Int!
    xp: Int!
  }

  type LeaderboardEntry {
    rank: Int!
    user: PublicLeaderboardIdentity!
  }

  type XPGainResponse {
    user: User!
    xpGained: Int!
    leveledUp: Boolean!
    newLevel: Int!
    message: String!
  }

  # ========================================
  # 🌱 CREATOR ONBOARDING
  # ========================================

  type CreatorOnboardingProgress {
    status: String!
    completedSteps: [String!]!
    completedCount: Int!
    totalSteps: Int!
    isReadyForActivation: Boolean!
    canSelfActivate: Boolean!
    nextStepId: String
    nextStepLabel: String
    nextStepHref: String
    profileId: ID
    releaseWorldId: ID
    releaseWorldSlug: String
    trackId: ID
  }

  # ========================================
  # 🌌 CREATOR WORLD TYPES
  # ========================================

  type CreativeProfile {
    publicUniverseHref: String
    id: ID!
    ownerId: String!
    artistName: String!
    slug: String!
    displayName: String
    tagline: String
    bio: String
    isPublic: Boolean!
    isFeatured: Boolean!
    featuredReleaseWorldId: ID
    createdAt: String
    updatedAt: String
  }

  type ReleasePublishingIssue {
    code: String!
    message: String!
    severity: String!
    field: String
    href: String
  }

  type ReleasePublishingReadiness {
    ready: Boolean!
    score: Int!
    completedChecks: [String!]!
    blockingIssues: [ReleasePublishingIssue!]!
    warnings: [ReleasePublishingIssue!]!
    profileId: ID
    releaseWorldId: ID!
    trackCount: Int!
    artworkId: ID
  }

  type ReleaseWorld {
    artistUniverseIncluded: Boolean
    publicCreatorHref: String
    publicCanon: Boolean
    id: ID!
    ownerId: String!
    creativeProfileId: ID!
    title: String!
    slug: String!
    releaseType: String!
    status: String!
    visibility: String!
    isFeatured: Boolean!
    oneLineSummary: String
    story: String
    currentFocus: String
    secondFocus: String
    fullDropDate: String
    coverArtUrl: String
    coverAssetId: ID
    createdAt: String
    updatedAt: String
    lastOpenedAt: String
  }

  type DropReleaseWorldResult {
    releaseWorld: ReleaseWorld!
    tracksUpdated: Int!
    tracksSkipped: Int!
    skippedTrackTitles: [String!]!
    message: String!
  }

  type NexusEditorialAccess { canReview: Boolean! canPublish: Boolean! canPlace: Boolean! }
  type EditorialReviewEvidence { id: ID! title: String! body: String meta: String kind: String }
  type NexusReviewItem {
    track: ReleaseTrack!
    releaseWorld: ReleaseWorld!
    creativeProfile: CreativeProfile
    releaseTrackCount: Int!
  }

  type NexusRealmAnchorConfig {
    realmId: Int!
    trackId: ID
  }

  type NexusRealmOrderConfig {
    realmId: Int!
    trackIds: [ID!]!
  }

  type PublicProject { creatorName: String! isSelected: Boolean! world: ReleaseWorld! tracks: [ReleaseTrack!]! realmId: Int }
  type RealmDiscoverySelection { realmId: Int! worldId: ID! }
  type RealmSoundtrackSelection { realmId: Int! worldId: ID! trackId: ID! }
  type EditorialActionAssessment { name: String! allowed: Boolean! reasons: [String!]! }
  type EditorialAssessment { id: ID! kind: String! publicSoundtrack: Boolean publicNexus: Boolean anonymousPlayable: Boolean actions: [EditorialActionAssessment!]! }
  type PublicEditorialDelivery { checkedAt: String! soundtrackIds: [ID!]! samplerIds: [ID!]! nexusIds: [ID!]! discoveryIds: [ID!]! worldIds: [ID!]! spotlightId: ID }
  type EditorialPlacementEvent { action: String destination: String sourceId: String selected: Boolean realmId: Int at: String }

  type NexusEditorialConfig {
    placementHistory: [EditorialPlacementEvent!]
    nexusRealmSamplers: [NexusRealmOrderConfig!]!
    samplerRevision: Int
    soundtrackWithdrawnTrackIds: [ID!]
    realmDiscovery: [RealmDiscoverySelection!]
    realmSoundtracks: [RealmSoundtrackSelection!]
    selectedWorldIds: [ID!]
    id: ID!
    key: String!
    featuredTrackId: ID
    realmAnchors: [NexusRealmAnchorConfig!]!
    realmOrders: [NexusRealmOrderConfig!]!
    updatedBy: String
    createdAt: String
    updatedAt: String
  }

  type RealmFinderScores {
    realm303: Int!
    realm202: Int!
    realm101: Int!
    realm55: Int!
    realm44: Int!
    realm0: Int!
  }

  input RealmFinderScoresInput {
    realm303: Int
    realm202: Int
    realm101: Int
    realm55: Int
    realm44: Int
    realm0: Int
  }

  enum WorkingCoverStyle { minimal atmospheric signal artifact none }

  enum CatalogTreatment { current vault test }
  enum RightsSource { unknown selfProduced freeNonProfit freeForProfit purchased commissioned exclusiveRecorded other }
  enum RightsReview { unknown needsReview recorded }
  type TrackRightsInfo {
    sourceType: RightsSource!
    reviewStatus: RightsReview!
    producerName: String
    sourceUrl: String
    notes: String
    documentationRecorded: Boolean!
    commercialIntent: Boolean
  }
  input TrackRightsInput {
    sourceType: RightsSource!
    reviewStatus: RightsReview!
    producerName: String
    sourceUrl: String
    notes: String
    documentationRecorded: Boolean
    commercialIntent: Boolean
  }
  input TrackVaultInput {
    catalogTreatment: CatalogTreatment
    rightsInfo: TrackRightsInput
    archive: Boolean
  }
  type CreativeRealmDecision { realmId: Int! suggestedRealmId: Int action: String! engineVersion: String! signals: [String!]! at: String! }
  input CreativeRealmDecisionInput { suggestedRealmId: Int action: String! }
  type AudioChange { timeSeconds: Float! deltaDb: Float! }
  input AudioChangeInput { timeSeconds: Float! deltaDb: Float! }
  type AudioFeatureProfile {
    trackId: ID! sourceIdentity: String! audioHash: String! analysisVersion: String! generatedAt: String! toolchain: String! measurementOrigin: String!
    spectralCentroidHz: Float highBandRatio: Float activityRisesPerSecond: Float spectralFrames: Int!
    durationSeconds: Float! sampleRate: Int! channelCount: Int! rmsDbfs: Float! peakDbfs: Float! variationDb: Float! binSeconds: Float!
    rmsEnvelope: [Float!]! peaks: [Float!]! changeCandidates: [AudioChange!]!
  }
  input AudioMeasurementInput {
    spectralCentroidHz: Float highBandRatio: Float activityRisesPerSecond: Float spectralFrames: Int!
    audioHash: String! analysisVersion: String! durationSeconds: Float! sampleRate: Int! channelCount: Int! rmsDbfs: Float! peakDbfs: Float! variationDb: Float! binSeconds: Float!
    rmsEnvelope: [Float!]! peaks: [Float!]! changeCandidates: [AudioChangeInput!]!
  }
  type SongAudioState { source: ReleaseTrack sourceIdentity: String! status: String! profile: AudioFeatureProfile }
  type IntelligenceEvidenceProvenance { engineVersion: String! inputHash: String! }
  type IntelligenceEvidence { id: ID! type: String! subjectId: ID! source: String! summary: String! sourcePath: String! provenance: IntelligenceEvidenceProvenance! timeSeconds: Float line: Int }
  type IntelligenceClaim { id: ID! subjectType: String! subjectId: ID! claimType: String! statement: String! confidence: String! evidenceIds: [String!]! unknowns: [String!]! sourceMode: String! engineVersion: String! inputHash: String! generatedAt: String! }
  type SongReflection { available: Boolean! provider: String! model: String! status: String! inputHash: String! engineVersion: String! promptVersion: String! claims: [IntelligenceClaim!]! evidence: [IntelligenceEvidence!]! questions: [String!]! generatedAt: String errorMessage: String }
  enum LyricsStatus { DRAFT PARTIAL COMPLETE }
  type SongLyrics { text: String! status: LyricsStatus! updatedAt: String }
  input SongLyricsInput { text: String! status: LyricsStatus! }
  type SongMoment { id: ID! timeSeconds: Float! endTimeSeconds: Float type: String! label: String note: String lyricExcerpt: String createdAt: String! updatedAt: String! }
  input SongMomentInput { timeSeconds: Float! endTimeSeconds: Float type: String! label: String note: String lyricExcerpt: String }
  type SongCreatorContext { meaning: String emotionalStart: String emotionalEnd: String referenceNotes: String creatorRole: String }
  input SongCreatorContextInput { meaning: String emotionalStart: String emotionalEnd: String referenceNotes: String creatorRole: String hook: String }
  enum HypothesisResponse { RESONATES INTERESTING NOT_REALLY }
  type HypothesisResponseEvent { response: HypothesisResponse! note: String at: String! }
  type ExperimentSlot { index: Int! trackId: ID available: Boolean! }
  type CreativeExperiment { id: ID! title: String! note: String! slots: [ExperimentSlot!]! provenance: String! createdAt: String! updatedAt: String! }
  input CreativeExperimentInput { id: ID title: String note: String trackIds: [ID!]! }
  type CreativePath { id: ID! a: ID! b: ID! note: String! }
  input CreativePathInput { a: ID! b: ID! note: String }
  type CreativeDirection { targetId: String! value: String! }
  input CreativeDirectionInput { targetId: String! value: String }
  type HypothesisFeedback { statement: String history: [HypothesisResponseEvent!]  id: ID! hypothesisKey: String! subjectType: String! subjectId: ID! hypothesisType: String! engineVersion: String! evidenceHash: String! response: HypothesisResponse! note: String createdAt: String! updatedAt: String! }
  input HypothesisFeedbackInput { statement: String  subjectType: String! subjectId: ID! hypothesisType: String! engineVersion: String! evidenceHash: String! response: HypothesisResponse note: String }
  type ReleaseTrack {
    artistUniverseIncluded: Boolean
    publicCreatorHref: String
    lyrics: SongLyrics
    lyricsUpdatedAt: String
    songMoments: [SongMoment!]
    creatorContext: SongCreatorContext
    publicCanon: Boolean
    creativeSignals: [String!]
    creativeDecisions: [CreativeRealmDecision!]
    catalogTreatment: CatalogTreatment
    rightsInfo: TrackRightsInfo
    artistName: String
    releaseSlug: String
    audioContentHash: String
    sourceFileName: String
    sourceFileSize: Float
    workingCoverStyle: WorkingCoverStyle
    id: ID!
    ownerId: String!
    releaseWorldId: ID
    title: String!
    slug: String!
    trackNumber: Int!
    role: String!
    status: String!
    bpm: Int
    keySignature: String
    mood: String
    hook: String
    notes: String
    audioUrl: String
    previewAudioUrl: String
    platformUrl: String
    artworkUrl: String
    releaseCoverArtUrl: String
    visibility: String!
    accessTier: String!
    canAccessAudio: Boolean!
    accessGate: String!
    legacyRegistryId: String
    legacyReleaseBatch: String
    legacyEnergy: String
    legacyVibe: [String!]!
    legacyBestUse: [String!]!
    legacyImportedAt: String
    playbackStatus: String!
    dropDate: String
    unlockDate: String
    isFocusTrack: Boolean!
    isSecondFocus: Boolean!
    isPublic: Boolean!
    realmId: Int
    showInNexus: Boolean!
    nexusRole: String!
    isRealmAnchor: Boolean!
    isPublicPick: Boolean!
    nexusSortOrder: Int!
    nexusReviewStatus: String!
    nexusSubmittedAt: String
    nexusReviewedAt: String
    nexusReviewedBy: String
    nexusReviewNotes: String
    nexusPublishedAt: String
    nexusPublishedBy: String
    nexusUnpublishedAt: String
    nexusUnpublishedBy: String
    realmFinderSuggestedRealmId: Int
    realmFinderSecondaryRealmId: Int
    realmFinderTraceRealmId: Int
    realmFinderAlignment: Int
    realmFinderSignals: [String!]!
    realmFinderSummary: String
    realmFinderDominantSignal: String
    realmFinderExplanation: String
    realmFinderScores: RealmFinderScores
    realmFinderVersion: String
    createdAt: String
    updatedAt: String
    lastOpenedAt: String
  }

  type MusicCollection {
    id: ID!
    ownerId: String!
    legacyRegistryId: String
    title: String!
    slug: String!
    type: String!
    realmId: Int
    releaseWorldId: ID
    description: String
    story: String
    artworkUrl: String
    trackIds: [ID!]!
    accessTier: String!
    isActive: Boolean!
    sortOrder: Int!
    legacyImportedAt: String
    createdAt: String
    updatedAt: String
  }

  type ReleaseAsset {
    id: ID!
    ownerId: String!
    releaseWorldId: ID!
    trackId: ID
    boardArtifactId: ID
    kind: String!
    usage: String!
    title: String!
    description: String
    url: String!
    fileName: String
    mimeType: String
    size: Int
    isPublic: Boolean!
    createdAt: String
    updatedAt: String
    lastOpenedAt: String
  }

  type BoardArtifact {
    consentConfirmed: Boolean!
    id: ID!
    ownerId: String!
    releaseWorldId: ID!
    kind: String!
    eyebrow: String
    title: String!
    body: String
    meta: String
    href: String
    connectedTrackSlug: String
    position: BoardArtifactPosition!
    style: BoardArtifactStyle!
    isGenerated: Boolean!
    isUserCreated: Boolean!
    isPublic: Boolean!
    pageSection: String
    pageOrder: Int
    createdAt: String
    updatedAt: String
  }

  type BoardArtifactPosition {
    x: Float!
    y: Float!
    rotate: Float!
  }

  type BoardArtifactStyle {
    color: String!
    size: String!
    layer: Int!
  }

  input CreatorOnboardingArtworkInput {
    title: String
    description: String
    url: String!
    fileName: String
    mimeType: String
    size: Int
  }

  input CreatorOnboardingTrackInput {
    title: String!
    slug: String
    role: String
    bpm: Int
    keySignature: String
    mood: String
    hook: String
    notes: String
  }

  input CreatorOnboardingReleaseInput {
    title: String!
    slug: String!
    releaseType: String
    oneLineSummary: String
    story: String
    fullDropDate: String
  }

  input CreatorOnboardingProfileInput {
    artistName: String!
    slug: String!
    displayName: String
    tagline: String
    bio: String
    isPublic: Boolean
  }

  input CreativeProfileInput {
    artistName: String!
    slug: String!
    displayName: String
    tagline: String
    bio: String
    isPublic: Boolean
    isFeatured: Boolean
  }

  input ReleaseWorldInput {
    creativeProfileId: ID!
    title: String!
    slug: String!
    releaseType: String
    status: String
    visibility: String
    isFeatured: Boolean
    oneLineSummary: String
    story: String
    currentFocus: String
    secondFocus: String
    fullDropDate: String
    coverArtUrl: String
    coverAssetId: ID
  }

  input UpdateReleaseWorldInput {
    title: String
    slug: String
    releaseType: String
    status: String
    visibility: String
    isFeatured: Boolean
    oneLineSummary: String
    story: String
    currentFocus: String
    secondFocus: String
    fullDropDate: String
    coverArtUrl: String
    coverAssetId: ID
  }

  input ReleaseTrackInput {
    audioContentHash: String
    sourceFileName: String
    sourceFileSize: Float
    workingCoverStyle: WorkingCoverStyle
    releaseWorldId: ID
    title: String!
    slug: String
    trackNumber: Int
    role: String
    status: String
    bpm: Int
    keySignature: String
    mood: String
    hook: String
    notes: String
    audioUrl: String
    previewAudioUrl: String
    platformUrl: String
    visibility: String
    accessTier: String
    playbackStatus: String
    dropDate: String
    unlockDate: String
    isFocusTrack: Boolean
    isSecondFocus: Boolean
    isPublic: Boolean
    realmId: Int
    showInNexus: Boolean
    nexusRole: String
    isRealmAnchor: Boolean
    isPublicPick: Boolean
    nexusSortOrder: Int
    realmFinderSuggestedRealmId: Int
    realmFinderSecondaryRealmId: Int
    realmFinderTraceRealmId: Int
    realmFinderAlignment: Int
    realmFinderSignals: [String!]
    realmFinderSummary: String
    realmFinderDominantSignal: String
    realmFinderExplanation: String
    realmFinderScores: RealmFinderScoresInput
    realmFinderVersion: String
  }

  input UpdateReleaseTrackInput {
    creativeDecision: CreativeRealmDecisionInput
    workingCoverStyle: WorkingCoverStyle
    title: String
    slug: String
    trackNumber: Int
    role: String
    status: String
    bpm: Int
    keySignature: String
    mood: String
    hook: String
    notes: String
    audioUrl: String
    previewAudioUrl: String
    platformUrl: String
    visibility: String
    accessTier: String
    playbackStatus: String
    dropDate: String
    unlockDate: String
    isFocusTrack: Boolean
    isSecondFocus: Boolean
    isPublic: Boolean
    realmId: Int
    showInNexus: Boolean
    nexusRole: String
    isRealmAnchor: Boolean
    isPublicPick: Boolean
    nexusSortOrder: Int
    realmFinderSuggestedRealmId: Int
    realmFinderSecondaryRealmId: Int
    realmFinderTraceRealmId: Int
    realmFinderAlignment: Int
    realmFinderSignals: [String!]
    realmFinderSummary: String
    realmFinderDominantSignal: String
    realmFinderExplanation: String
    realmFinderScores: RealmFinderScoresInput
    realmFinderVersion: String
  }

  input ReleaseAssetInput {
    releaseWorldId: ID!
    trackId: ID
    boardArtifactId: ID
    kind: String
    usage: String
    title: String!
    description: String
    url: String!
    fileName: String
    mimeType: String
    size: Int
    isPublic: Boolean
  }

  input UpdateReleaseAssetInput {
    trackId: ID
    boardArtifactId: ID
    kind: String
    usage: String
    title: String
    description: String
    url: String
    fileName: String
    mimeType: String
    size: Int
    isPublic: Boolean
  }

  input BoardArtifactInput {
    confirmConsent: Boolean
    withdrawConsent: Boolean
    id: ID
    kind: String!
    eyebrow: String
    title: String!
    body: String
    meta: String
    href: String
    connectedTrackSlug: String
    x: Float!
    y: Float!
    rotate: Float
    color: String
    size: String
    layer: Int
    isGenerated: Boolean
    isUserCreated: Boolean
    isPublic: Boolean
    pageSection: String
    pageOrder: Int
  }

  # Private creator opportunities; no public publication path.
  type OpportunityResult {
    id: ID!
    action: String!
    note: String!
    classification: String!
    recordedAt: String!
  }

  type Opportunity {
    id: ID!
    title: String!
    desiredOutcome: String!
    context: String!
    traction: String!
    status: String!
    releaseWorldId: ID
    nextAction: String!
    followUpOn: String
    results: [OpportunityResult!]!
    createdAt: String!
    updatedAt: String!
  }

  input OpportunityInput {
    title: String!
    desiredOutcome: String!
    context: String
    traction: String!
    releaseWorldId: ID
    nextAction: String!
    followUpOn: String
  }

  input OpportunityResultInput {
    note: String!
    classification: String!
    nextAction: String
    followUpOn: String
  }

  # 📖 Queries
  type PublicCreatorLink { title: String! href: String! }
  type PublicCreatorSong { id: ID! title: String! worldId: ID realmId: Int trackNumber: Int! isFocusTrack: Boolean! publicCanon: Boolean! audioUrl: String }
  type PublicCreatorWorld { id: ID! title: String! slug: String! releaseType: String! summary: String! artwork: String href: String! }
  type PublicCreatorMedia { id: ID! title: String! description: String! url: String! thumbnail: String topic: String! }
  type PublicCreatorUniverse { id: ID! name: String! tagline: String! bio: String! avatarUrl: String heroUrl: String featuredWorldId: ID featuredWorldIds: [ID!]! worlds: [PublicCreatorWorld!]! tracks: [PublicCreatorSong!]! media: [PublicCreatorMedia!]! offers: [PublicCreatorLink!]! }
  type Query {
    publicCreatorUniverse(creatorId: ID!): PublicCreatorUniverse

    myCreativeExperiments: [CreativeExperiment!]!
    myCreativePaths: [CreativePath!]!
    myArtistFeaturedWorldIds: [ID!]!
    myProjectPins: [ID!]!
    myIntelligenceHiddenTrackIds: [ID!]!
    myCreativeDirections: [CreativeDirection!]!
    myAudioProfiles: [AudioFeatureProfile!]!
    songAudioState(trackId: ID!): SongAudioState!
    songReflection(trackId: ID!): SongReflection!
    songReasoningSources(trackId: ID!): ReleaseTrack
    songLabTrack(trackId: ID!): ReleaseTrack
    myHypothesisFeedback: [HypothesisFeedback!]!
    getShareableTrack(id: ID!): ReleaseTrack
    unavailableRegistryTrackIds: [String!]!
    myOpportunities: [Opportunity!]!
    hello: String
    todayMoonPhase: String

    # Sacred Yes
    getSacredYes(date: String!): SacredYes
    allSacredYes: [SacredYes!]!

    # Mood Entries
    getMoodEntry(date: String!): MoodEntry
    allMoodEntries: [MoodEntry!]!

    # Practice Quests
    getDailyQuests(date: String!): [PracticeQuest!]!
    allPracticeQuests: [PracticeQuest!]!

    # Rituals
    allRituals: [Ritual!]!
    getRitual(id: ID!): Ritual

    # Music Multiverse
    me: User
    getUserProgress: User
    getLeaderboard(limit: Int): [LeaderboardEntry!]!
    checkRealmUnlock(realmId: Int!): Boolean!

    # Platform Administration
    platformUsers(
      role: String
      creatorStatus: String
      search: String
    ): [PlatformUser!]!
    platformUser(id: ID!): PlatformUser

    # Creator Onboarding
    getCreatorOnboardingProfile: CreativeProfile
    getCreatorOnboardingRelease: ReleaseWorld
    getCreatorOnboardingTrack: ReleaseTrack
    getCreatorOnboardingArtwork: ReleaseAsset
    getCreatorOnboardingProgress: CreatorOnboardingProgress!

    # Creator Worlds
    myCreativeProfiles: [CreativeProfile!]!
    myReleaseWorlds: [ReleaseWorld!]!
    myReleaseTracks: [ReleaseTrack!]!
    myCatalogTracks: [ReleaseTrack!]!
    getReleasePublishingReadiness(
      releaseWorldId: ID!
    ): ReleasePublishingReadiness!
    getMyReleaseWorld(id: ID!): ReleaseWorld
    getMyReleaseWorldBySlug(slug: String!): ReleaseWorld
    getMyFeaturedReleaseWorld: ReleaseWorld
    getPublicFeaturedReleaseWorld: ReleaseWorld
    getPublicReleaseWorldBySlug(slug: String!, worldId: ID): ReleaseWorld

    nexusEditorialAccess: NexusEditorialAccess!
    nexusReviewEvidence(trackId: ID!): [EditorialReviewEvidence!]!
    nexusReviewQueue(status: String): [NexusReviewItem!]!
    publicProjects(selectedOnly: Boolean = false, discoveryOnly: Boolean = false, realmId: Int, includeNonCanon: Boolean = false): [PublicProject!]!
    editorialStudioAssessment(trackIds: [ID!]!, worldIds: [ID!]!, proposedRealmId: Int): [EditorialAssessment!]!
    publicEditorialDelivery(realmId: Int): PublicEditorialDelivery!
    editorialStudioConfig: NexusEditorialConfig
    nexusEditorialConfig: NexusEditorialConfig!
    nexusPublishedSignals(realmId: Int): [NexusReviewItem!]!
    getReleaseTracks(releaseWorldId: ID!): [ReleaseTrack!]!
    getPublicReleaseTracks(releaseWorldId: ID!): [ReleaseTrack!]!
    getPublicNexusTracks(realmId: Int, nexusOnly: Boolean = false, samplerOnly: Boolean = false): [ReleaseTrack!]!
    getMyFeaturedSignal: ReleaseTrack
    getPublicFeaturedSignal: ReleaseTrack
    getReleaseTrack(id: ID!): ReleaseTrack
    myMusicCollections(includeInactive: Boolean): [MusicCollection!]!

    getReleaseAssets(releaseWorldId: ID!): [ReleaseAsset!]!
    getReleaseAsset(id: ID!): ReleaseAsset

    getBoardArtifacts(releaseWorldId: ID!): [BoardArtifact!]!
    getPublicBoardArtifacts(releaseWorldId: ID!): [BoardArtifact!]!
  }

  # 🛠️ Mutations
  type Mutation {
    saveCreativeExperiment(input: CreativeExperimentInput!): CreativeExperiment!
    deleteCreativeExperiment(id: ID!): Boolean!
    saveCreativePath(input: CreativePathInput!): [CreativePath!]!
    removeCreativePath(id: ID!): [CreativePath!]!
    setMyArtistFeaturedWorldIds(ids: [ID!]!, expectedIds: [ID!]!): [ID!]!
    setMyProjectPins(ids: [ID!]!, expectedIds: [ID!]!): [ID!]!
    setIntelligenceInclusion(trackId: ID!, included: Boolean!): [ID!]!
    saveCreativeDirection(input: CreativeDirectionInput!): [CreativeDirection!]!
    resetCreativeDirections: [CreativeDirection!]!
    saveSongAudioMeasurements(trackId: ID!, sourceIdentity: String!, input: AudioMeasurementInput!): SongAudioState!
    reflectOnSong(trackId: ID!, expectedInputHash: String!): SongReflection!
    saveSongLyrics(trackId: ID!, input: SongLyricsInput!): ReleaseTrack!
    saveSongMoment(trackId: ID!, momentId: ID, input: SongMomentInput!): ReleaseTrack!
    deleteSongMoment(trackId: ID!, momentId: ID!): ReleaseTrack!
    saveSongContext(trackId: ID!, input: SongCreatorContextInput!): ReleaseTrack!
    respondToHypothesis(input: HypothesisFeedbackInput!): HypothesisFeedback
    curatePublicTrack(id: ID!, expectedUpdatedAt: String!, choice: String!, confirmImpact: Boolean!): ReleaseTrack!
    curatePublicWorld(id: ID!, expectedUpdatedAt: String!, selected: Boolean!): ReleaseWorld!
    updateTrackVault(id: ID!, expectedUpdatedAt: String!, input: TrackVaultInput!): ReleaseTrack!
    createOpportunity(input: OpportunityInput!): Opportunity!
    updateOpportunity(id: ID!, input: OpportunityInput!, expectedUpdatedAt: String!): Opportunity!
    recordOpportunityResult(id: ID!, input: OpportunityResultInput!, expectedUpdatedAt: String!): Opportunity!
    # Sacred Yes
    addSacredYes(text: String!, date: String!): SacredYes
    updateSacredYes(id: ID!, text: String!): SacredYes
    deleteSacredYes(id: ID!): SacredYes

    # Mood Entries
    addMoodEntry(mood: Int!, note: String, date: String!): MoodEntry
    updateMoodEntry(id: ID!, mood: Int!, note: String): MoodEntry
    deleteMoodEntry(id: ID!): MoodEntry

    # Practice Quests
    addPracticeQuest(
      name: String!
      description: String
      repetitions: Int!
      date: String!
      ritualId: ID
    ): PracticeQuest

    updatePracticeQuest(
      id: ID!
      name: String
      description: String
      repetitions: Int
      ritualId: ID
    ): PracticeQuest

    updatePracticeQuestProgress(id: ID!, completedReps: Int!): PracticeQuest
    markPracticeQuestComplete(id: ID!): PracticeQuest
    deletePracticeQuest(id: ID!): PracticeQuest

    # Rituals
    addRitual(title: String!, description: String!): Ritual
    updateRitual(id: ID!, title: String!, description: String!): Ritual
    deleteRitual(id: ID!): Ritual

    # Music Multiverse
    startTrial(realmId: Int!, trialId: String!, trialName: String!): User!
    completeTrialStep(realmId: Int!, trialId: String!): XPGainResponse!

    visitLocation(
      realmId: Int!
      locationId: String!
      locationName: String!
    ): XPGainResponse!

    logMusicListen(
      realmId: Int!
      trackTitle: String!
      duration: Int!
    ): XPGainResponse!

    unlockRealm(realmId: Int!): User!
    setCurrentRealm(realmId: Int!): User!
    logDailyLogin: XPGainResponse!

    # Publishing
    publishDueScheduledReleaseWorld(releaseWorldId: ID!): ReleaseWorld!
    publishReleaseWorld(
      releaseWorldId: ID!
    ): ReleaseWorld!
    dropReleaseWorld(
      releaseWorldId: ID!
    ): DropReleaseWorldResult!
    unpublishReleaseWorld(
      releaseWorldId: ID!
    ): ReleaseWorld!
    scheduleReleaseWorld(
      releaseWorldId: ID!
      publishAt: String!
    ): ReleaseWorld!
    cancelScheduledReleaseWorld(
      releaseWorldId: ID!
    ): ReleaseWorld!
    restoreReleaseWorld(
      releaseWorldId: ID!
    ): ReleaseWorld!

    # Creator Onboarding
    beginCreatorOnboarding: PlatformUser!
    activateMyCreatorAccount: PlatformUser!

    saveCreatorOnboardingProfile(
      input: CreatorOnboardingProfileInput!
    ): CreativeProfile!
    saveCreatorOnboardingRelease(
      input: CreatorOnboardingReleaseInput!
    ): ReleaseWorld!
    saveCreatorOnboardingTrack(
      input: CreatorOnboardingTrackInput!
    ): ReleaseTrack!
    saveCreatorOnboardingArtwork(
      input: CreatorOnboardingArtworkInput!
    ): ReleaseAsset!

    # Platform Administration
    inviteCreator(userId: ID!): PlatformUser!
    activateCreator(userId: ID!): PlatformUser!
    suspendCreator(userId: ID!): PlatformUser!
    restoreCreator(userId: ID!): PlatformUser!
    setCreatorStatus(userId: ID!, creatorStatus: String!): PlatformUser!
    setPlatformRole(userId: ID!, role: String!): PlatformUser!
    setPlatformPermissions(userId: ID!, permissions: [String!]!): PlatformUser!
    grantAdminCreatorAccess(adminUserId: ID!, creatorUserId: ID!): PlatformUser!
    revokeAdminCreatorAccess(adminUserId: ID!, creatorUserId: ID!): PlatformUser!

    # Creator Worlds
    createCreativeProfile(input: CreativeProfileInput!): CreativeProfile!
    createReleaseWorld(input: ReleaseWorldInput!): ReleaseWorld!
    updateReleaseWorld(id: ID!, input: UpdateReleaseWorldInput!): ReleaseWorld!
    archiveReleaseWorld(id: ID!): ReleaseWorld!
    setFeaturedReleaseWorld(releaseWorldId: ID!): ReleaseWorld!

    createReleaseTrack(input: ReleaseTrackInput!): ReleaseTrack!
    setTrackCreativeSignal(id: ID!, signal: String!, enabled: Boolean!): ReleaseTrack!
    setTrackArtistPresentation(id: ID!, included: Boolean!, expectedUpdatedAt: String!): ReleaseTrack!
    setWorldArtistPresentation(id: ID!, included: Boolean!, expectedUpdatedAt: String!): ReleaseWorld!
    updateReleaseTrack(id: ID!, input: UpdateReleaseTrackInput!): ReleaseTrack!
    deleteCatalogTrack(trackId: ID!): ReleaseTrack!
    attachTrackToReleaseWorld(trackId: ID!, releaseWorldId: ID!): ReleaseTrack!
    repairCatalogTrackProjectLink(trackId: ID!): ReleaseTrack!
    createSingleFromTrack(trackId: ID!): ReleaseWorld!
    deleteReleaseTrack(id: ID!): ReleaseTrack
    submitTrackForNexusReview(trackId: ID!): ReleaseTrack!
    reviewNexusSubmission(
      trackId: ID!
      decision: String!
      realmId: Int
      notes: String
    ): ReleaseTrack!
    publishTrackToNexus(trackId: ID!): ReleaseTrack!
    unpublishTrackFromNexus(trackId: ID!, notes: String): ReleaseTrack!
    setNexusRealmSampler(realmId: Int!, trackIds: [ID!]!, expectedRevision: Int!): NexusEditorialConfig!
    setRealmDiscovery(worldId: ID!, realmId: Int!, selected: Boolean!): NexusEditorialConfig!
    setRealmSoundtrack(trackId: ID!, realmId: Int!, selected: Boolean!): NexusEditorialConfig!
    setNexusProjectSelection(worldId: ID!, selected: Boolean!): NexusEditorialConfig!
    setNexusFeaturedSignal(trackId: ID!): NexusEditorialConfig!
    setNexusRealmAnchor(realmId: Int!, trackId: ID!): NexusEditorialConfig!
    setNexusRealmOrder(realmId: Int!, orderedTrackIds: [ID!]!): NexusEditorialConfig!
    setFeaturedSignal(trackId: ID!): ReleaseTrack!
    reorderReleaseTracks(
      releaseWorldId: ID!
      orderedTrackIds: [ID!]!
    ): [ReleaseTrack!]!

    createReleaseAsset(input: ReleaseAssetInput!): ReleaseAsset!
    updateReleaseAsset(id: ID!, input: UpdateReleaseAssetInput!): ReleaseAsset!
    deleteReleaseAsset(id: ID!, deleteBlob: Boolean): ReleaseAsset

    saveBoardArtifacts(
      releaseWorldId: ID!
      artifacts: [BoardArtifactInput!]!
    ): [BoardArtifact!]!
  }
`;

module.exports = typeDefs;