/**
 * Sanitizes CMD instruction payloads so Copy and Push-to-Development actions
 * contain ONLY the actionable engineering instruction itself — free of greetings,
 * conversational intros, side commentary, or trailing notes.
 */
export function sanitizeCmdInstructionPayload(rawBody: string): string {
  const lines = (rawBody || '').replace(/\r\n/g, '\n').split('\n');

  const isGreetingOrIntroLine = (line: string): boolean => {
    const t = line.trim();
    if (!t || /^[-*_]{3,}$/.test(t)) return true;
    if (
      /^(?:ok(?:,\s*|\s+)(?:m2\s+)?(?:my\s+)?master|toh?|yauwa|sannu|hello|hi|hey)(?:[!,:.\s]|$)/i.test(t) &&
      t.length < 160
    ) {
      return true;
    }
    if (
      /^(?:here\s+(?:is|are)|below\s+is|ga\s+(?:cikakken\s+)?(?:cmd|umarni|umarnin|wannan)|wannan\s+(?:shi\s+ne|zai)|this\s+instruction\s+will|you\s+can\s+(?:now\s+)?copy|zaka\s+iya\s+copy)/i.test(
        t
      )
    ) {
      return true;
    }
    return false;
  };

  const isOutroOrSideNoteLine = (line: string): boolean => {
    const t = line.trim();
    if (!t || /^[-*_]{3,}$/.test(t)) return true;
    return /^(?:let\s+me\s+know|hope\s+this\s+helps|feel\s+free|if\s+you\s+need|you\s+can\s+continue\s+(?:normal\s+)?chat|sai\s+(?:ka|ku)\s+(?:gwada|duba|tura|aika|ce)|idan\s+(?:kana|akwai)\s+bukatar|note\s*:\s*(?:you\s+can|remember\s+to|this\s+will\s+not|copy\s+and)|tip\s*:\s*)/i.test(
      t
    );
  };

  let start = 0;
  while (start < lines.length && isGreetingOrIntroLine(lines[start])) {
    start += 1;
  }

  let end = lines.length - 1;
  while (end >= start && isOutroOrSideNoteLine(lines[end])) {
    end -= 1;
  }

  const sliced = lines.slice(start, end + 1).join('\n').trim();
  return sliced || (rawBody || '').trim();
}
