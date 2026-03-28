# Publishing to Google Play Store

This guide will walk you through publishing your app to the Google Play Store.

## Prerequisites

1. **Google Play Console Account** - ✅ You have this confirmed
2. **EAS CLI** - Install globally: `npm install -g eas-cli`
3. **Expo Account** - Create one at expo.dev if you haven't already

## Step 1: Configure Your App

**Update package name in app.json:**

The package name is currently set to `com.yourcompany.fittrack`. You should change `yourcompany` to your actual company/developer name:

```json
"android": {
  "package": "com.YOURNAME.fittrack"
}
```

**Important:** Once published, you cannot change the package name!

## Step 2: Login to EAS

```bash
eas login
```

## Step 3: Configure Your Project

```bash
eas build:configure
```

This will link your project to your Expo account.

## Step 4: Build for Android

### For Testing (APK)
```bash
EXPO_TOKEN=fOY5TP-h0XfaVjXvw-c3hO04ZXEvmOSWzIozBXGT EAS_NO_VCS=1 eas build --platform android --profile preview --non-interactive
```

### For Production (AAB - Required for Play Store)
```bash
EXPO_TOKEN=fOY5TP-h0XfaVjXvw-c3hO04ZXEvmOSWzIozBXGT EAS_NO_VCS=1 eas build --platform android --profile production --non-interactive
```

The build will take 10-20 minutes. You'll get a link to download the .aab file.

## Step 5: Google Play Console Setup

### Create Your App
1. Go to [Google Play Console](https://play.google.com/console)
2. Click "Create app"
3. Fill in:
   - App name: FitTrack (or your preferred name)
   - Default language
   - App or game: App
   - Free or paid: Free
4. Accept declarations and click "Create app"

### Complete Store Listing

Navigate to "Store presence" → "Main store listing" and fill in:

**Required fields:**
- App name
- Short description (80 characters max)
- Full description (4000 characters max)
- App icon (512x512 PNG)
- Feature graphic (1024x500 JPEG/PNG)
- Screenshots (at least 2, JPEG/PNG, 16:9 or 9:16 aspect ratio)
- App category
- Content rating questionnaire
- Privacy policy URL

### Set Up Content Rating
1. Go to "Content rating"
2. Fill out the questionnaire
3. Submit for rating

### Set Up Pricing & Distribution
1. Go to "Pricing & distribution"
2. Select countries where your app will be available
3. Confirm it's free
4. Complete the declarations

## Step 6: Upload Your App

### Option A: Manual Upload
1. Go to "Production" → "Create new release"
2. Upload the .aab file from Step 4
3. Add release notes
4. Review and roll out

### Option B: Automated Submission (Recommended)

First, get your Google Service Account JSON:

1. Go to Google Play Console
2. Settings (gear icon) → API access
3. Create a new service account or use existing
4. Grant "Release Manager" permissions
5. Download the JSON key file
6. Save it as `google-service-account.json` in your project root
7. **Add to .gitignore** (never commit this file!)

Then submit automatically:

```bash
eas submit --platform android --profile production
```

## Step 7: Review & Publish

1. Go to "Publishing overview" in Play Console
2. Review all sections - everything must have a green checkmark
3. Click "Send for review"
4. Google typically reviews in 1-3 days

## Step 8: Track Your Release

Track status in "Release" → "Production" → "Releases"

States:
- **Pending publication**: Approved, being deployed
- **Available**: Live on Play Store
- **Rejected**: Fix issues and resubmit

## Updating Your App

When you make changes:

1. Increment `versionCode` in app.json:
```json
"android": {
  "versionCode": 2  // was 1
}
```

2. Update `version` if needed:
```json
"version": "1.0.1"  // was 1.0.0
```

3. Build and submit again:
```bash
EXPO_TOKEN=fOY5TP-h0XfaVjXvw-c3hO04ZXEvmOSWzIozBXGT EAS_NO_VCS=1 eas build --platform android --profile production --non-interactive
eas submit --platform android --profile production
```

## Common Issues

### Build Failed
- Check expo-doctor: `npx expo-doctor`
- Review build logs in the EAS dashboard
- Ensure all dependencies are compatible

### Submission Rejected
- Missing privacy policy
- Incomplete store listing
- Content rating not completed
- Target API level too old (must be API 33+)

### App Crashes
- Test with: `EXPO_TOKEN=fOY5TP-h0XfaVjXvw-c3hO04ZXEvmOSWzIozBXGT EAS_NO_VCS=1 eas build --platform android --profile preview --non-interactive`
- Install APK on real device
- Check crash logs in Play Console

## Testing Before Publishing

1. Build preview APK: `EXPO_TOKEN=fOY5TP-h0XfaVjXvw-c3hO04ZXEvmOSWzIozBXGT EAS_NO_VCS=1 eas build --platform android --profile preview --non-interactive`
2. Download and install on Android device
3. Test all features thoroughly
4. Fix any issues before production build

## Important Notes

- First review can take up to 7 days
- Updates typically review in 1-3 days
- Keep your app updated with latest Android API levels
- Respond to user reviews
- Monitor crash reports in Play Console
- Apps must comply with Google Play policies

## Need Help?

- EAS Build Docs: https://docs.expo.dev/build/introduction/
- Submit Docs: https://docs.expo.dev/submit/introduction/
- Play Console Help: https://support.google.com/googleplay/android-developer/
