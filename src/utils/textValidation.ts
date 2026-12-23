export const MIN_REEL_TEXT_LEN = 10;
export const MAX_REEL_TEXT_LEN = 3000;

export type TextValidationResult =
  | { valid: true; text: string }
  | { valid: false; message: string };

export function validateReelText(raw: string): TextValidationResult {
  const cleaned = raw.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim();

  if (!cleaned) {
    return {
      valid: false,
      message: "Enter a Reel idea, hook, or script before analysing.",
    };
  }

  if (cleaned.length < MIN_REEL_TEXT_LEN) {
    return {
      valid: false,
      message: `Enter at least ${MIN_REEL_TEXT_LEN} characters so AI can evaluate your hook and flow.`,
    };
  }

  if (cleaned.length > MAX_REEL_TEXT_LEN) {
    return {
      valid: false,
      message: `Keep your input under ${MAX_REEL_TEXT_LEN.toLocaleString()} characters.`,
    };
  }

  return { valid: true, text: cleaned };
}
