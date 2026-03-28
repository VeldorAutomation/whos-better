# Beta Testing Guide

This guide will help you set up beta testing for your app before the full public release.

## Benefits of Beta Testing

- Get real user feedback before public launch
- Identify bugs in real-world conditions
- Test with actual users on different devices
- Build anticipation for your launch
- Refine features based on tester input

---

## Android Beta Testing (Google Play)

Google Play offers multiple testing tracks:

### Track Options

1. **Internal Testing** (Recommended for first beta)
   - Up to 100 testers
   - Immediate availability (no review)
   - Best for friends, family, and close testers
   - Updates go live instantly

2. **Closed Testing**
   - Unlimited testers (organized in lists)
   - No review required
   - Share via link or email list
   - Good for larger beta programs

3. **Open Testing**
   - Anyone can join
   - Requires review by Google
   - Public on Play Store with "Early Access" badge

### Step 1: Build Your App

```bash
EXPO_TOKEN=fOY5TP-h0XfaVjXvw-c3hO04ZXEvmOSWzIozBXGT EAS_NO_VCS=1 eas build --platform android --profile production --non-interactive
```

### Step 2: Submit to Internal Testing

```bash
eas submit --platform android --profile beta
```

This will upload to the **internal testing** track (configured in eas.json).

### Step 3: Set Up Testing in Google Play Console

1. Go to [Google Play Console](https://play.google.com/console)
2. Select your app
3. Go to **Testing** → **Internal testing**
4. Create a new release (your build will be there)
5. Add testers:
   - Click "Testers" tab
   - Create an email list
   - Add tester emails
6. Save and publish release

### Step 4: Invite Testers

Testers will receive an email with a link to join. They can:
- Click the link
- Opt-in to testing
- Download from Play Store

**Share this link format:**
```
https://play.google.com/apps/internaltest/[YOUR_PACKAGE_ID]
```

### Alternative: Use Closed Testing

To use closed testing instead:

1. In `eas.json`, change the beta track:
```json
"beta": {
  "android": {
    "track": "alpha"
  }
}
```

2. Or manually upload the .aab file to Closed Testing in Play Console

---

## iOS Beta Testing (TestFlight)

TestFlight is Apple's official beta testing platform, automatically used for iOS builds.

### Types of TestFlight Testing

1. **Internal Testing**
   - Up to 100 testers with App Store Connect access
   - No review required
   - Instant availability

2. **External Testing**
   - Up to 10,000 testers
   - Requires App Review (usually 24 hours)
   - Can share public link

### Step 1: Build Your App

```bash
EXPO_TOKEN=fOY5TP-h0XfaVjXvw-c3hO04ZXEvmOSWzIozBXGT EAS_NO_VCS=1 eas build --platform ios --profile production --non-interactive
```

### Step 2: Submit to TestFlight

```bash
eas submit --platform ios --profile beta
```

Or wait for automatic processing after upload.

### Step 3: Set Up TestFlight Testing

1. Go to [App Store Connect](https://appstoreconnect.apple.com)
2. Select your app → **TestFlight** tab
3. Wait for build to process (5-10 minutes)

**For Internal Testing:**
1. Go to **Internal Testing** group
2. Add testers (must have App Store Connect access)
3. Testers get instant access

**For External Testing:**
1. Go to **External Testing**
2. Create a new group
3. Add build to group
4. Add testers by email
5. Submit for review
6. After approval, testers receive invite

### Step 4: Invite Testers

Testers need to:
1. Install TestFlight app from App Store
2. Open invitation email/link
3. Accept invite
4. Install your app through TestFlight

**Share public link (external testing only):**
```
https://testflight.apple.com/join/[YOUR_CODE]
```

---

## Best Practices for Beta Testing

### Before Beta Launch

1. **Test internally first**
   - Test on your own devices
   - Fix critical bugs
   - Ensure core features work

2. **Prepare testers**
   - Write clear testing instructions
   - Set expectations about bugs
   - Create feedback channels

3. **Set up feedback collection**
   - Create a feedback form (Google Forms, Typeform)
   - Set up email for bug reports
   - Use Discord/Slack for tester community

### During Beta

1. **Monitor actively**
   - Check crash reports daily
   - Respond to feedback quickly
   - Track common issues

2. **Communicate regularly**
   - Send update emails to testers
   - Explain what you're fixing
   - Thank testers for participation

3. **Release updates frequently**
   - Fix critical bugs immediately
   - Ship updates every few days
   - Keep testers engaged

### What to Test

Ask beta testers to focus on:
- **Core functionality** - Do main features work?
- **Performance** - Is the app fast/smooth?
- **UI/UX** - Is anything confusing?
- **Device compatibility** - Test on various devices
- **Edge cases** - Try unusual scenarios
- **Crashes** - Report any crashes immediately

---

## Managing Beta Updates

### Updating Android Beta

1. Make your code changes
2. Increment version code in app.json:
```json
"android": {
  "versionCode": 2
}
```
3. Build and submit:
```bash
EXPO_TOKEN=fOY5TP-h0XfaVjXvw-c3hO04ZXEvmOSWzIozBXGT EAS_NO_VCS=1 eas build --platform android --profile production --non-interactive
eas submit --platform android --profile beta
```

### Updating iOS Beta

1. Make your code changes
2. Increment build number in app.json:
```json
"ios": {
  "buildNumber": "2"
}
```
3. Build and submit:
```bash
EXPO_TOKEN=fOY5TP-h0XfaVjXvw-c3hO04ZXEvmOSWzIozBXGT EAS_NO_VCS=1 eas build --platform ios --profile production --non-interactive
eas submit --platform ios --profile beta
```

---

## Collecting Feedback

### In-App Feedback

Consider adding a feedback button in your app settings that:
- Opens email with pre-filled subject
- Links to feedback form
- Opens Discord/Slack community

### Google Forms Template

Create a form with these questions:
1. Device model and OS version
2. What were you trying to do?
3. What happened?
4. What did you expect to happen?
5. How often does this happen?
6. Screenshots (optional)
7. Overall experience rating (1-5)
8. What feature do you want most?
9. Additional comments

---

## Monitoring Beta Performance

### Android (Google Play Console)

- **Testing** → **Internal/Closed testing** → **Releases**
- View install stats
- Check crash reports: **Quality** → **Crashes & ANRs**
- Read reviews: **Testing** → **Reviews**

### iOS (App Store Connect)

- **TestFlight** → Select your app
- View installs and sessions
- Check crashes: **Activity** → **Crashes**
- Read feedback: **TestFlight Feedback**

---

## When to Move to Production

Move to full public release when:
- ✅ No critical bugs remaining
- ✅ Core features work reliably
- ✅ Crash rate is low (<1%)
- ✅ Beta testers are satisfied
- ✅ Performance is good
- ✅ You've tested on multiple devices
- ✅ Feedback has been addressed

---

## Quick Commands Reference

### Android Beta
```bash
# Build
EXPO_TOKEN=fOY5TP-h0XfaVjXvw-c3hO04ZXEvmOSWzIozBXGT EAS_NO_VCS=1 eas build --platform android --profile production --non-interactive

# Submit to internal testing
eas submit --platform android --profile beta
```

### iOS Beta
```bash
# Build
EXPO_TOKEN=fOY5TP-h0XfaVjXvw-c3hO04ZXEvmOSWzIozBXGT EAS_NO_VCS=1 eas build --platform ios --profile production --non-interactive

# Submit to TestFlight
eas submit --platform ios --profile beta
```

### Both Platforms
```bash
# Build both
EXPO_TOKEN=fOY5TP-h0XfaVjXvw-c3hO04ZXEvmOSWzIozBXGT EAS_NO_VCS=1 eas build --platform all --profile production --non-interactive

# Submit both
eas submit --platform android --profile beta
eas submit --platform ios --profile beta
```

---

## Troubleshooting

### Android: Build uploaded but not showing
- Wait 5-10 minutes for processing
- Check release wasn't rejected
- Verify app is set up in Play Console

### iOS: Build stuck processing
- Processing takes 5-15 minutes
- Check for email from Apple about issues
- Verify bundle ID matches registration

### Testers can't install
- **Android**: Ensure they're on the tester list and have accepted invite
- **iOS**: Must have TestFlight app installed first

### Updates not appearing
- Check version/build numbers were incremented
- Ensure testers refresh app store/TestFlight
- Updates can take a few minutes to propagate

---

## Next Steps

After successful beta testing:
1. Thank your beta testers
2. Fix any remaining issues
3. Prepare final marketing materials
4. Update version to 1.0.0
5. Follow PUBLISHING_QUICK_START.md for production release

Good luck with your beta! 🚀
