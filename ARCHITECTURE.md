# Video Analysis Architecture

## Current Status: Your Problem

```
📱 Your App
   ↓ Extracts 60 frames ✅
   ↓
🔥 Supabase Edge Function
   ↓ Checks for Python service
   ↓ ❌ PYTHON_ANALYZER_URL not configured
   ↓
🤖 GPT-4 Vision (Fallback)
   ↓ Only uses 8 sampled frames ❌
   ↓
📊 Result: 2 reps (should be 10!) ❌
```

## After Deploying Python Service: Solution

```
📱 Your App
   ↓ Extracts 60 frames ✅
   ↓
🔥 Supabase Edge Function
   ↓ Checks for Python service
   ↓ ✅ PYTHON_ANALYZER_URL configured
   ↓
🐍 Python MediaPipe Service
   ↓ Analyzes ALL 60 frames ✅
   ↓ Calculates joint angles ✅
   ↓ Counts reps accurately ✅
   ↓
📊 Result: 10 reps (correct!) ✅
```

## What Each Component Does

### 1. Mobile App (React Native/Expo)
- **Records video** (up to 30 seconds)
- **Extracts frames** every 500ms → 60 frames
- **Converts to base64** for transmission
- **Uploads video** to Supabase storage
- **Sends frames** to edge function

**Location**: `components/TrainingLoggingModal.tsx` (line 247)

### 2. Supabase Edge Function
- **Receives** 60 base64 frames
- **Tries Python service first** (if configured)
- **Falls back to GPT-4** (if Python unavailable)
- **Returns** analysis results

**Location**: `supabase/functions/analyze-workout/index.ts` (line 42)

### 3. Python MediaPipe Service
- **Processes** all 60 frames
- **Detects** body pose landmarks
- **Calculates** joint angles (elbow, knee, hip)
- **Counts reps** by tracking movement patterns
- **Analyzes form** based on exercise type

**Location**: `python-analyzer/app.py`

## How Rep Counting Works

### MediaPipe Approach (Accurate)

```python
For each frame:
  1. Detect body landmarks (33 points)
  2. Calculate joint angles:
     - Pushups: Shoulder → Elbow → Wrist
     - Squats: Hip → Knee → Ankle
  3. Track state:
     - Down position: angle < 100°
     - Up position: angle > 140°
  4. Count transition:
     - Down → Up = 1 rep

Result: Precise count across ALL frames
```

### GPT-4 Vision Approach (Inaccurate)

```
1. Sample 8 frames from 60 (every 7th frame)
2. Ask AI to "count reps" visually
3. AI makes educated guess
4. Often misses reps between sampled frames

Result: Approximate count, often wrong
```

## Deployment Flow

```
1. Deploy Python Service
   ├─ Railway/Render/Fly
   └─ Get service URL

2. Configure Supabase
   ├─ Add PYTHON_ANALYZER_URL
   └─ Point to Python service

3. Test
   ├─ Record workout video
   ├─ Submit for analysis
   └─ Verify accurate reps
```

## API Flow

### Request (from App to Edge Function)
```json
{
  "imageUrl": "https://supabase.co/storage/video.mp4",
  "frameData": ["data:image/jpeg;base64,...", "..."], // 60 frames
  "analysisType": "workout",
  "workoutType": "pushups",
  "mediaType": "video"
}
```

### Request (from Edge Function to Python)
```json
{
  "frames": ["data:image/jpeg;base64,...", "..."], // All 60 frames
  "workoutType": "pushups"
}
```

### Response (from Python to Edge Function)
```json
{
  "exerciseType": "pushups",
  "repsEstimate": 10,
  "sets": 1,
  "formQuality": "good",
  "formIssues": ["Form looks solid overall"],
  "recommendations": ["Keep up the great work"],
  "difficultyLevel": "intermediate",
  "confidence": "high",
  "framesAnalyzed": 60,
  "totalFrames": 60
}
```

## Cost Comparison

### With Python Service
- **Python hosting**: $0-5/month (Railway/Render)
- **Processing**: Free (MediaPipe is open source)
- **Per analysis**: $0.00

### Without Python Service (GPT-4 Fallback)
- **Per analysis**: $0.02-0.05
- **100 analyses/month**: $2-5
- **1000 analyses/month**: $20-50

**Python service pays for itself after ~100 video analyses!**

## Next Steps

1. **Read**: `python-analyzer/QUICK_START.md`
2. **Deploy**: Python service to Railway (5 min)
3. **Configure**: Add URL to Supabase
4. **Test**: Record 10 pushups → Get 10 reps!
