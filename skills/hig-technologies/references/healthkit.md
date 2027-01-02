# HealthKit design review

A weekly activity chart has a blank Tuesday.

1. Map each requested data type and read or write purpose to a visible feature. Present the reason when the user reaches that feature and keep the rest of the app usable without it.
2. Use empty query results, a recorded zero and a failed query as separate fixtures. Reading may return no data when permission is withheld. Avoid inferring refusal or plotting a zero from silence.
3. Check the chart, spoken summary and trend calculation for missing values. Use synthetic samples only. See [HealthKit authorization](https://developer.apple.com/documentation/healthkit/authorizing-access-to-health-data).

Check the target platform against [Apple’s HealthKit guidance](https://developer.apple.com/design/human-interface-guidelines/healthkit).
