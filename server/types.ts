export interface PerformanceScores {
  pacing: number;
  textOverlay: number;
  audio: number;
  clarity: number;
}

export interface HookRubricItem {
  id: "pattern_interrupt" | "curiosity_triggers" | "specificity_stakes" | "delivery_fit";
  label: string;
  score: number;
  maxScore: 25;
  evidence: string;
  reason: string;
}

export interface FactorDetailItem {
  key: keyof PerformanceScores;
  label: string;
  score: number;
  measuredScore: number;
  evidence: string;
  strength: string;
  improvement: string;
}

export interface AnalysisTelemetry {
  wordCount: number;
  charCount: number;
  sentenceCount: number;
  avgWordsPerSentence: number;
  estimatedDurationSec: number;
  openingHookText: string;
  openingWordCount: number;
  openingSecondsEst: number;
  hookPattern: string;
  psychTriggers: string[];
  visualCueCount: number;
  spokenCueCount: number;
  ctaPresent: boolean;
  fillerMatches: string[];
  numberCount: number;
  hasStructuredBeats: boolean;
  sentenceLengthVariance: number;
  detectedLanguageHint: "English" | "Tanglish" | "Tamil" | "Mixed";
}

export interface VideoAnalysisResult {
  summary: string;
  hookAnalysis: string;
  hookScore: number;
  contentType: string;
  contentApproach?: string;
  hookPattern?: string;
  psychTriggers?: string[];
  hookBreakdown?: HookRubricItem[];
  factorDetails?: FactorDetailItem[];
  telemetry?: AnalysisTelemetry;
  scoringMode?: "realtime-hybrid";
  analyzedAt?: string;
  performanceScores: PerformanceScores;
  performanceFactors: string[];
}

export interface ContentIdea {
  title: string;
  angle: string;
}

export interface ScriptTimelineRow {
  time: string;
  visual: string;
  voiceover: string;
  onScreenText: string;
}

export type ContentTone = "Conversational" | "Bold" | "Educational" | "Storytelling";

export type ContentLanguage = "English" | "Tanglish" | "Tamil";

export interface ContentPreferences {
  tone: ContentTone;
  language: ContentLanguage;
  niche: string;
}

export interface ImprovedScript {
  rewritten: string;
  whatChanged: string[];
}

export interface UpdatedScript {
  label: string;
  focus: string;
  script: string;
  whatImproved: string[];
}

export interface ContentGenerationResult {
  updatedScripts?: UpdatedScript[];
  improvedScript?: ImprovedScript;
  ideas: [ContentIdea, ContentIdea];
  hooks: [string, string, string];
  scriptTimeline: ScriptTimelineRow[];
  caption: string;
  hashtags: string[];
}

export interface ApiErrorBody {
  error: string;
  code: string;
}

export type FactoryAspectRatio = "16:9" | "9:16" | "1:1";

export type FactoryProductionMode = "autonomous" | "manual" | "semi-auto";

export interface FactoryUnderstanding {
  meaning: string;
  context: string;
  tone: string;
  detectedLanguage: string;
  characters: string[];
  storytellingStructure: string;
  targetAudience: string;
  pacingSummary: string;
}

export interface FactoryScene {
  id: string;
  sceneNumber: number;
  title: string;
  description: string;
  characters: string[];
  environment: string;
  action: string;
  imagePrompt: string;
  videoPrompt: string;
  cameraMovement: string;
  visualStyle: string;
  lighting: string;
  durationSec: number;
  voiceover: string;
  dialogue: string;
  bgm: string;
  sfx: string;
}

export interface FactoryAudioPlan {
  overallMusicDirection: string;
  mood: string;
  tempoBpm: number;
  voicePersona: string;
  keySfxCues: string[];
}

export interface FactoryAnalyzeResponse {
  projectTitle: string;
  analysis: VideoAnalysisResult;
  understanding: FactoryUnderstanding;
  scenes: FactoryScene[];
  audioPlan: FactoryAudioPlan;
  source: {
    type: "text";
    text: string;
    aspectRatio: FactoryAspectRatio;
    mode: FactoryProductionMode;
    visualStyle: string;
  };
}

export interface FactoryCapabilityStatus {
  textAnalysisReady: boolean;
  sceneExtractionReady: boolean;
  ttsReady: boolean;
  imageGenerationReady: boolean;
  videoGenerationReady: boolean;
  musicGenerationReady: boolean;
  textModel: string;
  ttsModel: string;
  mediaTierNotice: string;
}

