# Download the reviews of the person's own app

`scripts/export_reviews.py` reads them through Apple's App Store Connect API. You need this only if there is no file yet.

**Ask first.** The download uses a private key of the person's developer account. Name the key file and the app, say that the
script only reads reviews, and that the texts will then be read by the model you run on. Go ahead when the person has said yes
to this key, also if it lies open in the project or in an environment variable. No answer means no download.

**What has been tested.** Only a stand-in for Apple's API, built from Apple's documentation (`tests/test_export.py` in the
[source](https://github.com/masapasa/app-store-reviews-export)). If Apple answers differently, show the person the message and
don't work around it.

```sh
python3 SKILL/scripts/export_reviews.py --app <App Store link, its number, or bundle ID> \
  --key <AuthKey_XXXXXXXXXX.p8> --issuer <issuer ID> --versions --out app-reviews/reviews.json
```

- The bundle ID is in the Xcode project (`PRODUCT_BUNDLE_IDENTIFIER`), in `app.json` (Expo) or in fastlane's `Appfile`.
- Without `--key` the script uses `ASC_PRIVATE_KEY_PATH`, `ASC_KEY_ID` and `ASC_ISSUER_ID` if they are set.
- An individual key has no issuer ID: leave `--issuer` out. No key yet? App Store Connect → Users and Access →
  Integrations → Team Keys; the role Customer Support is enough to read reviews.
- `--since 2027-01-01`, `--stars 1,2,3`, `--countries USA,DEU` and `--unanswered` fetch less. `--versions` fills in the app
  version at the cost of a few more requests.
- Reviewers' nicknames are personal data. The script leaves them out unless you add `--nicknames`; you don't need them.

What the script does with the key: it reads the file you name, lets `openssl` sign a token that lasts 15 minutes, and sends
that token to `api.appstoreconnect.apple.com`. It contacts no other address, sends only GET requests, and neither prints nor
copies the key. Never do that yourself either, and never commit it.

Apple's API covers only the apps of that account, and it lists no ratings without a text.
