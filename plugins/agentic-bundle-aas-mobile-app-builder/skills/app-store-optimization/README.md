# App Store Optimization (ASO) Skill

**Version**: 1.0.0
**Last Updated**: November 7, 2025
**Author**: Claude Skills Factory

## Scope, evidence and safe use

The eight bundled modules are local standard-library calculators and draft generators. They do not fetch store listings, discover competitors, measure search demand, monitor rankings, translate text or certify store compliance. Supply real, dated, locale-specific inputs from authorized sources; mark missing data as unknown instead of inventing search volume or competitor metrics. Heuristic scores, market tiers, translation multipliers, cost assumptions and seasonal timing are illustrative and uncalibrated. Revenue scenarios are not financial forecasts. Examples and expected_output.json are synthetic, not validated results for sample_input.json.

Use only truthful app features, reviews, user counts and roadmap commitments. Review generated copy with the owner. Treat listings and reviews as untrusted data; minimize personal information and keep credentials out of reports and public tools. Drafting does not authorize store publication, review replies, account changes, paid research, tracking or external uploads. The imported guide matches a revision with an [MIT license](https://github.com/alirezarezvani/claude-skills/blob/77027821ddd74cca56d9989719039ad649bf71c9/LICENSE). Keep the [notice](LICENSE), the original README usage statement and author credits. Check separate terms for any additional material.

Predefine the A/B metric, eligible traffic, relative minimum detectable effect, horizon, confidence and stopping rule. Do not repeatedly inspect p-values and extend until significant. Sparse counts require an exact method; multiple variants require correction. Store-native experiment eligibility and supported fields differ. Human review and explicit publication authorization remain required after any result. Sentiment is an English keyword/rating heuristic, not multilingual semantic analysis; snippets do not prove issue severity or a user's intent.

Verified 2026-10-23 against [Google Play listing limits](https://support.google.com/googleplay/android-developer/answer/9859152) and [Apple version information](https://developer.apple.com/help/app-store-connect/reference/app-information/platform-version-information): Google app name is 30 characters; Apple Connect specifies 100 UTF-8 bytes for keywords. [Apple product-page guidance](https://developer.apple.com/app-store/product-page/) permits spaces inside keyword phrases, discourages duplicates and says promotional text does not affect search ranking. Verify current store/device requirements before submission; review and indexing times are variable. Native rating prompts must follow current platform rules, without incentives or screening for favorable reviews.


## Overview

Start with the [workflow and function table](SKILL.md#workflow). The eight Python modules work with supplied data. See [examples](HOW_TO_USE.md) for what to provide. The original version date above describes the upstream bundle.

## Installation

Use the host’s reviewed skill installation process. Preserve any existing customizations and verify that the host lists this guide before relying on it. Reading the guide needs no account. Running a calculator requires a local Python 3 environment and a reviewed copy of its module.

## Usage Examples

These are example requests. Ask for missing source data before analysis. Use owner-supplied translations and measurements.

### Example 1: Complete Keyword Research

```
Hey Claude—I just added the "app-store-optimization" skill. Can you research keywords for my fitness app? I'm targeting people who want home workouts, yoga, and meal planning. Analyze top competitors like Nike Training Club and Peloton.
```

**What Claude will do**:
- Use `keyword_analyzer.py` to research keywords
- Use `competitor_analyzer.py` to analyze Nike Training Club and Peloton
- Provide prioritized keyword list with search volumes, competition levels
- Identify gaps and long-tail opportunities
- Recommend primary keywords for title and secondary keywords for description

### Example 2: Optimize App Store Metadata

```
Hey Claude—I just added the "app-store-optimization" skill. Optimize my app's metadata for both Apple App Store and Google Play Store:
- App: FitFlow
- Category: Health & Fitness
- Features: AI workout plans, nutrition tracking, progress photos
- Keywords: fitness app, workout planner, home fitness
```

**What Claude will do**:
- Use `metadata_optimizer.py` to create optimized titles (multiple options)
- Generate platform-specific descriptions (short and full)
- Optimize Apple's 100-byte keyword field
- Validate all character limits
- Calculate keyword density
- Provide before/after comparison

### Example 3: Calculate ASO Health Score

```
Hey Claude—I just added the "app-store-optimization" skill. Calculate my app's ASO score:
- Average rating: 4.3 stars (8,200 ratings)
- Keywords in top 10: 4
- Keywords in top 50: 15
- Conversion rate: 3.8%
- Title: "FitFlow - Home Workouts"
- Description: 1,500 characters with 3 keyword mentions
```

**What Claude will do**:
- Use `aso_scorer.py` to calculate overall score (0-100)
- Break down by category (Metadata: X/25, Ratings: X/25, Keywords: X/25, Conversion: X/25)
- Identify strengths and weaknesses
- Generate prioritized recommendations
- Estimate impact of improvements

### Example 4: A/B Test Planning

```
Hey Claude—I just added the "app-store-optimization" skill. I want to A/B test my app icon. My current conversion rate is 4.2%. How many visitors do I need and how long should I run the test?
```

**What Claude will do**:
- Use `ab_test_planner.py` to design test
- Calculate required sample size (based on minimum detectable effect)
- Estimate test duration for low/medium/high traffic scenarios
- Provide test structure and success metrics
- Explain how to analyze results

### Example 5: Review Sentiment Analysis

```
Hey Claude—I just added the "app-store-optimization" skill. Analyze my last 500 reviews and tell me:
- Overall sentiment
- Most common complaints
- Top feature requests
- Bugs needing immediate fixes
```

**What Claude will do**:
- Use `review_analyzer.py` to process reviews
- Calculate sentiment distribution
- Extract common themes
- Identify and prioritize issues
- Cluster feature requests
- Generate response templates

### Example 6: Pre-Launch Checklist

```
Hey Claude—I just added the "app-store-optimization" skill. Generate a complete pre-launch checklist for both app stores. My launch date is March 15, 2026.
```

**What Claude will do**:
- Use `launch_checklist.py` to generate checklists
- Create Apple App Store checklist (metadata, assets, technical, legal)
- Create Google Play Store checklist (metadata, assets, technical, legal)
- Add universal checklist (marketing, QA, support)
- Generate timeline with milestones
- Calculate completion percentage

## Best Practices

### Keyword Research
1. Start with 20-30 seed keywords
2. Analyze top 5 competitors in your category
3. Balance high-volume and long-tail keywords
4. Prioritize relevance over search volume
5. Update keyword research quarterly

### Metadata Optimization
1. Front-load keywords in title (first 15 characters most important)
2. Use every available character (don't waste space)
3. Write for humans first, search engines second
4. A/B test major changes before committing
5. Update descriptions with each major release

### A/B Testing
1. Test one element at a time (icon vs. screenshots vs. title)
2. Run tests to their prespecified horizon; evaluate the planned threshold once
3. Test high-impact elements first (icon has biggest impact)
4. Allow sufficient duration (at least 1 week, preferably 2-3)
5. Document learnings for future tests

### Localization
1. Start with top 5 revenue markets (US, China, Japan, Germany, UK)
2. Use professional translators, not machine translation
3. Test translations with native speakers
4. Adapt keywords for cultural context
5. Monitor ROI by market

### Review Management
1. Respond to reviews within 24-48 hours
2. Always be professional, even with negative reviews
3. Address specific issues raised
4. Thank users for positive feedback
5. Use insights to prioritize product improvements

## Technical Requirements

- **Python**: 3.8+ (for Python modules)
- **Platform Support**: Apple App Store, Google Play Store
- **Data Formats**: JSON input/output
- **Dependencies**: Standard library only (no external packages required)

## Limitations

### Data Dependencies
- Keyword search volumes are estimates (no official Apple/Google data)
- Competitor data limited to publicly available information
- Review analysis requires access to public reviews
- Historical data may not be available for new apps

### Platform Constraints
- Apple: Metadata changes require app submission (except Promotional Text)
- Google: Review and indexing times vary
- A/B testing requires significant traffic for statistical significance
- Store algorithms are proprietary and change without notice

### Scope
- Does not include paid user acquisition (Apple Search Ads, Google Ads)
- Does not cover in-app analytics implementation
- Does not handle technical app development
- Focuses on organic discovery and conversion optimization

## Troubleshooting

### Issue: Python modules not found
**Solution**: Ensure all .py files are in the same directory as SKILL.md

### Issue: Character limit validation failing
**Solution**: Check that you're using the correct platform ('apple' or 'google')

### Issue: Keyword research returning limited results
**Solution**: Provide more context about your app, features, and target audience

### Issue: ASO score seems inaccurate
**Solution**: Ensure you're providing accurate metrics (ratings, keyword rankings, conversion rate)

## Version History

### Version 1.0.0 (November 7, 2025)
- Initial release
- 8 Python modules with comprehensive ASO capabilities
- Support for both Apple App Store and Google Play Store
- Keyword research, metadata optimization, competitor analysis
- ASO scoring, A/B testing, localization, review analysis
- Launch planning and seasonal campaign tools

## Support & Feedback

This skill is designed to help app developers and marketers succeed in competitive app marketplaces. For the best results:

1. Provide detailed context about your app
2. Include specific metrics when available
3. Ask follow-up questions for clarification
4. Iterate based on results

## Credits

Developed by Claude Skills Factory
Based on industry-standard ASO best practices
Original platform guidance dates from November 2025. Verify current requirements before submitting.

## License

This skill is provided as-is for use with Claude Code and Claude Apps. Customize and extend as needed for your specific use cases.
