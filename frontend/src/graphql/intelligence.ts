import { gql } from '@apollo/client';
// Existing authenticated owner queries only. No audio or rights documents are fetched.
export const INTELLIGENCE_SOURCES=gql`
 query IntelligenceSources {
  myIntelligenceHiddenTrackIds
  myCreativeExperiments { id title note provenance createdAt updatedAt slots { index trackId available } }
  myCreativePaths { id a b note }
  myCreativeDirections { targetId value }
  myHypothesisFeedback { hypothesisKey response note statement engineVersion evidenceHash updatedAt history { response note at } }
  myCatalogTracks { artistUniverseIncluded playbackStatus accessTier audioUrl previewAudioUrl unlockDate dropDate  slug nexusReviewStatus realmFinderScores { realm303 realm202 realm101 realm55 realm44 realm0 } realmFinderSuggestedRealmId realmFinderSecondaryRealmId lyricsUpdatedAt songMoments { id timeSeconds endTimeSeconds type label note lyricExcerpt createdAt updatedAt } creatorContext { meaning emotionalStart emotionalEnd referenceNotes creatorRole } id ownerId title artworkUrl releaseWorldId trackNumber realmId creativeSignals realmFinderSignals mood hook notes bpm keySignature role isFocusTrack visibility publicCanon status catalogTreatment updatedAt }
  myReleaseWorlds { visibility  id ownerId title slug story oneLineSummary status updatedAt }
 }
`;

export const SAVE_SONG_CONTEXT=gql`
 mutation SaveSongContext($trackId:ID!,$input:SongCreatorContextInput!){saveSongContext(trackId:$trackId,input:$input){id creatorContext { meaning emotionalStart emotionalEnd referenceNotes creatorRole } hook}}
`;
export const RESPOND_TO_HYPOTHESIS=gql`
 mutation RespondToHypothesis($input:HypothesisFeedbackInput!){respondToHypothesis(input:$input){hypothesisKey response note}}
`;

export const SONG_LAB_SOURCE=gql`
 query SongLabSource($trackId:ID!){songLabTrack(trackId:$trackId){id ownerId title realmId audioUrl previewAudioUrl canAccessAudio playbackStatus accessTier visibility unlockDate dropDate sourceFileSize}}
`;
export const SAVE_SONG_MOMENT=gql`
 mutation SaveSongMoment($trackId:ID!,$momentId:ID,$input:SongMomentInput!){saveSongMoment(trackId:$trackId,momentId:$momentId,input:$input){id songMoments { id timeSeconds endTimeSeconds type label note lyricExcerpt createdAt updatedAt }}}
`;
export const DELETE_SONG_MOMENT=gql`
 mutation DeleteSongMoment($trackId:ID!,$momentId:ID!){deleteSongMoment(trackId:$trackId,momentId:$momentId){id songMoments { id timeSeconds endTimeSeconds type label note lyricExcerpt createdAt updatedAt }}}
`;

export const SONG_REASONING_SOURCES=gql`
 query SongReasoningSources($trackId:ID!){songReasoningSources(trackId:$trackId){id ownerId lyrics { text status updatedAt }}}
`;
export const SAVE_SONG_LYRICS=gql`
 mutation SaveSongLyrics($trackId:ID!,$input:SongLyricsInput!){saveSongLyrics(trackId:$trackId,input:$input){id lyrics { text status updatedAt } lyricsUpdatedAt}}
`;

export const SONG_REFLECTION=gql`
 query SongReflection($trackId:ID!){songReflection(trackId:$trackId){available provider model status inputHash engineVersion promptVersion generatedAt errorMessage questions claims { id subjectType subjectId claimType statement confidence evidenceIds unknowns sourceMode engineVersion inputHash generatedAt } evidence { id type subjectId source summary sourcePath timeSeconds line provenance { engineVersion inputHash } }}}
`;
export const REFLECT_ON_SONG=gql`
 mutation ReflectOnSong($trackId:ID!,$expectedInputHash:String!){reflectOnSong(trackId:$trackId,expectedInputHash:$expectedInputHash){available provider model status inputHash engineVersion promptVersion generatedAt errorMessage questions claims { id subjectType subjectId claimType statement confidence evidenceIds unknowns sourceMode engineVersion inputHash generatedAt } evidence { id type subjectId source summary sourcePath timeSeconds line provenance { engineVersion inputHash } }}}
`;

export const SONG_AUDIO_STATE=gql`
 query SongAudioState($trackId:ID!){songAudioState(trackId:$trackId){sourceIdentity status profile { trackId sourceIdentity audioHash analysisVersion generatedAt toolchain measurementOrigin spectralCentroidHz highBandRatio activityRisesPerSecond spectralFrames durationSeconds sampleRate channelCount rmsDbfs peakDbfs variationDb binSeconds rmsEnvelope peaks changeCandidates {timeSeconds deltaDb} }}}
`;
export const AUDIO_ANALYSIS_SOURCE=gql`
 query AudioAnalysisSource($trackId:ID!){songAudioState(trackId:$trackId){sourceIdentity status source {id ownerId audioUrl audioContentHash sourceFileSize canAccessAudio}}}
`;
export const SAVE_AUDIO_MEASUREMENTS=gql`
 mutation SaveAudioMeasurements($trackId:ID!,$sourceIdentity:String!,$input:AudioMeasurementInput!){saveSongAudioMeasurements(trackId:$trackId,sourceIdentity:$sourceIdentity,input:$input){sourceIdentity status profile {trackId sourceIdentity audioHash analysisVersion generatedAt toolchain measurementOrigin spectralCentroidHz highBandRatio activityRisesPerSecond spectralFrames durationSeconds sampleRate channelCount rmsDbfs peakDbfs variationDb binSeconds rmsEnvelope peaks changeCandidates {timeSeconds deltaDb}}}}
`;

export const SAVE_CREATIVE_DIRECTION=gql`mutation SaveCreativeDirection($input:CreativeDirectionInput!){saveCreativeDirection(input:$input){targetId value}}`;
export const RESET_CREATIVE_DIRECTIONS=gql`mutation ResetCreativeDirections{resetCreativeDirections{targetId value}}`;

export const SAVE_CREATIVE_PATH=gql`mutation SaveCreativePath($input:CreativePathInput!){saveCreativePath(input:$input){id a b note}}`;
export const REMOVE_CREATIVE_PATH=gql`mutation RemoveCreativePath($id:ID!){removeCreativePath(id:$id){id a b note}}`;

export const SET_INTELLIGENCE_INCLUSION=gql`mutation SetIntelligenceInclusion($trackId:ID!,$included:Boolean!){setIntelligenceInclusion(trackId:$trackId,included:$included)}`;

export const SAVE_CREATIVE_EXPERIMENT=gql`mutation SaveCreativeExperiment($input:CreativeExperimentInput!){saveCreativeExperiment(input:$input){id title note provenance createdAt updatedAt slots {index trackId available}}}`;
export const DELETE_CREATIVE_EXPERIMENT=gql`mutation DeleteCreativeExperiment($id:ID!){deleteCreativeExperiment(id:$id)}`;

// Optional measurements must never block the owner catalog.
export const INTELLIGENCE_AUDIO_PROFILES=gql`query IntelligenceAudioProfiles { myAudioProfiles { trackId sourceIdentity analysisVersion rmsDbfs durationSeconds spectralCentroidHz highBandRatio activityRisesPerSecond spectralFrames } }`;
