export type ScriptBeatKind = "hook" | "point" | "body" | "cta";

export interface ScriptBeat {
  kind: ScriptBeatKind;
  label: string;
  text: string;
  beatNumber?: number;
}

const DEFAULT_REEL_WPM = 150;

const CTA_PATTERN =
  /\b(follow|comment|share|save this|save pannunga|subscribe|dm me|link in bio|tag your|drop a|send this|like and|bookmark|check the link)\b/i;

const POINT_SPLIT_PATTERN =
  /(?:^|\s+)(?=(?:(?:first|second|third|fourth|fifth)(?:\s+(?:one|mistake|tip|step|thing|and\s+worst\s+mistake|rule))?|number\s+(?:one|two|three|four|five|[1-5])|mistake\s+(?:one|two|three|four|five|[1-5])|step\s+(?:one|two|three|four|five|[1-5])|tip\s+(?:one|two|three|four|five|[1-5])|point\s+(?:one|two|three|four|five|[1-5])|fact|secret|bonus|[1-5][.)])\s*[:\-–,])/i;

const POINT_PREFIX_PATTERN =
  /^(?:(first|second|third|fourth|fifth)(?:\s+(?:one|mistake|tip|step|thing|and\s+worst\s+mistake|rule))?|number\s+(one|two|three|four|five|[1-5])|mistake\s+(one|two|three|four|five|[1-5])|step\s+(one|two|three|four|five|[1-5])|tip\s+(one|two|three|four|five|[1-5])|point\s+(one|two|three|four|five|[1-5])|(fact|secret|bonus)|([1-5])[.)])\s*[:\-–,]\s*/i;

export function countWords(text: string): number {
  const cleaned = text.trim();
  if (!cleaned) {
    return 0;
  }
  return cleaned.split(/\s+/).filter(Boolean).length;
}

export function estimateSpeakSeconds(
  wordCount: number,
  wpm: number = DEFAULT_REEL_WPM,
): number {
  if (wordCount <= 0 || wpm <= 0) {
    return 0;
  }
  return Math.max(3, Math.round((wordCount / wpm) * 60));
}

export function splitIntoSentences(text: string): string[] {
  const normalized = text.replace(/\s+/g, " ").trim();
  if (!normalized) {
    return [];
  }
  const parts = normalized
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
  return parts.length > 0 ? parts : [normalized];
}

function isPointCue(segment: string): boolean {
  return POINT_PREFIX_PATTERN.test(segment.trim());
}

function buildPointLabel(segment: string, pointIndex: number): string {
  const match = segment.trim().match(POINT_PREFIX_PATTERN);
  if (!match) {
    return `Point ${pointIndex}`;
  }
  const rawCue = match[0].replace(/[:\-–,]\s*$/, "").trim();
  if (rawCue.length <= 18) {
    return rawCue.charAt(0).toUpperCase() + rawCue.slice(1);
  }
  return `Point ${pointIndex}`;
}

export function formatScriptIntoBeats(rawScript: string): ScriptBeat[] {
  const trimmed = rawScript.trim();
  if (!trimmed) {
    return [];
  }

  // First respect explicit newline paragraphs if the script already has them.
  const newlineChunks = trimmed
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean);

  // Split each paragraph on explicit listicle/cue markers if present.
  const cueSegments: string[] = [];
  for (const chunk of newlineChunks) {
    if (POINT_SPLIT_PATTERN.test(chunk)) {
      const splitParts = chunk
        .split(POINT_SPLIT_PATTERN)
        .map((p) => p.trim())
        .filter(Boolean);
      cueSegments.push(...splitParts);
    } else {
      cueSegments.push(chunk);
    }
  }

  const beats: ScriptBeat[] = [];
  let pointCounter = 0;

  if (cueSegments.length >= 2) {
    // Extract trailing CTA sentence from the last segment if it looks like a call to action.
    const workingSegments = [...cueSegments];
    const lastSeg = workingSegments[workingSegments.length - 1];
    const lastSentences = splitIntoSentences(lastSeg);
    let trailingCta: string | null = null;

    if (
      lastSentences.length >= 2 &&
      CTA_PATTERN.test(lastSentences[lastSentences.length - 1])
    ) {
      trailingCta = lastSentences.pop() ?? null;
      workingSegments[workingSegments.length - 1] = lastSentences.join(" ");
    } else if (lastSentences.length === 1 && CTA_PATTERN.test(lastSeg) && workingSegments.length >= 3) {
      trailingCta = workingSegments.pop() ?? null;
    }

    workingSegments.forEach((seg, idx) => {
      const cleaned = seg.trim();
      if (!cleaned) {
        return;
      }
      if (idx === 0 && !isPointCue(cleaned)) {
        beats.push({
          kind: "hook",
          label: "Hook (0–3s)",
          text: cleaned,
        });
      } else if (isPointCue(cleaned)) {
        pointCounter += 1;
        beats.push({
          kind: "point",
          label: buildPointLabel(cleaned, pointCounter),
          text: cleaned,
          beatNumber: pointCounter,
        });
      } else if (idx === workingSegments.length - 1 && !trailingCta && CTA_PATTERN.test(cleaned)) {
        beats.push({
          kind: "cta",
          label: "Call to action",
          text: cleaned,
        });
      } else {
        beats.push({
          kind: "body",
          label: `Beat ${beats.length}`,
          text: cleaned,
        });
      }
    });

    if (trailingCta) {
      beats.push({
        kind: "cta",
        label: "Call to action",
        text: trailingCta,
      });
    }

    return beats;
  }

  // Fallback for a single continuous paragraph with no explicit cue words:
  // break cleanly by sentences into Hook, Body beats (1-2 sentences each), and CTA.
  const sentences = splitIntoSentences(trimmed);
  if (sentences.length === 1) {
    return [{ kind: "body", label: "Full script", text: sentences[0] }];
  }

  let ctaSentence: string | null = null;
  if (sentences.length >= 3 && CTA_PATTERN.test(sentences[sentences.length - 1])) {
    ctaSentence = sentences.pop() ?? null;
  }

  // Opening hook is the first sentence (or first 2 if the opener is a short question + punch).
  const first = sentences[0];
  let bodyStartIdx = 1;
  if (first.length < 36 && sentences.length > 2) {
    beats.push({
      kind: "hook",
      label: "Hook (0–3s)",
      text: `${first} ${sentences[1]}`,
    });
    bodyStartIdx = 2;
  } else {
    beats.push({
      kind: "hook",
      label: "Hook (0–3s)",
      text: first,
    });
  }

  const remaining = sentences.slice(bodyStartIdx);
  for (let i = 0; i < remaining.length; i += 2) {
    const chunk = remaining.slice(i, i + 2).join(" ");
    const stepNumber = Math.floor(i / 2) + 1;
    beats.push({
      kind: "body",
      label: remaining.length <= 2 ? "Main body" : `Part ${stepNumber}`,
      text: chunk,
      beatNumber: stepNumber,
    });
  }

  if (ctaSentence) {
    beats.push({
      kind: "cta",
      label: "Call to action",
      text: ctaSentence,
    });
  }

  return beats;
}

export interface AnalyzedScriptBlock {
  kind: "scene" | "voiceover" | "section";
  label: string;
  timecode?: string;
  text: string;
}

export interface ParsedAnalyzedScript {
  title?: string;
  blocks: AnalyzedScriptBlock[];
  plainText: string;
}

const LABELED_BLOCK_MARKER =
  /(?:^|\s+)((?:scene\s*\d+|shot\s*\d+|beat\s*\d+|part\s*\d+|voice\s*over|vo|narration|hook|intro|outro|cta|caption|on-screen text|visuals?|script)\s*(?:\([^)]{1,24}\))?\s*:)/gi;

export function stripMarkdownBold(text: string): string {
  return text.replace(/\*\*([^*]+)\*\*/g, "$1").replace(/\s+/g, " ").trim();
}

export function parseAnalyzedScriptSections(rawText: string): ParsedAnalyzedScript {
  const original = rawText.trim();
  if (!original) {
    return { blocks: [], plainText: "" };
  }

  let title: string | undefined;
  let working = original;

  // Detect a leading bold markdown title like "**10-Second AI Content Factory Promo**"
  const leadingTitleMatch = working.match(/^\s*\*\*([^*:\n]{3,90}?)\*\*(?!\s*:)\s*/);
  if (leadingTitleMatch) {
    title = leadingTitleMatch[1].trim();
    working = working.slice(leadingTitleMatch[0].length);
  }

  // Strip remaining markdown bold markers so labels match cleanly and never leak raw **
  const cleanWorking = stripMarkdownBold(working);
  const fullPlainText = stripMarkdownBold(original);

  const matches = Array.from(cleanWorking.matchAll(LABELED_BLOCK_MARKER));
  if (matches.length < 1) {
    return {
      title,
      blocks: [],
      plainText: cleanWorking || fullPlainText,
    };
  }

  const blocks: AnalyzedScriptBlock[] = [];
  const firstMatchIndex = matches[0].index ?? 0;
  const preamble = cleanWorking.slice(0, firstMatchIndex).trim();
  if (preamble && !title && preamble.length <= 90) {
    title = preamble;
  } else if (preamble) {
    blocks.push({
      kind: "section",
      label: "Opening",
      text: preamble,
    });
  }

  for (let i = 0; i < matches.length; i += 1) {
    const m = matches[i];
    const fullMatchStr = m[0];
    const labelStr = m[1];
    const contentStart = (m.index ?? 0) + fullMatchStr.length;
    const contentEnd =
      i + 1 < matches.length ? (matches[i + 1].index ?? cleanWorking.length) : cleanWorking.length;
    const text = cleanWorking.slice(contentStart, contentEnd).trim();
    if (!text) {
      continue;
    }

    const rawLabel = labelStr.replace(/:\s*$/, "").trim();
    const timeMatch = rawLabel.match(/\(([^)]+)\)/);
    const timecode = timeMatch ? timeMatch[1].trim() : undefined;
    const cleanLabel = rawLabel.replace(/\([^)]*\)/g, "").trim();

    let kind: AnalyzedScriptBlock["kind"] = "section";
    if (/^(scene|shot|beat|part)\b/i.test(cleanLabel)) {
      kind = "scene";
    } else if (/^(voice\s*over|vo|narration)\b/i.test(cleanLabel)) {
      kind = "voiceover";
    }

    blocks.push({
      kind,
      label: cleanLabel,
      ...(timecode ? { timecode } : {}),
      text,
    });
  }

  return {
    title,
    blocks,
    plainText: fullPlainText,
  };
}

