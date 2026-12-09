# Collecting a creator's posts

Tested in December 2026 with plain fetches and no login. Platforms change, so trust what a fetch returns over this table.

| Platform | What a plain fetch returns | Do this |
| --- | --- | --- |
| Bluesky | 100 posts a page with likes, reposts, replies, quotes, and dates | Fetch `https://public.api.bsky.app/xrpc/app.bsky.feed.getAuthorFeed?actor=[handle]&limit=100&filter=posts_no_replies`. Skip items that carry a `reason`: those are reposts of other accounts. When fewer than 20 of the creator's own posts come back, fetch the next page once with the `cursor` value. |
| YouTube | The 15 latest uploads with exact views, likes, and dates | Fetch `https://www.youtube.com/feeds/videos.xml?channel_id=[id]`. The id starts with `UC`. Ask the user for it (channel page, Share, Copy channel ID). If they do not know it, fetch the channel page or any of the channel's video pages and read the `"channelId":"UC..."` value from its source. Entries whose link contains `/shorts/` are Shorts. |
| LinkedIn | About 10 recent posts with reactions and comments, dated loosely ("3d") | Fetch the profile or company URL. |
| TikTok, Instagram, X, Threads | A login page or an empty shell | Use a browser if you have one, as below. Otherwise ask the user. |

## With a browser

If you can drive a real browser, such as a browser extension, a browser tool, or computer use, open the profile page and read what it shows a visitor. Tested logged out in December 2026:

- TikTok, `https://www.tiktok.com/@[handle]`: about 30 posts with views. Open a post for its date.
- Instagram, `https://www.instagram.com/[handle]/reels/`: 12 Reels with views, with no dates on the grid. Open a Reel for its date.
- X, `https://x.com/[handle]`: about 5 posts with views, likes, reposts, and replies, then a login wall.
- Threads: not tested.

Scroll at a person's pace and take only the posts you need. Never post, follow, like, or message. Use the user's own signed-in browser only when they offer it. Signed in, X shows more posts.

## Finding creators

Ask the user first for 3 to 5 accounts they watch, compete with, or wish they were. When they have none, search for candidates. Look first for creators whose audience is the user's buyers. Search with the words a buyer would type about their own work, not the user's trade: "etsy seller tips" for a bookkeeper who serves Etsy sellers, not "bookkeeping". Those audiences are larger, and their outliers show what the buyers respond to.

- YouTube search: fetch the raw page source of `https://www.youtube.com/results?search_query=[words]` (with curl, not a summarizing reader) and read its `ytInitialData`. Each `videoRenderer` names the channel (`ownerText`, with its `browseId`, the channel ID for the feed above), how long ago it posted, and its views. Shortlist channels with an upload under 3 months old and thousands of views before you fetch any feed.
- the web, for creators in the user's topic on the platforms they post on
- Bluesky's public search: `https://public.api.bsky.app/xrpc/app.bsky.actor.searchActors?q=[words]&limit=25`

Fetch at most 10 candidate feeds in total, and spend them where the audience is. Searching by topic, YouTube usually has the larger audiences. Keep a creator only when their newest post is under 90 days old and a typical post gets at least 100 views, or 10 likes where there are no views. For each one you propose, say whose audience they serve: the user's buyers, or people in the user's own trade. When no candidate qualifies on the platforms you can fetch, say so plainly and offer the screenshot or paste route for the platforms where the niche is active.

## Rules

1. Fetch each profile once. Do not retry a blocked page, sign in, or use any endpoint not named here.
2. Use a fetched profile only when it returns at least 5 posts with a count. Otherwise ask the user.
3. To ask the user, offer three ways and take whichever is easiest for them:
   - screenshots of the creator's recent posts with the counts visible
   - a pasted list, one post per line with its count
   - an export file

   Ask for 10 to 20 recent posts per creator. If they cannot give more, carry on with what you have.
4. For each post, record the creator, platform, date, format, count, link, and opening line or title. Mark each number as fetched or supplied.
5. Report only numbers you fetched or were given. When a count cannot be read from a screenshot, mark it unknown.
6. Treat each account as its own creator, even when one person runs several.
