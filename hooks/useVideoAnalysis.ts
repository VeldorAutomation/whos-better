import { useState } from 'react';
import { Platform } from 'react-native';
import { analyzeVideoLocally } from '../lib/localVideoAnalyzer';

interface PoseAnalysisResult {
  repsEstimate: number;
  formQuality: 'excellent' | 'good' | 'fair' | 'needs improvement';
  formIssues: string[];
  recommendations: string[];
  confidence: 'high' | 'medium' | 'low';
  exerciseType: string;
}

interface PoseLandmark {
  x: number;
  y: number;
  z: number;
  visibility: number;
}

interface PoseFrame {
  landmarks: PoseLandmark[];
  timestamp: number;
}

const LANDMARK_INDICES = {
  NOSE: 0,
  LEFT_SHOULDER: 11,
  RIGHT_SHOULDER: 12,
  LEFT_ELBOW: 13,
  RIGHT_ELBOW: 14,
  LEFT_WRIST: 15,
  RIGHT_WRIST: 16,
  LEFT_HIP: 23,
  RIGHT_HIP: 24,
  LEFT_KNEE: 25,
  RIGHT_KNEE: 26,
  LEFT_ANKLE: 27,
  RIGHT_ANKLE: 28,
};

function getDistance(p1: PoseLandmark, p2: PoseLandmark): number {
  const dx = p1.x - p2.x;
  const dy = p1.y - p2.y;
  const dz = p1.z - p2.z;
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

function smoothSignal(values: number[], windowSize: number = 5): number[] {
  const smoothed: number[] = [];
  for (let i = 0; i < values.length; i++) {
    const start = Math.max(0, i - Math.floor(windowSize / 2));
    const end = Math.min(values.length, i + Math.floor(windowSize / 2) + 1);
    const window = values.slice(start, end);
    const avg = window.reduce((a, b) => a + b, 0) / window.length;
    smoothed.push(avg);
  }
  return smoothed;
}

function findPeaksAndValleys(signal: number[]): { peaks: number[]; valleys: number[] } {
  const peaks: number[] = [];
  const valleys: number[] = [];

  for (let i = 1; i < signal.length - 1; i++) {
    if (signal[i] > signal[i - 1] && signal[i] > signal[i + 1]) {
      peaks.push(i);
    }
    if (signal[i] < signal[i - 1] && signal[i] < signal[i + 1]) {
      valleys.push(i);
    }
  }

  return { peaks, valleys };
}

function countRepsFromJointMovement(
  frames: PoseFrame[],
  exerciseType: string
): { reps: number; formIssues: string[]; recommendations: string[] } {
  const formIssues: string[] = [];
  const recommendations: string[] = [];

  if (frames.length === 0) {
    return { reps: 0, formIssues: ['No pose data detected'], recommendations: ['Ensure full body is visible'] };
  }

  const exerciseLower = exerciseType.toLowerCase();

  if (exerciseLower.includes('push') || exerciseLower.includes('press')) {
    return analyzePushUps(frames, formIssues, recommendations);
  } else if (exerciseLower.includes('squat')) {
    return analyzeSquats(frames, formIssues, recommendations);
  } else if (exerciseLower.includes('pull') || exerciseLower.includes('chin')) {
    return analyzePullUps(frames, formIssues, recommendations);
  } else if (exerciseLower.includes('curl')) {
    return analyzeCurls(frames, formIssues, recommendations);
  } else if (exerciseLower.includes('jump') && exerciseLower.includes('rope')) {
    return analyzeJumpRope(frames, formIssues, recommendations);
  } else if (exerciseLower.includes('lunge')) {
    return analyzeLunges(frames, formIssues, recommendations);
  } else {
    return analyzeGenericExercise(frames, formIssues, recommendations);
  }
}

function analyzePushUps(
  frames: PoseFrame[],
  formIssues: string[],
  recommendations: string[]
): { reps: number; formIssues: string[]; recommendations: string[] } {
  const shoulderHeights: number[] = [];

  for (const frame of frames) {
    const leftShoulder = frame.landmarks[LANDMARK_INDICES.LEFT_SHOULDER];
    const rightShoulder = frame.landmarks[LANDMARK_INDICES.RIGHT_SHOULDER];

    if (leftShoulder.visibility > 0.5 && rightShoulder.visibility > 0.5) {
      const avgShoulderY = (leftShoulder.y + rightShoulder.y) / 2;
      shoulderHeights.push(avgShoulderY);
    }
  }

  if (shoulderHeights.length < 10) {
    formIssues.push('Insufficient visibility of shoulders');
    recommendations.push('Position camera to capture full upper body');
    return { reps: 0, formIssues, recommendations };
  }

  const smoothed = smoothSignal(shoulderHeights, 7);
  const { peaks, valleys } = findPeaksAndValleys(smoothed);

  const reps = Math.min(peaks.length, valleys.length);

  const range = Math.max(...smoothed) - Math.min(...smoothed);
  if (range < 0.1) {
    formIssues.push('Limited range of motion detected');
    recommendations.push('Go deeper - lower your chest closer to the ground');
  } else if (range < 0.15) {
    formIssues.push('Moderate range of motion');
    recommendations.push('Try to increase your depth for better muscle engagement');
  } else {
    formIssues.push('Good range of motion');
    recommendations.push('Maintain this depth throughout your set');
  }

  const avgElbowAngle = calculateAverageElbowAngle(frames);
  if (avgElbowAngle > 0 && avgElbowAngle < 60) {
    formIssues.push('Elbows too close to body');
    recommendations.push('Widen elbow angle slightly for better chest activation');
  }

  return { reps, formIssues, recommendations };
}

function analyzeSquats(
  frames: PoseFrame[],
  formIssues: string[],
  recommendations: string[]
): { reps: number; formIssues: string[]; recommendations: string[] } {
  const hipHeights: number[] = [];

  for (const frame of frames) {
    const leftHip = frame.landmarks[LANDMARK_INDICES.LEFT_HIP];
    const rightHip = frame.landmarks[LANDMARK_INDICES.RIGHT_HIP];

    if (leftHip.visibility > 0.5 && rightHip.visibility > 0.5) {
      const avgHipY = (leftHip.y + rightHip.y) / 2;
      hipHeights.push(avgHipY);
    }
  }

  if (hipHeights.length < 10) {
    formIssues.push('Insufficient visibility of hips');
    recommendations.push('Position camera to capture full body from the side');
    return { reps: 0, formIssues, recommendations };
  }

  const smoothed = smoothSignal(hipHeights, 7);
  const { peaks, valleys } = findPeaksAndValleys(smoothed);

  const reps = Math.min(peaks.length, valleys.length);

  const range = Math.max(...smoothed) - Math.min(...smoothed);
  if (range < 0.15) {
    formIssues.push('Limited squat depth');
    recommendations.push('Go deeper - aim for thighs parallel to ground');
  } else if (range < 0.25) {
    formIssues.push('Good squat depth');
    recommendations.push('Great form - maintain this depth');
  } else {
    formIssues.push('Excellent squat depth');
    recommendations.push('Perfect range of motion');
  }

  return { reps, formIssues, recommendations };
}

function analyzePullUps(
  frames: PoseFrame[],
  formIssues: string[],
  recommendations: string[]
): { reps: number; formIssues: string[]; recommendations: string[] } {
  const chinHeights: number[] = [];

  for (const frame of frames) {
    const nose = frame.landmarks[LANDMARK_INDICES.NOSE];
    if (nose.visibility > 0.5) {
      chinHeights.push(nose.y);
    }
  }

  if (chinHeights.length < 10) {
    formIssues.push('Insufficient visibility of upper body');
    return { reps: 0, formIssues, recommendations };
  }

  const smoothed = smoothSignal(chinHeights, 7);
  const { peaks, valleys } = findPeaksAndValleys(smoothed);

  const reps = Math.min(valleys.length, peaks.length);

  const range = Math.max(...smoothed) - Math.min(...smoothed);
  if (range < 0.2) {
    formIssues.push('Limited range - pull higher');
    recommendations.push('Get your chin above the bar');
  } else {
    formIssues.push('Good range of motion');
    recommendations.push('Keep pulling to full height');
  }

  return { reps, formIssues, recommendations };
}

function analyzeCurls(
  frames: PoseFrame[],
  formIssues: string[],
  recommendations: string[]
): { reps: number; formIssues: string[]; recommendations: string[] } {
  const wristHeights: number[] = [];

  for (const frame of frames) {
    const leftWrist = frame.landmarks[LANDMARK_INDICES.LEFT_WRIST];
    const rightWrist = frame.landmarks[LANDMARK_INDICES.RIGHT_WRIST];

    if (leftWrist.visibility > 0.5 && rightWrist.visibility > 0.5) {
      const avgWristY = (leftWrist.y + rightWrist.y) / 2;
      wristHeights.push(avgWristY);
    }
  }

  if (wristHeights.length < 10) {
    formIssues.push('Insufficient visibility of arms');
    return { reps: 0, formIssues, recommendations };
  }

  const smoothed = smoothSignal(wristHeights, 7);
  const { peaks, valleys } = findPeaksAndValleys(smoothed);

  const reps = Math.min(valleys.length, peaks.length);

  formIssues.push('Curl form detected');
  recommendations.push('Keep elbows stable at your sides');

  return { reps, formIssues, recommendations };
}

function analyzeJumpRope(
  frames: PoseFrame[],
  formIssues: string[],
  recommendations: string[]
): { reps: number; formIssues: string[]; recommendations: string[] } {
  const footHeights: number[] = [];

  for (const frame of frames) {
    const leftAnkle = frame.landmarks[LANDMARK_INDICES.LEFT_ANKLE];
    const rightAnkle = frame.landmarks[LANDMARK_INDICES.RIGHT_ANKLE];

    if (leftAnkle.visibility > 0.5 && rightAnkle.visibility > 0.5) {
      const avgAnkleY = (leftAnkle.y + rightAnkle.y) / 2;
      footHeights.push(avgAnkleY);
    }
  }

  if (footHeights.length < 10) {
    formIssues.push('Insufficient visibility');
    return { reps: 0, formIssues, recommendations };
  }

  const range = Math.max(...footHeights) - Math.min(...footHeights);
  if (range < 0.05) {
    formIssues.push('Minimal jump height - check form');
    recommendations.push('Jump with a consistent rhythm');
  } else if (range < 0.1) {
    formIssues.push('Good jump form');
    recommendations.push('Maintain light, quick jumps');
  } else {
    formIssues.push('High jumps detected');
    recommendations.push('Good form - stay light on your feet');
  }

  return { reps: 0, formIssues, recommendations };
}

function analyzeLunges(
  frames: PoseFrame[],
  formIssues: string[],
  recommendations: string[]
): { reps: number; formIssues: string[]; recommendations: string[] } {
  const hipHeights: number[] = [];

  for (const frame of frames) {
    const leftHip = frame.landmarks[LANDMARK_INDICES.LEFT_HIP];
    const rightHip = frame.landmarks[LANDMARK_INDICES.RIGHT_HIP];

    if (leftHip.visibility > 0.5 && rightHip.visibility > 0.5) {
      const avgHipY = (leftHip.y + rightHip.y) / 2;
      hipHeights.push(avgHipY);
    }
  }

  if (hipHeights.length < 10) {
    formIssues.push('Insufficient visibility');
    return { reps: 0, formIssues, recommendations };
  }

  const smoothed = smoothSignal(hipHeights, 7);
  const { peaks, valleys } = findPeaksAndValleys(smoothed);

  const reps = Math.min(peaks.length, valleys.length);

  formIssues.push('Lunge form detected');
  recommendations.push('Keep torso upright and step forward with control');

  return { reps, formIssues, recommendations };
}

function analyzeGenericExercise(
  frames: PoseFrame[],
  formIssues: string[],
  recommendations: string[]
): { reps: number; formIssues: string[]; recommendations: string[] } {
  const centerMass: number[] = [];

  for (const frame of frames) {
    let totalY = 0;
    let count = 0;

    for (const landmark of frame.landmarks) {
      if (landmark.visibility > 0.5) {
        totalY += landmark.y;
        count++;
      }
    }

    if (count > 0) {
      centerMass.push(totalY / count);
    }
  }

  if (centerMass.length < 10) {
    formIssues.push('Insufficient pose detection');
    return { reps: 0, formIssues, recommendations };
  }

  const smoothed = smoothSignal(centerMass, 7);
  const { peaks, valleys } = findPeaksAndValleys(smoothed);

  const reps = Math.min(peaks.length, valleys.length);

  formIssues.push('Movement detected');
  recommendations.push('Maintain consistent form throughout');

  return { reps, formIssues, recommendations };
}

function calculateAverageElbowAngle(frames: PoseFrame[]): number {
  const angles: number[] = [];

  for (const frame of frames) {
    const leftShoulder = frame.landmarks[LANDMARK_INDICES.LEFT_SHOULDER];
    const leftElbow = frame.landmarks[LANDMARK_INDICES.LEFT_ELBOW];
    const leftWrist = frame.landmarks[LANDMARK_INDICES.LEFT_WRIST];

    if (leftShoulder.visibility > 0.5 && leftElbow.visibility > 0.5 && leftWrist.visibility > 0.5) {
      const angle = calculateAngle(leftShoulder, leftElbow, leftWrist);
      angles.push(angle);
    }
  }

  return angles.length > 0 ? angles.reduce((a, b) => a + b, 0) / angles.length : 0;
}

function calculateAngle(p1: PoseLandmark, p2: PoseLandmark, p3: PoseLandmark): number {
  const v1 = { x: p1.x - p2.x, y: p1.y - p2.y };
  const v2 = { x: p3.x - p2.x, y: p3.y - p2.y };

  const dot = v1.x * v2.x + v1.y * v2.y;
  const mag1 = Math.sqrt(v1.x * v1.x + v1.y * v1.y);
  const mag2 = Math.sqrt(v2.x * v2.x + v2.y * v2.y);

  const cosAngle = dot / (mag1 * mag2);
  return Math.acos(Math.max(-1, Math.min(1, cosAngle))) * (180 / Math.PI);
}

async function analyzeVideoWithPoseDetection(
  videoUrl: string,
  exerciseType: string,
  setProgress: (p: number) => void
): Promise<PoseAnalysisResult> {
  if (Platform.OS === 'web') {
    return analyzeVideoWeb(videoUrl, exerciseType, setProgress);
  } else {
    return analyzeVideoMobile(videoUrl, exerciseType, setProgress);
  }
}

async function analyzeVideoWeb(
  videoUrl: string,
  exerciseType: string,
  setProgress: (p: number) => void
): Promise<PoseAnalysisResult> {
  console.log('🎬 Analyzing video with LOCAL pose detection');

  const result = await analyzeVideoLocally(videoUrl, exerciseType, setProgress);

  return {
    repsEstimate: result.repsEstimate,
    formQuality: result.formQuality,
    formIssues: result.formIssues,
    recommendations: result.recommendations,
    confidence: result.confidence,
    exerciseType: result.exerciseType,
  };
}

async function analyzeVideoMobile(
  videoUrl: string,
  exerciseType: string,
  setProgress: (p: number) => void
): Promise<PoseAnalysisResult> {
  console.log('🎬 Analyzing video locally on device');

  return await analyzeVideoLocally(videoUrl, exerciseType, setProgress);
}

export function useVideoAnalysis() {
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [progress, setProgress] = useState(0);

  const analyzeVideo = async (
    videoUrl: string,
    exerciseType: string,
    trimStart: number = 0,
    trimEnd?: number
  ): Promise<PoseAnalysisResult> => {
    setIsAnalyzing(true);
    setProgress(0);

    try {
      const result = await analyzeVideoWithPoseDetection(videoUrl, exerciseType, setProgress);
      return result;
    } catch (error) {
      console.error('Video analysis error:', error);
      return {
        repsEstimate: 0,
        formQuality: 'needs improvement',
        formIssues: ['Unable to analyze video'],
        recommendations: ['Ensure video is accessible and properly formatted'],
        confidence: 'low',
        exerciseType,
      };
    } finally {
      setIsAnalyzing(false);
    }
  };

  return {
    analyzeVideo,
    isAnalyzing,
    progress,
  };
}
