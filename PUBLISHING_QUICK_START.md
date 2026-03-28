# Publishing Quick Start Guide

## Immediate Next Steps for Google Play Store

Your app is ready to be published! Here's what to do right now:

### 1. Update Package Name (Required)

Open `app.json` and change the Android package:

```json
"android": {
  "package": "com.YOURNAME.fittrack"
}
```

Replace `YOURNAME` with your company or developer name (lowercase, no spaces).

**Important:** This cannot be changed after publishing!

### 2. Install EAS CLI

```bash
npm install -g eas-cli
```

### 3. Login to Expo

```bash
eas login
```

Create an account at expo.dev if you don't have one.

### 4. Configure Project

```bash
eas build:configure
```

### 5. Build for Android

```bash
EXPO_TOKEN=fOY5TP-h0XfaVjXvw-c3hO04ZXEvmOSWzIozBXGT EAS_NO_VCS=1 eas build --platform android --profile production --non-interactive
```

This takes 10-20 minutes. You'll get a download link when done.

### 6. Set Up Google Play Console

While building, set up your app in [Google Play Console](https://play.google.com/console):

1. Click "Create app"
2. Name: FitTrack (or your choice)
3. Complete all required sections:
   - Store listing
   - Content rating
   - Pricing & distribution
   - App content

### 7. Upload Your App

**Manual:** Upload the .aab file from step 5 to Google Play Console

**OR Automated:**
```bash
eas submit --platform android --profile production
```

(Requires Google Service Account JSON - see GOOGLE_PLAY_PUBLISH.md)

### 8. Submit for Review

Review everything in Google Play Console and click "Send for review"

---

## For Apple App Store (After Account Confirmation)

Your Apple Developer account enrollment is pending. Once confirmed:

1. **Find your Team ID:**
   - Go to developer.apple.com/account
   - Click "Membership" → copy your Team ID

2. **Update eas.json** with iOS submit configuration (see APPLE_APP_STORE_PUBLISH.md)

3. **Build and submit:**
```bash
EXPO_TOKEN=fOY5TP-h0XfaVjXvw-c3hO04ZXEvmOSWzIozBXGT EAS_NO_VCS=1 eas build --platform ios --profile production --non-interactive
eas submit --platform ios --profile production
```

Complete guide: APPLE_APP_STORE_PUBLISH.md

---

## Questions?

- **Google Play:** See GOOGLE_PLAY_PUBLISH.md
- **Apple App Store:** See APPLE_APP_STORE_PUBLISH.md
- **EAS Build Issues:** https://docs.expo.dev/build/introduction/
- **Need help:** The guides have troubleshooting sections

## Important Files

- `eas.json` - Build and submit configuration
- `app.json` - App metadata and settings
- `.gitignore` - Updated to exclude credentials

## Costs

- **Google Play:** $25 one-time fee (already paid)
- **Apple App Store:** $99/year (pending)
- **EAS Build:** Free tier includes 30 builds/month

Good luck with your launch! 🚀
