import * as poseDetection from '@tensorflow-models/pose-detection';
import '@tensorflow/tfjs-backend-webgl';
import * as tf from '@tensorflow/tfjs';

interface Joint {
  x: number;
  y: number;
  score: number;
  name: string;
}

interface Skeleton {
  joints: {
    nose: Joint;
    leftEye: Joint;
    rightEye: Joint;
    leftEar: Joint;
    rightEar: Joint;
    leftShoulder: Joint;
    rightShoulder: Joint;
    leftElbow: Joint;
    rightElbow: Joint;
    leftWrist: Joint;
    rightWrist: Joint;
    leftHip: Joint;
    rightHip: Joint;
    leftKnee: Joint;
    rightKnee: Joint;
    leftAnkle: Joint;
    rightAnkle: Joint;
  };
  timestamp: number;
}

interface RepAnalysis {
  repCount: number;
  currentPhase: 'up' | 'down' | 'transition';
  formScore: number;
  formIssues: string[];
}

let detector: poseDetection.PoseDetector | null = null;

export async function initializeLocalPoseDetector(): Promise<boolean> {
  try {
    console.log('🤖 Initializing LOCAL TensorFlow.js Pose Detector...');

    await tf.ready();
    await tf.setBackend('webgl');

    console.log('TensorFlow backend:', tf.getBackend());

    detector = await poseDetection.createDetector(
      poseDetection.SupportedModels.MoveNet,
      {
        modelType: poseDetection.movenet.modelType.SINGLEPOSE_LIGHTNING,
        enableSmoothing: true,
        minPoseScore: 0.25
      }
    );

    console.log('✅ Local pose detector initialized successfully');
    return true;
  } catch (error) {
    console.error('❌ Failed to initialize local pose detector:', error);
    return false;
  }
}

export async function detectPoseInVideo(
  videoElement: HTMLVideoElement,
  onPoseDetected: (skeleton: Skeleton) => void,
  onProgress?: (progress: number) => void
): Promise<Skeleton[]> {
  if (!detector) {
    throw new Error('Detector not initialized');
  }

  const skeletons: Skeleton[] = [];
  const fps = 30;
  const frameDuration = 1000 / fps;
  const totalDuration = videoElement.duration * 1000;

  console.log(`📹 Processing video: ${videoElement.duration.toFixed(1)}s at ${fps}fps`);

  return new Promise((resolve) => {
    let currentTime = 0;
    let frameCount = 0;

    const processFrame = async () => {
      if (currentTime >= totalDuration || videoElement.ended) {
        console.log(`✅ Processed ${frameCount} frames`);
        resolve(skeletons);
        return;
      }

      videoElement.currentTime = currentTime / 1000;

      await new Promise<void>((resolveSeek) => {
        const onSeeked = async () => {
          videoElement.removeEventListener('seeked', onSeeked);

          try {
            const poses = await detector!.estimatePoses(videoElement);

            if (poses.length > 0) {
              const skeleton = convertToSkeleton(poses[0], currentTime);
              skeletons.push(skeleton);
              onPoseDetected(skeleton);
              frameCount++;
            }

            const progress = (currentTime / totalDuration) * 100;
            onProgress?.(progress);

            currentTime += frameDuration;
            setTimeout(processFrame, 0);
            resolveSeek();
          } catch (error) {
            console.warn('Frame processing error:', error);
            currentTime += frameDuration;
            setTimeout(processFrame, 0);
            resolveSeek();
          }
        };

        videoElement.addEventListener('seeked', onSeeked);
      });
    };

    processFrame();
  });
}

function convertToSkeleton(pose: poseDetection.Pose, timestamp: number): Skeleton {
  const keypoints = pose.keypoints;

  const getKeypoint = (name: string): Joint => {
    const kp = keypoints.find(k => k.name === name);
    return {
      x: kp?.x || 0,
      y: kp?.y || 0,
      score: kp?.score || 0,
      name: name
    };
  };

  return {
    joints: {
      nose: getKeypoint('nose'),
      leftEye: getKeypoint('left_eye'),
      rightEye: getKeypoint('right_eye'),
      leftEar: getKeypoint('left_ear'),
      rightEar: getKeypoint('right_ear'),
      leftShoulder: getKeypoint('left_shoulder'),
      rightShoulder: getKeypoint('right_shoulder'),
      leftElbow: getKeypoint('left_elbow'),
      rightElbow: getKeypoint('right_elbow'),
      leftWrist: getKeypoint('left_wrist'),
      rightWrist: getKeypoint('right_wrist'),
      leftHip: getKeypoint('left_hip'),
      rightHip: getKeypoint('right_hip'),
      leftKnee: getKeypoint('left_knee'),
      rightKnee: getKeypoint('right_knee'),
      leftAnkle: getKeypoint('left_ankle'),
      rightAnkle: getKeypoint('right_ankle'),
    },
    timestamp
  };
}

export function calculateJointAngle(
  point1: Joint,
  point2: Joint,
  point3: Joint
): number {
  const radians =
    Math.atan2(point3.y - point2.y, point3.x - point2.x) -
    Math.atan2(point1.y - point2.y, point1.x - point2.x);

  let angle = Math.abs((radians * 180.0) / Math.PI);

  if (angle > 180.0) {
    angle = 360.0 - angle;
  }

  return angle;
}

export function analyzeExerciseReps(
  skeletons: Skeleton[],
  exerciseType: string
): RepAnalysis {
  const exerciseLower = exerciseType.toLowerCase();

  if (exerciseLower.includes('push') || exerciseLower.includes('press')) {
    return analyzePushUps(skeletons);
  } else if (exerciseLower.includes('squat')) {
    return analyzeSquats(skeletons);
  } else if (exerciseLower.includes('pull') || exerciseLower.includes('chin')) {
    return analyzePullUps(skeletons);
  } else {
    return analyzeGenericExercise(skeletons);
  }
}

function analyzePushUps(skeletons: Skeleton[]): RepAnalysis {
  const elbowAngles = skeletons.map(s => {
    const leftElbow = calculateJointAngle(
      s.joints.leftShoulder,
      s.joints.leftElbow,
      s.joints.leftWrist
    );
    const rightElbow = calculateJointAngle(
      s.joints.rightShoulder,
      s.joints.rightElbow,
      s.joints.rightWrist
    );
    return Math.min(leftElbow, rightElbow);
  });

  let reps = 0;
  let inDownPosition = false;
  const formIssues: string[] = [];
  let minAngle = 180;

  for (let i = 0; i < elbowAngles.length; i++) {
    const angle = elbowAngles[i];
    minAngle = Math.min(minAngle, angle);

    if (!inDownPosition && angle < 110) {
      inDownPosition = true;
    } else if (inDownPosition && angle > 150) {
      reps++;
      inDownPosition = false;
    }
  }

  if (minAngle > 100) {
    formIssues.push('Not going deep enough - lower your chest more');
  }

  const formScore = Math.max(0, 100 - (minAngle - 80) * 2);

  console.log(`💪 Push-ups: ${reps} reps | Min elbow angle: ${minAngle.toFixed(0)}° | Form: ${formScore.toFixed(0)}%`);

  return {
    repCount: reps,
    currentPhase: inDownPosition ? 'down' : 'up',
    formScore,
    formIssues
  };
}

function analyzeSquats(skeletons: Skeleton[]): RepAnalysis {
  const kneeAngles = skeletons.map(s => {
    const leftKnee = calculateJointAngle(
      s.joints.leftHip,
      s.joints.leftKnee,
      s.joints.leftAnkle
    );
    const rightKnee = calculateJointAngle(
      s.joints.rightHip,
      s.joints.rightKnee,
      s.joints.rightAnkle
    );
    return Math.min(leftKnee, rightKnee);
  });

  let reps = 0;
  let inDownPosition = false;
  const formIssues: string[] = [];
  let minAngle = 180;

  for (let i = 0; i < kneeAngles.length; i++) {
    const angle = kneeAngles[i];
    minAngle = Math.min(minAngle, angle);

    if (!inDownPosition && angle < 100) {
      inDownPosition = true;
    } else if (inDownPosition && angle > 150) {
      reps++;
      inDownPosition = false;
    }
  }

  if (minAngle > 110) {
    formIssues.push('Not squatting deep enough - go lower');
  }

  const formScore = Math.max(0, 100 - (minAngle - 70) * 2);

  console.log(`🦵 Squats: ${reps} reps | Min knee angle: ${minAngle.toFixed(0)}° | Form: ${formScore.toFixed(0)}%`);

  return {
    repCount: reps,
    currentPhase: inDownPosition ? 'down' : 'up',
    formScore,
    formIssues
  };
}

function analyzePullUps(skeletons: Skeleton[]): RepAnalysis {
  const hipHeights = skeletons.map(s => {
    const avgHipY = (s.joints.leftHip.y + s.joints.rightHip.y) / 2;
    const avgShoulderY = (s.joints.leftShoulder.y + s.joints.rightShoulder.y) / 2;
    return avgShoulderY - avgHipY;
  });

  let reps = 0;
  let inUpPosition = false;
  const formIssues: string[] = [];

  const maxHeight = Math.max(...hipHeights);
  const minHeight = Math.min(...hipHeights);
  const range = maxHeight - minHeight;

  for (let i = 0; i < hipHeights.length; i++) {
    const relativeHeight = (hipHeights[i] - minHeight) / range;

    if (!inUpPosition && relativeHeight > 0.7) {
      inUpPosition = true;
    } else if (inUpPosition && relativeHeight < 0.3) {
      reps++;
      inUpPosition = false;
    }
  }

  const formScore = range > 50 ? 90 : 60;

  console.log(`🔝 Pull-ups: ${reps} reps | Range: ${range.toFixed(0)}px | Form: ${formScore.toFixed(0)}%`);

  return {
    repCount: reps,
    currentPhase: inUpPosition ? 'up' : 'down',
    formScore,
    formIssues
  };
}

function analyzeGenericExercise(skeletons: Skeleton[]): RepAnalysis {
  const movements = [];

  for (let i = 1; i < skeletons.length; i++) {
    const prev = skeletons[i - 1];
    const curr = skeletons[i];

    const movement = Math.sqrt(
      Math.pow(curr.joints.leftWrist.x - prev.joints.leftWrist.x, 2) +
      Math.pow(curr.joints.leftWrist.y - prev.joints.leftWrist.y, 2) +
      Math.pow(curr.joints.rightWrist.x - prev.joints.rightWrist.x, 2) +
      Math.pow(curr.joints.rightWrist.y - prev.joints.rightWrist.y, 2)
    );

    movements.push(movement);
  }

  const threshold = Math.max(...movements) * 0.3;
  let reps = 0;
  let inMotion = false;

  for (const movement of movements) {
    if (!inMotion && movement > threshold) {
      inMotion = true;
    } else if (inMotion && movement < threshold * 0.5) {
      reps++;
      inMotion = false;
    }
  }

  console.log(`🏃 Generic exercise: ${reps} reps detected`);

  return {
    repCount: Math.floor(reps / 2),
    currentPhase: 'transition',
    formScore: 75,
    formIssues: []
  };
}

export function drawSkeletonOnCanvas(
  canvas: HTMLCanvasElement,
  skeleton: Skeleton,
  videoWidth: number,
  videoHeight: number
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const scaleX = canvas.width / videoWidth;
  const scaleY = canvas.height / videoHeight;

  const connections = [
    ['leftShoulder', 'rightShoulder'],
    ['leftShoulder', 'leftElbow'],
    ['leftElbow', 'leftWrist'],
    ['rightShoulder', 'rightElbow'],
    ['rightElbow', 'rightWrist'],
    ['leftShoulder', 'leftHip'],
    ['rightShoulder', 'rightHip'],
    ['leftHip', 'rightHip'],
    ['leftHip', 'leftKnee'],
    ['leftKnee', 'leftAnkle'],
    ['rightHip', 'rightKnee'],
    ['rightKnee', 'rightAnkle'],
  ];

  ctx.strokeStyle = '#00ff00';
  ctx.lineWidth = 3;

  for (const [start, end] of connections) {
    const startJoint = skeleton.joints[start as keyof typeof skeleton.joints];
    const endJoint = skeleton.joints[end as keyof typeof skeleton.joints];

    if (startJoint.score > 0.3 && endJoint.score > 0.3) {
      ctx.beginPath();
      ctx.moveTo(startJoint.x * scaleX, startJoint.y * scaleY);
      ctx.lineTo(endJoint.x * scaleX, endJoint.y * scaleY);
      ctx.stroke();
    }
  }

  ctx.fillStyle = '#ff0000';
  Object.values(skeleton.joints).forEach(joint => {
    if (joint.score > 0.3) {
      ctx.beginPath();
      ctx.arc(joint.x * scaleX, joint.y * scaleY, 5, 0, 2 * Math.PI);
      ctx.fill();
    }
  });
}

export type { Skeleton, Joint, RepAnalysis };
