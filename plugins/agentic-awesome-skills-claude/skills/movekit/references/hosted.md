# Hosted

MoveKit serves the clips the account owns from MoveKit's URLs while the account's Hosted subscription is active. The app plays them like any video URL, with no key and no backend.

## Set up

1. Read the key from `MOVEKIT_API_KEY`, as a build step only. It never goes in the app. Hosted needs a key and a purchase: with no key, offer the self-hosted lane, which imports the sample.
2. Call `GET https://api.movekit.com/v1/embeds` with `Authorization: Bearer $MOVEKIT_API_KEY`. Follow `page.nextCursor` with `?cursor=` until it is null.
3. Save the items to `movekit/embeds.json`. Each has `exerciseId`, `slug`, `name`, `video.url` and `poster.url`. Keep `movekit/embeds.json` in a private repository and out of public folders or downloadable lists: Hosted URLs are for playback inside your own products, never published as a list or directory.
4. For muscles, equipment and instructions, read `GET https://api.movekit.com/v1/exercises` the same way and save the items to `movekit/catalog.json`.

## Play

Use the player code in the other references, with these changes, because the clips are URLs and not bundled files.

| Platform | Video | Poster |
| --- | --- | --- |
| Web and React | `src={item.video.url}` | `poster={item.poster.url}` |
| React Native and Expo | `useVideoPlayer({ uri: item.video.url }, ...)` | `<Image source={{ uri: item.poster.url }} />`, so type the poster as a URI source, not a number |
| SwiftUI | `AVPlayerItem(url: URL(string: item.video.url)!)` | `AsyncImage(url: URL(string: item.poster.url))`, in place of the local file check |
| Jetpack Compose | `MediaItem.fromUri(item.video.url)` | An image loader such as Coil: `AsyncImage(model = item.poster.url, ...)` |
| Flutter | `VideoPlayerController.networkUrl(Uri.parse(item.video.url))` | `Image.network(item.poster.url)` |

Clips need a connection on Hosted, so keep the poster showing while a video loads and if it fails.

## Keep it fresh

- A corrected clip needs nothing: the URL stays the same.
- After a new purchase, fetch the list again.
- If a clip URL answers 410, the URLs were rotated. Fetch the list again and ship it.

## AI workout chatbots

If the app includes an AI workout coach chatbot (OpenAI Responses API, Claude Messages API, Agent SDKs, or Custom Server ChatKit), Hosted is the standard lane because the AI can recommend any owned exercise on demand. Keep `MOVEKIT_API_KEY` on the server only, ground model choices against `movekit/embeds.json`, and render 16:9 looping video cards (for ChatKit, which has no `<Video>` widget node, render the poster in `<Image>` and open the app's native looping player on tap). Guide: https://movekit.com/docs/guides/ai-workout-chatbot.

## When Hosted is not on

If the API answers 403 `hosted_service_required`, tell the user Hosted is not on for this account. Read its current terms from https://movekit.com/docs/hosted.md (or the `hosted` field of the MCP tool `get_buying_facts`) and tell the user what they say: the price, the monthly limits, what it needs first and where the user turns it on. Offer the self-hosted lane too. Never start a purchase or turn Hosted on yourself.
