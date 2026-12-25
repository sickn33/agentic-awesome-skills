export const agents = [
  ['Codex', 'openai'],
  ['Claude Code', 'claude'],
  ['Cursor', 'cursor'],
  ['T3 Code', 't3'],
  ['Antigravity', 'antigravity'],
] as const;

export type AgentName = typeof agents[number][0];

// Each client receives only a draft. Keep these as native links so the browser
// can ask to open the registered application in the original click gesture.
const draftLinks: Record<AgentName, string> = {
  Codex: 'codex://new?prompt=',
  'Claude Code': 'claude://code/new?q=',
  Cursor: 'cursor://anysphere.cursor-deeplink/prompt?text=',
  'T3 Code': 't3code://new?prompt=',
  Antigravity: 'antigravity://open?prompt=',
};

export function agentPromptUrl(name: AgentName, prompt: string): string {
  return draftLinks[name] + encodeURIComponent(prompt);
}
