# Publishing to Apple App Store

This guide will walk you through publishing your app to the Apple App Store once your developer account is confirmed.

## Prerequisites

1. **Apple Developer Account** - $99/year (waiting for confirmation)
2. **EAS CLI** - Already installed
3. **Expo Account** - Already set up

## Step 1: Update App Configuration

**Update bundle identifier in app.json:**

The bundle identifier is currently set to `com.yourcompany.fittrack`. Change `yourcompany` to your actual company/developer name:

```json
"ios": {
  "bundleIdentifier": "com.YOURNAME.fittrack",
  "buildNumber": "1"
}
```

**Important:** This must match exactly what you register in App Store Connect!

## Step 2: Register Your App ID

Once your Apple Developer account is confirmed:

1. Go to [Apple Developer](https://developer.apple.com)
2. Navigate to Certificates, Identifiers & Profiles
3. Click Identifiers → "+" button
4. Select "App IDs" → Continue
5. Choose "App" → Continue
6. Fill in:
   - Description: FitTrack
   - Bundle ID: com.YOURNAME.fittrack (must match app.json)
7. Select capabilities your app needs:
   - Push Notifications (you're using notifications)
   - Any others your app requires
8. Click Continue → Register

## Step 3: Create App in App Store Connect

1. Go to [App Store Connect](https://appstoreconnect.apple.com)
2. Click "My Apps" → "+" → "New App"
3. Fill in:
   - Platform: iOS
   - Name: FitTrack (or your preferred name)
   - Primary Language: English
   - Bundle ID: Select the one you just created
   - SKU: Can be the same as bundle ID (e.g., com.yourname.fittrack)
   - User Access: Full Access
4. Click "Create"

## Step 4: Update EAS Configuration (Once Account is Confirmed)

After your Apple Developer account is confirmed, you'll need to add iOS submit configuration to `eas.json`.

### How to Find Your Apple Team ID:

1. Go to [Apple Developer](https://developer.apple.com/account)
2. Sign in with your Apple ID
3. Click on "Membership" in the sidebar
4. Your Team ID will be listed there (10-character alphanumeric code)

### How to Find Your App Store Connect App ID:

1. Create your app in App Store Connect first (Step 3)
2. Go to your app in App Store Connect
3. Click "App Information" in the sidebar
4. The Apple ID is listed there (numeric ID)

### Then add to eas.json:

```json
"submit": {
  "production": {
    "android": {
      "serviceAccountKeyPath": "./google-service-account.json",
      "track": "internal"
    },
    "ios": {
      "appleId": "ferguskeating4@gmail.com",
      "ascAppId": "YOUR_APP_STORE_CONNECT_APP_ID",
      "appleTeamId": "YOUR_10_CHAR_TEAM_ID"
    }
  }
}
```

**Note:** You can skip this step and still build - `eas submit` will work without it, you'll just need to upload manually using Transporter app or Xcode.

## Step 5: Build for iOS

```bash
EXPO_TOKEN=fOY5TP-h0XfaVjXvw-c3hO04ZXEvmOSWzIozBXGT EAS_NO_VCS=1 eas build --platform ios --profile production --non-interactive
```

This will:
- Prompt you to set up credentials (follow the prompts)
- Generate necessary certificates and provisioning profiles
- Build your app (takes 15-25 minutes)

## Step 6: Complete App Store Listing

In App Store Connect, fill out all required information:

### App Information
- Subtitle (30 characters)
- Privacy Policy URL
- Category (Primary & Secondary)
- Content Rights

### Pricing & Availability
- Price: Free
- Availability: Select countries

### App Privacy
Complete the privacy questionnaire about what data you collect

### Age Rating
Complete the age rating questionnaire

### Version Information

**Screenshots Required (per device size):**
- 6.7" iPhone (1290 x 2796 pixels) - Required
- 6.5" iPhone (1284 x 2778 pixels)
- 5.5" iPhone (1242 x 2208 pixels)

You need at least 2-3 screenshots per size.

**Other Required Items:**
- App Preview (optional video)
- Description (4000 characters max)
- Keywords (100 characters max)
- Support URL
- Marketing URL (optional)
- Version number (must match app.json)
- Copyright
- What's New (release notes)

### App Icon
- Must be 1024x1024 PNG
- No transparency
- No rounded corners (iOS adds them)

## Step 7: Submit for Review

### Option A: Manual Upload

1. After build completes, download IPA from EAS
2. Upload using Transporter app:
   - Install Transporter from Mac App Store
   - Sign in with Apple ID
   - Drag IPA file to Transporter
   - Click "Deliver"
3. In App Store Connect:
   - Go to your app
   - Under "Build", click "+" and select the build
   - Complete TestFlight compliance questions
   - Click "Submit for Review"

### Option B: Automated Submission (Recommended)

```bash
eas submit --platform ios --profile production
```

This will:
- Upload your build to App Store Connect
- You still need to manually select the build and submit in App Store Connect

## Step 8: TestFlight (Optional but Recommended)

Before submitting to App Store:

1. In App Store Connect, go to TestFlight
2. Your build will appear after processing (5-10 minutes)
3. Add yourself as an internal tester
4. Install TestFlight app on your iPhone
5. Test thoroughly

## Step 9: Submit for Review

1. In App Store Connect → App Store → [Your App]
2. Click "Prepare for Submission"
3. Select your build
4. Complete all required fields
5. Click "Add for Review"
6. Click "Submit to App Review"

## Step 10: Wait for Review

- First review: 24-48 hours (can take up to 7 days)
- Updates: Usually 24 hours
- You'll get email notifications about status changes

## Review Status Meanings

- **Waiting for Review**: In queue
- **In Review**: Being reviewed by Apple
- **Pending Developer Release**: Approved, waiting for you to release
- **Ready for Sale**: Live on App Store
- **Rejected**: Fix issues and resubmit

## Updating Your App

When you make changes:

1. Increment `buildNumber` in app.json:
```json
"ios": {
  "buildNumber": "2"  // was 1
}
```

2. Update `version` for major/minor updates:
```json
"version": "1.0.1"  // was 1.0.0
```

3. Build and submit:
```bash
EXPO_TOKEN=fOY5TP-h0XfaVjXvw-c3hO04ZXEvmOSWzIozBXGT EAS_NO_VCS=1 eas build --platform ios --profile production --non-interactive
eas submit --platform ios --profile production
```

4. In App Store Connect, create a new version and repeat submission

## Common Rejection Reasons

### Technical Issues
- App crashes on launch
- Incomplete information
- Broken features
- Missing required device capabilities

### Guideline Violations
- Misleading app description
- Copycat apps
- Spam or low-quality content
- Missing privacy policy

### Privacy Issues
- Not explaining why you need permissions
- Collecting data without disclosure
- Missing privacy policy

### How to Fix Rejections
1. Read the rejection email carefully
2. Fix the issues
3. Respond to reviewer in Resolution Center
4. Increment build number
5. Create new build
6. Resubmit

## App Store Optimization (ASO)

### App Name
- Keep it simple and searchable
- Max 30 characters
- Include your main keyword if possible

### Keywords
- 100 characters total
- Separate with commas
- No spaces between keywords
- Include synonyms and variations
- Update every version

### Description
- First 2-3 lines are critical (visible without expanding)
- Highlight key features
- Use bullet points
- Include social proof if available

### Screenshots
- Show actual app functionality
- Add descriptive captions
- Use consistent branding
- First 2-3 are most important

## Important Apple Requirements

### Privacy
- Privacy policy is required
- Must explain all data collection
- In-app privacy details must be accurate
- Update when you change data practices

### Performance
- App must not crash
- Must work on all supported devices
- No significant bugs
- Fast loading times

### Design
- Follow iOS Human Interface Guidelines
- Use standard iOS controls where appropriate
- Support latest iOS features when relevant
- Work well on all device sizes

## After Launch

### Monitor
- Check crash reports daily
- Respond to reviews
- Watch ratings
- Monitor download stats

### Maintain
- Update for new iOS versions
- Fix bugs quickly
- Add requested features
- Keep content fresh

### Promote
- Share on social media
- Ask happy users for reviews
- Create a landing page
- Consider paid advertising

## Cost Summary

- Apple Developer Account: $99/year
- EAS Build: Free tier available, paid plans for more builds
- Total minimum: $99/year

## Helpful Resources

- App Store Review Guidelines: https://developer.apple.com/app-store/review/guidelines/
- Human Interface Guidelines: https://developer.apple.com/design/human-interface-guidelines/
- EAS iOS Builds: https://docs.expo.dev/build-reference/ios-capabilities/
- App Store Connect Help: https://help.apple.com/app-store-connect/

## When Your Account Is Confirmed

Run these commands in order:

```bash
# 1. Build iOS app
EXPO_TOKEN=fOY5TP-h0XfaVjXvw-c3hO04ZXEvmOSWzIozBXGT EAS_NO_VCS=1 eas build --platform ios --profile production --non-interactive

# 2. Submit to App Store
eas submit --platform ios --profile production

# 3. Complete listing in App Store Connect
# 4. Submit for review
# 5. Wait 24-48 hours for approval
```
