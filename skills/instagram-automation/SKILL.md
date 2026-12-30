---
name: instagram-automation
description: "Automate Instagram tasks via Rube MCP (Composio): create posts, carousels, manage media, get insights, and publishing limits. Always search tools first for current schemas."
risk: critical
source: community
date_added: "2026-02-27"
license: Apache-2.0
license_source: "https://github.com/composiohq/awesome-claude-skills/blob/594368e801abaae38ced27706fb6d8387b08f98f/README.md"
license_attribution: "Adapted for AAS from the Composio guide submitted by sohamganatra in PR #64. Matching publication: https://github.com/composiohq/awesome-claude-skills/blob/594368e801abaae38ced27706fb6d8387b08f98f/instagram-automation/SKILL.md. See LICENSE."
---

# Instagram Automation via Rube MCP

Automate Instagram operations through Composio's Instagram toolkit via Rube MCP.

## Prerequisites

- Rube MCP must be connected (RUBE_SEARCH_TOOLS available)
- Active Instagram connection via `RUBE_MANAGE_CONNECTIONS` with toolkit `instagram`
- Always call `RUBE_SEARCH_TOOLS` first to get current tool schemas
- Instagram Business or Creator account required (personal accounts not supported)

## Setup

**Get Rube MCP**: Add `https://rube.app/mcp` as an MCP server in your client configuration. The MCP endpoint still requires the provider connection and authorization flow returned by the installed Rube service; adding a URL alone does not grant account access.


1. Verify Rube MCP is available by confirming `RUBE_SEARCH_TOOLS` responds
2. Call `RUBE_MANAGE_CONNECTIONS` with toolkit `instagram`
3. If connection is not ACTIVE, follow the returned auth link to complete Instagram/Facebook OAuth
4. Confirm connection status shows ACTIVE before running any workflows

## Core Workflows

### 1. Create a Single Image/Video Post

**When to use**: User wants to publish a single photo or video to Instagram

**Tool sequence**:
1. `INSTAGRAM_GET_USER_INFO` - Get Instagram user ID [Prerequisite]
2. `INSTAGRAM_POST_IG_USER_MEDIA` - Create a draft for the selected `ig_user_id` and approved media. Save the returned container ID.
3. Only for approved publication, call `INSTAGRAM_POST_IG_USER_MEDIA_PUBLISH` once with `ig_user_id` and the container ID as `creation_id`. This action waits for readiness and publishes the post.

**Key parameters**:
- `image_url`: Public URL of the image to post
- `video_url`: Public URL of the video to post
- `caption`: Post caption text
- `ig_user_id`: Instagram Business account user ID

**Pitfalls**:
- Media URLs must be publicly accessible; private/authenticated URLs will fail
- Use bounded `max_wait_seconds` and `poll_interval_seconds` if exposed. If the result is uncertain, reconcile the container and published media before any retry.
- Caption supports hashtags and mentions but has a 2200 character limit
- Publishing a container that is not yet finished processing returns an error

### 2. Create a Carousel Post

**When to use**: User wants to publish multiple images/videos in a single carousel post

**Tool sequence**:
1. `INSTAGRAM_POST_IG_USER_MEDIA` - Create a child container for each item with `is_carousel_item=true`. Preserve the requested order.
2. `INSTAGRAM_CREATE_CAROUSEL_CONTAINER` - Pass `ig_user_id`, the ready child IDs in `children` and the approved caption. Record the parent ID.
3. `INSTAGRAM_POST_IG_USER_MEDIA_PUBLISH` - Only after approval, publish once with the parent ID as `creation_id` and the same `ig_user_id`.

**Key parameters**:
- `children`: Array of media container IDs for the carousel
- `caption`: Carousel post caption
- `ig_user_id`: Instagram Business account user ID

**Pitfalls**:
- Check the current item limits and accepted media combinations on both the child and parent tools.
- Each child container must be created individually before the carousel container
- All child containers must be fully processed before creating the carousel
- Mixed media (images + videos) is supported in carousels

### 3. Get Media and Insights

**When to use**: User wants to view their posts or analyze post performance

**Tool sequence**:
1. `INSTAGRAM_GET_IG_USER_MEDIA` - List the account's published media [Required]
2. `INSTAGRAM_GET_IG_MEDIA` - Get details for a specific post [Optional]
3. `INSTAGRAM_GET_IG_MEDIA_INSIGHTS` - Get metrics for a published post [Optional]
4. `INSTAGRAM_GET_USER_INSIGHTS` - Get account-level insights [Optional]

**Key parameters**:
- `ig_user_id`: Instagram Business account user ID
- `ig_media_id`: ID of the published post. Never substitute the draft container ID.
- `metric`: Array of supported names, e.g. `["reach","saved"]`. Check availability for this media type and API version.
- `period`: Time period for insights (e.g., day, week, lifetime)

**Pitfalls**:
- Insights are only available for Business/Creator accounts
- Some metrics require minimum follower counts
- Insight data may have a delay of up to 48 hours
- The `period` parameter must match the metric type

### 4. Check Publishing Limits

**When to use**: User wants to verify they can publish before attempting a post

**Tool sequence**:
1. `INSTAGRAM_GET_IG_USER_CONTENT_PUBLISHING_LIMIT` - Check remaining publishing quota [Required]

**Key parameters**:
- `ig_user_id`: Instagram Business account user ID

**Pitfalls**:
- Read usage, quota and time window from the current account’s publishing limit response.
- Publishing limit resets on a rolling basis, not at midnight
- Check limits before bulk posting operations to avoid failures

### 5. Get Media Comments and Children

**When to use**: User wants to view comments on a post or children of a carousel

**Tool sequence**:
1. `INSTAGRAM_GET_IG_MEDIA_COMMENTS` - List comments on a media post [Required]
2. `INSTAGRAM_GET_IG_MEDIA_CHILDREN` - List children of a carousel post [Optional]

**Key parameters**:
- `ig_media_id`: Use the published media ID from the account’s media listing. Check the live parameter name for the selected operation.

**Pitfalls**:
- Comments may be paginated; follow pagination cursors for complete results
- Carousel children are returned as individual media objects
- Comment moderation settings on the account affect what is returned

## Common Patterns

### ID Resolution

**Instagram User ID**:
```
1. Call INSTAGRAM_GET_USER_INFO
2. Extract ig_user_id from response
3. Use in all subsequent API calls
```

**Draft readiness and publication**

Use `RUBE_SEARCH_TOOLS` to look for a read-only container status operation when checking a draft. If none is available, report readiness as unknown. `INSTAGRAM_GET_IG_MEDIA` expects published media. Never call the publish tool as a status probe.

### Two-Phase Publishing

- Phase 1: Create media container(s) with content URLs
- Phase 2: Publish the container after it finishes processing
- For an authorized video post, let the publish action wait for processing to finish within its time limit.
- For carousels, all children must complete Phase 1 before creating the carousel container

## Known Pitfalls

**Media URLs**:
- All image/video URLs must be publicly accessible HTTPS URLs
- URLs behind authentication, CDN restrictions, or that require cookies will fail
- Temporary URLs (pre-signed S3, etc.) may expire before processing completes

**Rate Limits**:
- Read the account’s current publishing limit before scheduling a batch.
- API rate limits apply separately from publishing limits
- Implement exponential backoff for 429 responses

**Account Requirements**:
- Only Business or Creator Instagram accounts are supported
- Personal accounts cannot use the Instagram Graph API
- Verify the connected login method and any required Facebook Page link.

**Response Parsing**:
- Media IDs are numeric strings
- Insights data may be nested under different response keys
- Pagination uses cursor-based tokens

## Quick Reference

| Task | Tool Slug | Key Params |
|------|-----------|------------|
| Get user info | INSTAGRAM_GET_USER_INFO | (none) |
| Create media container | INSTAGRAM_POST_IG_USER_MEDIA | ig_user_id, image_url or video_url, media_type as applicable |
| Create carousel | INSTAGRAM_CREATE_CAROUSEL_CONTAINER | ig_user_id, children, caption |
| Publish media | INSTAGRAM_POST_IG_USER_MEDIA_PUBLISH | ig_user_id, creation_id |
| List user media | INSTAGRAM_GET_IG_USER_MEDIA | ig_user_id |
| Get media details | INSTAGRAM_GET_IG_MEDIA | ig_media_id |
| Get post insights | INSTAGRAM_GET_IG_MEDIA_INSIGHTS | ig_media_id, metric |
| Get user insights | INSTAGRAM_GET_USER_INSIGHTS | ig_user_id, metric, period |
| Get publishing limit | INSTAGRAM_GET_IG_USER_CONTENT_PUBLISHING_LIMIT | ig_user_id |
| Get media comments | INSTAGRAM_GET_IG_MEDIA_COMMENTS | ig_media_id |
| Get carousel children | INSTAGRAM_GET_IG_MEDIA_CHILDREN | ig_media_id |

## When to Use
Use the Instagram connection in Rube MCP to prepare an image, video or carousel for an authorized account. Confirm the account and scope before making changes.

## Limitations
- Use this skill only when the task clearly matches the scope described above.
- Do not treat the output as a substitute for environment-specific validation, testing, or expert review.
- Stop and ask for clarification if required inputs, permissions, safety boundaries, or success criteria are missing.

Confirm the exact connected account, approved media, caption and publish/schedule time before a write. Account eligibility and publishing quotas depend on the current API/login model; discover current schemas/limits rather than using historical fixed quotas. Do not bypass account requirements or repost private data; reconcile container/publish outcomes before retrying.
