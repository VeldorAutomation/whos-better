import {
  initializeLocalPoseDetector,
  detectPoseInVideo,
  analyzeExerciseReps,
  type Skeleton,
  type RepAnalysis,
} from './localPoseTracker';

interface AnalysisResult {
  repsEstimate: number;
  formQuality: 'excellent' | 'good' | 'fair' | 'needs improvement';
  formIssues: string[];
  recommendations: string[];
  confidence: 'high' | 'medium' | 'low';
  exerciseType: string;
  skeletonData?: Skeleton[];
}

export async function analyzeVideoLocally(
  videoUri: string,
  exerciseType: string,
  onProgress?: (progress: number) => void,
  onSkeletonDetected?: (skeleton: Skeleton) => void
): Promise<AnalysisResult> {
  try {
    console.log('🎯 Starting LOCAL pose-based video analysis...');
    onProgress?.(5);

    const initialized = await initializeLocalPoseDetector();
    if (!initialized) {
      throw new Error('Failed to initialize local pose detector');
    }

    onProgress?.(10);

    const videoElement = document.createElement('video');
    videoElement.src = videoUri;
    videoElement.muted = true;
    videoElement.playsInline = true;

    await new Promise<void>((resolve, reject) => {
      videoElement.onloadedmetadata = () => {
        console.log(`📹 Video loaded: ${videoElement.videoWidth}x${videoElement.videoHeight}, ${videoElement.duration.toFixed(1)}s`);
        resolve();
      };
      videoElement.onerror = () => reject(new Error('Failed to load video'));
      videoElement.load();
    });

    onProgress?.(20);

    const skeletons = await detectPoseInVideo(
      videoElement,
      (skeleton) => {
        onSkeletonDetected?.(skeleton);
      },
      (videoProgress) => {
        const adjustedProgress = 20 + (videoProgress * 0.7);
        onProgress?.(adjustedProgress);
      }
    );

    onProgress?.(90);

    if (skeletons.length < 10) {
      console.warn('⚠️ Insufficient pose detections');
      return {
        repsEstimate: 0,
        formQuality: 'needs improvement',
        formIssues: ['Could not detect body pose consistently'],
        recommendations: [
          'Ensure your full body is visible in the frame',
          'Use good lighting',
          'Position the camera to capture your entire movement',
        ],
        confidence: 'low',
        exerciseType,
        skeletonData: skeletons,
      };
    }

    console.log(`✅ Detected pose in ${skeletons.length} frames`);

    const repAnalysis = analyzeExerciseReps(skeletons, exerciseType);

    onProgress?.(95);

    const result = buildAnalysisResult(repAnalysis, exerciseType, skeletons);

    onProgress?.(100);

    return result;
  } catch (error) {
    console.error('❌ Local video analysis failed:', error);
    return {
      repsEstimate: 0,
      formQuality: 'needs improvement',
      formIssues: ['Analysis failed - ' + (error as Error).message],
      recommendations: [
        'Ensure your full body is visible',
        'Use good lighting',
        'Try recording from a side angle',
      ],
      confidence: 'low',
      exerciseType,
    };
  }
}

function buildAnalysisResult(
  repAnalysis: RepAnalysis,
  exerciseType: string,
  skeletons: Skeleton[]
): AnalysisResult {
  const exerciseLower = exerciseType.toLowerCase();
  let formQuality: 'excellent' | 'good' | 'fair' | 'needs improvement';
  let recommendations: string[] = [];

  if (repAnalysis.formScore >= 85) {
    formQuality = 'excellent';
  } else if (repAnalysis.formScore >= 70) {
    formQuality = 'good';
  } else if (repAnalysis.formScore >= 50) {
    formQuality = 'fair';
  } else {
    formQuality = 'needs improvement';
  }

  if (exerciseLower.includes('push') || exerciseLower.includes('press')) {
    recommendations = [
      'Keep your core engaged throughout',
      'Maintain a straight body line from head to heels',
      'Lower your chest close to the ground',
      'Push up explosively but with control',
    ];
  } else if (exerciseLower.includes('squat')) {
    recommendations = [
      'Keep your chest up and back straight',
      'Push through your heels',
      'Go at least parallel with the ground',
      'Keep your knees aligned with your toes',
    ];
  } else if (exerciseLower.includes('pull') || exerciseLower.includes('chin')) {
    recommendations = [
      'Pull your chin above the bar',
      'Control the descent - don\'t drop',
      'Engage your lats fully at the top',
      'Keep your core tight',
    ];
  } else {
    recommendations = [
      'Maintain consistent form throughout',
      'Control your breathing',
      'Focus on full range of motion',
    ];
  }

  const confidence = skeletons.length > 50 ? 'high' : 'medium';

  console.log(`✅ Final analysis: ${repAnalysis.repCount} reps | Quality: ${formQuality} | Form: ${repAnalysis.formScore.toFixed(0)}%`);

  return {
    repsEstimate: Math.max(repAnalysis.repCount, 0),
    formQuality,
    formIssues: repAnalysis.formIssues,
    recommendations,
    confidence,
    exerciseType,
    skeletonData: skeletons,
  };
}

export type { AnalysisResult, Skeleton };
