/** Local production previews do not serve the Vercel collection endpoint. */
export function isLocalPreview(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/\.$/, '');
  return host === 'localhost' || host.endsWith('.localhost') || host === '[::1]'
    || host === '0.0.0.0' || /^127(?:\.\d{1,3}){3}$/.test(host);
}

/** Only send the public route to analytics, never searches or shared selections. */
export function redactAnalyticsUrl(value: string): string {
  return value.split(/[?#]/, 1)[0];
}

/** Keep the team's shared Speed Insights allocation for production traffic. */
export function measureProductionSpeed(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/\.$/, '');
  return host === 'aaskills.tech' || host === 'www.aaskills.tech';
}
