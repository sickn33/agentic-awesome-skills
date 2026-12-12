// Public Supabase credentials for the read-only community save counts feed.
// The browser UI does not perform shared writes; .env values can override these defaults.
const supabaseUrl =
  import.meta.env.VITE_SUPABASE_URL
  || 'https://gczhgcbtjbvfrgfmpbmv.supabase.co'

const supabaseAnonKey =
  import.meta.env.VITE_SUPABASE_ANON_KEY
  || 'sb_publishable_CyVwHGbtT80AuDFmXNkc9Q_YNcamTGg'

// This browser only reads two public columns. No sign-in, session persistence,
// user credentials or search data are needed for that request.
export async function readCommunityCounts(signal: AbortSignal): Promise<unknown> {
  const base = new URL(supabaseUrl);
  base.pathname = base.pathname.replace(/\/?$/, '/');
  const url = new URL('rest/v1/skill_stars', base);
  url.searchParams.set('select', 'skill_id,star_count');
  const response = await fetch(url, {
    method: 'GET',
    headers: {
      apikey: supabaseAnonKey,
      Authorization: 'Bearer ' + supabaseAnonKey,
      'Accept-Profile': 'public',
    },
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
    redirect: 'error',
    signal,
  });
  if (!response.ok) throw new Error('Community counts unavailable');
  return response.json();
}
