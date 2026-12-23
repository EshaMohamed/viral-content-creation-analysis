export type FactorKey = "pacing" | "textOverlay" | "audio" | "clarity";

export interface ScriptTelemetry {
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

export interface HookRubricCriterion {
  id: "pattern_interrupt" | "curiosity_triggers" | "specificity_stakes" | "delivery_fit";
  label: string;
  score: number;
  maxScore: 25;
  evidence: string;
  reason: string;
}

export interface FactorBreakdownDetail {
  key: FactorKey;
  label: string;
  score: number;
  measuredScore: number;
  evidence: string;
  strength: string;
  improvement: string;
}

export interface RealTimeScriptAnalysis {
  isReady: boolean;
  telemetry: ScriptTelemetry;
  hookScore: number;
  hookBandLabel: "Strong hook" | "Solid opener" | "Weak opening hook";
  hookBreakdown: HookRubricCriterion[];
  performanceScores: Record<FactorKey, number>;
  factorDetails: FactorBreakdownDetail[];
  summaryNote: string;
}

const TAMIL_SCRIPT_RE = /[\u0B80-\u0BFF]/;

const TANGLISH_HINTS = [
  "pannunga", "panradhu", "poyum", "indha", "idhu", "andha", "epdi", "eppadi",
  "irukku", "irukkum", "sollunga", "parunga", "paaru", "kudunga", "illama",
  "mattum", "kuraiyala", "innaiku", "inniku", "naama", "neenga", "unga",
  "ungalukku", "enakku", "venum", "vendaam", "kudadhu", "poodhum", "yella",
  "romba", "semma", "machi", "nanba", "bro", "amma", "appa", "theriyuma",
  "mukkium", "mukkiyam", "thappu", "nalla", "konjam", "seri", "aana", "apram",
];

const VISUAL_CUE_RE =
  /\b(scene|shot|cut|zoom|camera|angle|close-up|closeup|wide|pan|dolly|tracking|lighting|light|glow|neon|screen|monitor|frame|visual|b-roll|overlay|caption|text|subtitle|reveal|fade|transition|robot|studio|background|animation|fly|flies|flying|color|dark|bright|focus|blur|slow-mo|timelapse|pov|split-screen)\b/gi;

const SPOKEN_CUE_RE =
  /\b(voiceover|vo|narrator|dialogue|speak|say|says|said|ask|listen|hear|sound|sfx|bgm|music|beat|whisper|shout|pause|tone|sollunga|kekka|kettukonga)\b|[\u0B9A\u0BCA\u0BB2]/gi;

const CTA_RE =
  /\b(save|share|follow|comment|subscribe|like|bookmark|try|start|stop|check|click|tap|dm|watch|send|tag|download|join|swipe|reply|link|bio|next week|today|now)\b|\b(save pannunga|follow pannunga|share pannunga|comment pannunga|stop pannunga|try pannunga|parunga|sollunga)\b|(சேமி|பகிரு|பின்தொட|கமெண்ட்|பாருங்க|செய்யுங்க)/i;

const FILLER_PATTERNS: Array<{ label: string; re: RegExp }> = [
  { label: "hi guys", re: /\bhi guys\b/i },
  { label: "hello everyone", re: /\bhello everyone\b/i },
  { label: "hey everyone", re: /\bhey everyone\b/i },
  { label: "welcome back", re: /\bwelcome back\b/i },
  { label: "today i'm going to", re: /\btoday i(?:'m| am) going to\b/i },
  { label: "in this video", re: /\bin this video\b/i },
  { label: "basically", re: /\bbasically\b/i },
  { label: "actually", re: /\bactually\b/i },
  { label: "literally", re: /\bliterally\b/i },
  { label: "you know", re: /\byou know\b/i },
  { label: "kind of", re: /\bkind of\b/i },
  { label: "sort of", re: /\bsort of\b/i },
  { label: "vanakkam ellarum", re: /\bvanakkam ellarum\b/i },
];

const HOOK_TRIGGER_RULES: Array<{ name: string; re: RegExp }> = [
  {
    name: "Loss Aversion / Mistakes",
    re: /\b(mistake|mistakes|stop|wrong|never|avoid|ruin|waste|wasting|losing|lose|fail|trap|skip|myth|lie|regret|kuraiyala|thappu|pannadhe|vendaam|illama)\b|(தவறு|நிறுத்து|தவிர்)/i,
  },
  {
    name: "Curiosity Gap",
    re: /\b(secret|hidden|nobody|truth|why|how|what if|revealed|surprise|twist|discover|real reason|before you|until you|theriyuma|epdi|eppadi|ragasiyam)\b|(ஏன்|எப்படி|தெரியுமா|ரகசியம்)/i,
  },
  {
    name: "Urgency / Speed",
    re: /\b(immediately|immediate|now|today|right now|fast|seconds|minute|minutes|instant|overnight|before it's too late|urgent|quick|under \d+)\b|\b(immediate-a|udane|ippo|sekiram)\b|(உடனே|இப்போது|விரைவில்)/i,
  },
  {
    name: "Direct Address",
    re: /\b(you|your|you're|yourself|your team|creators|founders|beginners|students|developers)\b|\b(neenga|unga|ungalukku|pannunga|parunga)\b|(நீங்கள்|உங்கள்|நீ)/i,
  },
  {
    name: "Contrast / Transformation",
    re: /\b(instead of|vs|versus|but|without|from .* to|before .* after|one .* three|single|changed|transform|upgrade)\b/i,
  },
  {
    name: "Visual Spectacle",
    re: /\b(cinematic|glowing|futuristic|robot|flies|activates|explodes|reveals|hologram|3d|neon|ai factory|watch how)\b/i,
  },
  {
    name: "Authority / Proof",
    re: /\b(proven|tested|step-by-step|framework|exact|blueprint|system|data|study|hours every week|percent|%)\b/i,
  },
];

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Math.round(n)));
}

function splitWords(text: string): string[] {
  return text
    .trim()
    .split(/\s+/)
    .filter((w) => w.length > 0);
}

function splitSentences(text: string): string[] {
  const cleaned = text.replace(/\r\n/g, "\n").trim();
  if (!cleaned) return [];
  return cleaned
    .split(/(?<=[.!?।])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}

function detectLanguageHint(text: string): ScriptTelemetry["detectedLanguageHint"] {
  const hasTamilChars = TAMIL_SCRIPT_RE.test(text);
  const lower = text.toLowerCase();
  const latinWords = lower.match(/[a-z]+/g) ?? [];
  const tanglishHits = latinWords.filter((w) => TANGLISH_HINTS.includes(w)).length;

  if (hasTamilChars && latinWords.length > 3) return "Mixed";
  if (hasTamilChars) return "Tamil";
  if (tanglishHits >= 2 || (tanglishHits >= 1 && /pann|unga|illa|kurai/.test(lower))) {
    return "Tanglish";
  }
  return "English";
}

function detectHookPattern(opening: string, fullText: string): string {
  const lowerOpen = opening.toLowerCase();
  if (opening.includes("?")) return "Question Hook";
  if (/\b(stop|never|don't|dont|avoid|mistake|mistakes|wrong|waste)\b/i.test(lowerOpen)) {
    return "Warning / Mistake Interrupt";
  }
  if (/\b\d+\b/.test(opening)) return "Numbered Promise Hook";
  if (/^scene\s*1\b|\b(0\s*[–-]\s*3\s*s|cinematic|camera flies|fade in|open on)\b/i.test(lowerOpen)) {
    return "Visual Story Scene";
  }
  if (/\b(secret|truth|nobody|why|how|what if|watch how|imagine)\b/i.test(lowerOpen)) {
    return "Curiosity Gap Opener";
  }
  if (/\b(hi guys|hello everyone|hey guys|welcome back|today i|in this video)\b/i.test(lowerOpen)) {
    return "Slow Intro (Needs Rewrite)";
  }
  if (/\b(first one|step 1|number 1)\b/i.test(fullText.toLowerCase())) {
    return "Listicle Framework";
  }
  return "Direct Statement Opener";
}

export function extractScriptTelemetry(rawText: string): ScriptTelemetry {
  const text = rawText.trim();
  const words = splitWords(text);
  const sentences = splitSentences(text);
  const wordCount = words.length;
  const sentenceCount = Math.max(sentences.length, wordCount > 0 ? 1 : 0);
  const avgWordsPerSentence =
    sentenceCount > 0 ? Math.round((wordCount / sentenceCount) * 10) / 10 : 0;

  // Natural short-form narration pace ≈ 2.4 words/sec (~144 WPM)
  const estimatedDurationSec = wordCount > 0 ? Math.max(2, Math.round(wordCount / 2.4)) : 0;

  const firstSentence = sentences[0] ?? text;
  const openingWords = splitWords(firstSentence).slice(0, 18);
  const openingHookText =
    openingWords.join(" ").trim() + (splitWords(firstSentence).length > 18 ? "…" : "");
  const openingWordCount = Math.min(splitWords(firstSentence).length, wordCount);
  const openingSecondsEst =
    openingWordCount > 0 ? Math.round((openingWordCount / 2.4) * 10) / 10 : 0;

  const visualMatches = text.match(VISUAL_CUE_RE) ?? [];
  const spokenMatches = text.match(SPOKEN_CUE_RE) ?? [];
  const numberMatches = text.match(/\b\d+(?:\.\d+)?%?\b/g) ?? [];

  const fillerMatches = FILLER_PATTERNS.filter((p) => p.re.test(text)).map((p) => p.label);

  const psychTriggers = HOOK_TRIGGER_RULES.filter((r) => r.re.test(text)).map((r) => r.name);
  if (numberMatches.length > 0 && !psychTriggers.includes("Specific Numbers")) {
    psychTriggers.unshift("Specific Numbers");
  }

  const hasStructuredBeats =
    /\b(scene\s*\d|first\s*(one)?|second|third|step\s*\d|0\s*[–-]\s*3|voiceover:|hook:|cta:)\b/i.test(
      text,
    ) || sentences.length >= 3;

  // Standard deviation of sentence word counts (rhythm contrast)
  let sentenceLengthVariance = 0;
  if (sentences.length >= 2) {
    const lens = sentences.map((s) => splitWords(s).length);
    const mean = lens.reduce((a, b) => a + b, 0) / lens.length;
    const sqDiff = lens.reduce((sum, l) => sum + (l - mean) ** 2, 0) / lens.length;
    sentenceLengthVariance = Math.round(Math.sqrt(sqDiff) * 10) / 10;
  }

  return {
    wordCount,
    charCount: text.length,
    sentenceCount,
    avgWordsPerSentence,
    estimatedDurationSec,
    openingHookText,
    openingWordCount,
    openingSecondsEst,
    hookPattern: text ? detectHookPattern(firstSentence, text) : "Waiting for script",
    psychTriggers: psychTriggers.slice(0, 6),
    visualCueCount: visualMatches.length,
    spokenCueCount: spokenMatches.length,
    ctaPresent: CTA_RE.test(text),
    fillerMatches,
    numberCount: numberMatches.length,
    hasStructuredBeats,
    sentenceLengthVariance,
    detectedLanguageHint: detectLanguageHint(text),
  };
}

export function analyzeScriptRealTime(rawText: string): RealTimeScriptAnalysis {
  const text = rawText.trim();
  const telemetry = extractScriptTelemetry(text);

  if (text.length < 10 || telemetry.wordCount < 3) {
    return {
      isReady: false,
      telemetry,
      hookScore: 0,
      hookBandLabel: "Weak opening hook",
      hookBreakdown: [
        {
          id: "pattern_interrupt",
          label: "Pattern Interrupt",
          score: 0,
          maxScore: 25,
          evidence: "",
          reason: "Type at least 10 characters to measure your opening line.",
        },
        {
          id: "curiosity_triggers",
          label: "Curiosity & Triggers",
          score: 0,
          maxScore: 25,
          evidence: "",
          reason: "Triggers appear as soon as your hook is entered.",
        },
        {
          id: "specificity_stakes",
          label: "Specificity & Stakes",
          score: 0,
          maxScore: 25,
          evidence: "",
          reason: "Add numbers, timeframes, or clear outcomes for concrete scoring.",
        },
        {
          id: "delivery_fit",
          label: "0–3s Delivery Fit",
          score: 0,
          maxScore: 25,
          evidence: "",
          reason: "Measures whether the opener lands inside the first 3–5 seconds.",
        },
      ],
      performanceScores: {
        pacing: 0,
        textOverlay: 0,
        audio: 0,
        clarity: 0,
      },
      factorDetails: [
        {
          key: "pacing",
          label: "Edit pacing",
          score: 0,
          measuredScore: 0,
          evidence: "",
          strength: "Waiting for script input.",
          improvement: "Write 3+ punchy beats to evaluate pacing.",
        },
        {
          key: "textOverlay",
          label: "Visual & text cues",
          score: 0,
          measuredScore: 0,
          evidence: "",
          strength: "Waiting for script input.",
          improvement: "Include scene actions, numbers, or screen text cues.",
        },
        {
          key: "audio",
          label: "Spoken flow",
          score: 0,
          measuredScore: 0,
          evidence: "",
          strength: "Waiting for script input.",
          improvement: "Use natural spoken phrasing and clear punctuation.",
        },
        {
          key: "clarity",
          label: "Message clarity",
          score: 0,
          measuredScore: 0,
          evidence: "",
          strength: "Waiting for script input.",
          improvement: "Lead with one clear promise and end with a crisp action.",
        },
      ],
      summaryNote: "Paste or write a script to see live real-time scoring.",
    };
  }

  const openingLower = telemetry.openingHookText.toLowerCase();
  const hasSlowIntro =
    /\b(hi guys|hello everyone|hey guys|welcome back|today i|in this video|vanakkam ellarum)\b/i.test(
      openingLower,
    );

  // 1. Pattern Interrupt (0–25)
  let patternScore = 10;
  if (hasSlowIntro) {
    patternScore = 5;
  } else {
    if (telemetry.openingHookText.includes("?")) patternScore += 7;
    if (/\b(stop|never|don't|dont|mistake|mistakes|wrong|waste|secret|truth|nobody|why|watch)\b/i.test(openingLower)) {
      patternScore += 8;
    }
    if (/^scene\s*1\b|\b(cinematic|camera|glowing|flies)\b/i.test(openingLower)) {
      patternScore += 6;
    }
    if (/\b\d+\b/.test(telemetry.openingHookText)) {
      patternScore += 4;
    }
  }
  patternScore = clamp(patternScore, 4, 25);

  const patternReason = hasSlowIntro
    ? "Greeting/intro phrase delays the hook past the scroll window."
    : patternScore >= 19
      ? `Strong ${telemetry.hookPattern.toLowerCase()} breaks viewer scroll early.`
      : patternScore >= 13
        ? `Clear ${telemetry.hookPattern.toLowerCase()} — sharpen the first 5 words for higher tension.`
        : "Opening reads neutral. Try a bold warning, question, or concrete visual shift.";

  // 2. Curiosity & Psychological Triggers (0–25)
  const triggerCount = telemetry.psychTriggers.length;
  const curiosityScore = clamp(6 + triggerCount * 4.5, 5, 25);
  const curiosityReason =
    triggerCount >= 3
      ? `Stacks ${triggerCount} triggers: ${telemetry.psychTriggers.slice(0, 3).join(", ")}.`
      : triggerCount >= 1
        ? `Detected: ${telemetry.psychTriggers.join(", ")}. Adding stakes or contrast raises pull.`
        : "No strong curiosity, urgency, or loss-aversion trigger detected yet.";

  // 3. Specificity & Stakes (0–25)
  let specScore = 7;
  specScore += Math.min(9, telemetry.numberCount * 3.5);
  if (telemetry.visualCueCount >= 2) specScore += 4;
  if (/\b(mistake|waste|hours|seconds|week|weight|save|growth|revenue|result|workflow|clarity|routine)\b/i.test(text)) {
    specScore += 5;
  }
  specScore = clamp(specScore, 5, 25);
  const specReason =
    telemetry.numberCount > 0
      ? `Uses ${telemetry.numberCount} specific number/metric cue${telemetry.numberCount > 1 ? "s" : ""} for concrete framing.`
      : "No numbers or measurable timeframes detected. Add a count, time, or concrete outcome.";

  // 4. 0–3s Delivery Fit (0–25)
  let fitScore = 12;
  if (telemetry.openingWordCount >= 6 && telemetry.openingWordCount <= 14) {
    fitScore = 24;
  } else if (telemetry.openingWordCount >= 4 && telemetry.openingWordCount <= 18) {
    fitScore = 19;
  } else if (telemetry.openingWordCount > 18) {
    fitScore = clamp(24 - (telemetry.openingWordCount - 14) * 1.1, 7, 18);
  } else {
    fitScore = 11;
  }
  if (telemetry.openingSecondsEst > 6.5) fitScore = Math.max(6, fitScore - 4);
  fitScore = clamp(fitScore, 5, 25);
  const fitReason = `Opening line is ${telemetry.openingWordCount} words (~${telemetry.openingSecondsEst}s spoken). Ideal 0–3s punch is 6–14 words.`;

  const hookBreakdown: HookRubricCriterion[] = [
    {
      id: "pattern_interrupt",
      label: "Pattern Interrupt",
      score: patternScore,
      maxScore: 25,
      evidence: telemetry.openingHookText,
      reason: patternReason,
    },
    {
      id: "curiosity_triggers",
      label: "Curiosity & Triggers",
      score: curiosityScore,
      maxScore: 25,
      evidence: telemetry.psychTriggers.join(" · ") || "No strong trigger words",
      reason: curiosityReason,
    },
    {
      id: "specificity_stakes",
      label: "Specificity & Stakes",
      score: specScore,
      maxScore: 25,
      evidence:
        telemetry.numberCount > 0
          ? `${telemetry.numberCount} numeric cue(s), ${telemetry.visualCueCount} visual cue(s)`
          : "No concrete numbers detected",
      reason: specReason,
    },
    {
      id: "delivery_fit",
      label: "0–3s Delivery Fit",
      score: fitScore,
      maxScore: 25,
      evidence: `${telemetry.openingWordCount} words (~${telemetry.openingSecondsEst}s)`,
      reason: fitReason,
    },
  ];

  // Exact sum of rubric — zero randomness!
  const hookScore = hookBreakdown.reduce((acc, item) => acc + item.score, 0);
  const hookBandLabel: RealTimeScriptAnalysis["hookBandLabel"] =
    hookScore < 55 ? "Weak opening hook" : hookScore < 75 ? "Solid opener" : "Strong hook";

  // Performance Factors (each strictly derived from telemetry, 0–100)
  // A) Edit Pacing
  let pacing = 45;
  if (telemetry.avgWordsPerSentence >= 7 && telemetry.avgWordsPerSentence <= 15) {
    pacing += 26;
  } else if (telemetry.avgWordsPerSentence >= 5 && telemetry.avgWordsPerSentence <= 20) {
    pacing += 16;
  } else if (telemetry.avgWordsPerSentence > 24) {
    pacing -= 12;
  }
  if (telemetry.hasStructuredBeats) pacing += 12;
  if (telemetry.sentenceLengthVariance >= 2.5) pacing += 8;
  if (telemetry.estimatedDurationSec >= 10 && telemetry.estimatedDurationSec <= 65) pacing += 6;
  if (telemetry.sentenceCount < 2) pacing -= 14;
  pacing = clamp(pacing, 20, 98);

  // B) Visual & Text Cues
  let textOverlay = 34;
  textOverlay += Math.min(34, telemetry.visualCueCount * 7);
  textOverlay += Math.min(18, telemetry.numberCount * 5);
  if (telemetry.hasStructuredBeats) textOverlay += 8;
  if (/\b(screen|text|caption|overlay|title|subtitle)\b/i.test(text)) textOverlay += 6;
  textOverlay = clamp(textOverlay, 20, 98);

  // C) Spoken Flow
  let audio = 50;
  const punctuationCues = (text.match(/[.!?—–:]/g) ?? []).length;
  audio += Math.min(18, punctuationCues * 2.5);
  audio += Math.min(16, telemetry.spokenCueCount * 6);
  if (telemetry.estimatedDurationSec >= 8 && telemetry.estimatedDurationSec <= 60) audio += 10;
  if (telemetry.avgWordsPerSentence > 22) audio -= 14;
  audio -= Math.min(16, telemetry.fillerMatches.length * 6);
  audio = clamp(audio, 20, 98);

  // D) Message Clarity
  let clarity = 52;
  if (telemetry.ctaPresent) clarity += 16;
  if (telemetry.psychTriggers.includes("Direct Address")) clarity += 10;
  if (telemetry.hasStructuredBeats) clarity += 10;
  if (telemetry.wordCount >= 25 && telemetry.wordCount <= 180) clarity += 8;
  if (telemetry.wordCount < 15) clarity -= 14;
  clarity -= Math.min(20, telemetry.fillerMatches.length * 7);
  clarity = clamp(clarity, 20, 98);

  const factorDetails: FactorBreakdownDetail[] = [
    {
      key: "pacing",
      label: "Edit pacing",
      score: pacing,
      measuredScore: pacing,
      evidence: `${telemetry.sentenceCount} beats · ${telemetry.avgWordsPerSentence} words/beat · ~${telemetry.estimatedDurationSec}s`,
      strength:
        pacing >= 75
          ? "Crisp beat length and clear rhythm support tight visual cuts."
          : "Baseline pacing detected with room for shorter punchy cuts.",
      improvement:
        telemetry.avgWordsPerSentence > 16
          ? "Split long sentences into 8–13 word beats for faster cut rhythm."
          : telemetry.sentenceCount < 3
            ? "Add distinct Hook → Point → Payoff beats (3+ sentences)."
            : "Vary one short punch line against a descriptive line to heighten momentum.",
    },
    {
      key: "textOverlay",
      label: "Visual & text cues",
      score: textOverlay,
      measuredScore: textOverlay,
      evidence: `${telemetry.visualCueCount} visual cue(s) · ${telemetry.numberCount} numeric callout(s)`,
      strength:
        textOverlay >= 70
          ? "Clear visual actions and scannable anchors ready for on-screen captions."
          : "Light visual direction — viewers need explicit motion or text anchors.",
      improvement:
        telemetry.visualCueCount < 3
          ? "Add concrete shot/action cues (camera push, screen reveal, before/after text)."
          : "Highlight 2–3 key numbers or bold phrases as on-screen kinetic text.",
    },
    {
      key: "audio",
      label: "Spoken flow",
      score: audio,
      measuredScore: audio,
      evidence: `${telemetry.spokenCueCount} audio cue(s) · ~${telemetry.estimatedDurationSec}s VO · ${telemetry.fillerMatches.length} filler(s)`,
      strength:
        audio >= 75
          ? "Smooth punctuation rhythm and natural voiceover length."
          : "Voiceover timing or phrasing can feel tighter when read aloud.",
      improvement:
        telemetry.fillerMatches.length > 0
          ? `Cut filler phrase(s): ${telemetry.fillerMatches.join(", ")}.`
          : telemetry.spokenCueCount === 0
            ? "Mark pauses, emphasis words, or a brief SFX/music shift."
            : "Read the opening line aloud once to ensure effortless breath control.",
    },
    {
      key: "clarity",
      label: "Message clarity",
      score: clarity,
      measuredScore: clarity,
      evidence: `CTA: ${telemetry.ctaPresent ? "Yes" : "Missing"} · Fillers: ${telemetry.fillerMatches.length} · Lang: ${telemetry.detectedLanguageHint}`,
      strength:
        clarity >= 75
          ? "Direct, focused takeaway with minimal fluff."
          : "Core message is present but takeaway or next action could be sharper.",
      improvement: !telemetry.ctaPresent
        ? "Add a clear closing action (e.g., save, comment, or try the workflow)."
        : telemetry.fillerMatches.length > 0
          ? `Remove filler words (${telemetry.fillerMatches.join(", ")}) to tighten focus.`
          : "State the single main payoff earlier inside the first 10 words.",
    },
  ];

  return {
    isReady: true,
    telemetry,
    hookScore,
    hookBandLabel,
    hookBreakdown,
    performanceScores: {
      pacing,
      textOverlay,
      audio,
      clarity,
    },
    factorDetails,
    summaryNote: `Measured live from ${telemetry.wordCount} words, ${telemetry.sentenceCount} beats, ${telemetry.visualCueCount} visual cues, and ${telemetry.psychTriggers.length} hook triggers.`,
  };
}

export function blendScores(measured: number, semantic: number): number {
  const m = clamp(measured, 0, 100);
  const s = clamp(semantic, 0, 100);
  // 55% evidence-based AI rubric + 45% exact deterministic script measurement
  return clamp(s * 0.55 + m * 0.45, 0, 100);
}
