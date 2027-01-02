export function normalizeWords(input) {
  const raw = Array.isArray(input) ? input : Array.isArray(input?.words) ? input.words : [];
  if (raw.length > 50000) throw new Error("Transcript too long");
  return raw
    .map((w, index) => {
      const text = String(w?.text ?? w?.word ?? "").trim();
      const start = w?.start;
      const end = w?.end;
      if (!text || !Number.isFinite(start) || !Number.isFinite(end) || start < 0 || end < start ||
          (index && start < raw[index - 1].start)) throw new Error("Invalid word timing or text");
      return { id: w?.id ?? `w${index}`, text, start, end };
    })
    .filter(Boolean);
}

export function wordListsFromMediaMeta(input) {
  if (Array.isArray(input) || Array.isArray(input?.words)) return [normalizeWords(input)];
  if (!Array.isArray(input?.voices)) return [];
  return input.voices.map((voice) => normalizeWords(voice));
}
