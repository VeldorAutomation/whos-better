import { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  Image,
  ActivityIndicator,
  TextInput,
  ScrollView,
  Platform,
  PanResponder,
  Animated,
  Alert,
} from 'react-native';
import { Camera, X, Dumbbell, Activity, StretchHorizontal, RefreshCw, CreditCard as Edit3, Image as ImageIcon, Play, Pause, SkipBack, Crown } from 'lucide-react-native';
import * as ImagePicker from 'expo-image-picker';
import { readAsStringAsync, getInfoAsync } from 'expo-file-system/legacy';
import * as VideoThumbnails from 'expo-video-thumbnails';
import { Video, AVPlaybackStatus, ResizeMode } from 'expo-av';
import { supabase } from '@/lib/supabase';
import { WorkoutType } from '@/types/database';
import { useVideoAnalysis } from '@/hooks/useVideoAnalysis';
import { compressVideo, getVideoFileSize, formatFileSize } from '@/lib/videoCompressor';
import { useSubscription } from '@/hooks/useSubscription';
import { useRouter } from 'expo-router';
import { usePreferences } from '@/contexts/PreferencesContext';
import { getDistanceUnit, convertDistance } from '@/lib/units';

type MediaType = 'photo' | 'video' | 'strava_screenshot';
type AnalysisType = 'workout' | 'strava';

type WorkoutAnalysisResult = {
  exerciseType: string;
  repsEstimate: number;
  sets: number;
  formQuality: string;
  formIssues: string[];
  recommendations: string[];
  difficultyLevel: string;
  confidence: string;
  message?: string;
};

type StravaAnalysisResult = {
  activityType: string;
  distance: number;
  durationMinutes: number;
  pace: string;
  elevation: number;
  calories: number;
  heartRateAvg: number;
  confidence: string;
};

type TrainingLoggingModalProps = {
  visible: boolean;
  onClose: () => void;
  onSave: (data: {
    workoutType: WorkoutType;
    mediaUrl: string;
    mediaType: MediaType;
    analysisResult: WorkoutAnalysisResult | StravaAnalysisResult;
    editedData: any;
  }) => Promise<void>;
  workoutTypes: WorkoutType[];
  user: any;
};

type Step =
  | 'choice'
  | 'media'
  | 'trim-video'
  | 'workout-type'
  | 'analyzing'
  | 'review'
  | 'manual-entry';

export default function TrainingLoggingModal({
  visible,
  onClose,
  onSave,
  workoutTypes,
  user,
}: TrainingLoggingModalProps) {
  const { analyzeVideo, isAnalyzing: isVideoAnalyzing, progress: videoAnalysisProgress } = useVideoAnalysis();
  const { isPremium, loading: subscriptionLoading } = useSubscription();
  const { preferences } = usePreferences();
  const router = useRouter();

  const [step, setStep] = useState<Step>('choice');
  const [analysisType, setAnalysisType] = useState<AnalysisType>('workout');
  const [mediaUri, setMediaUri] = useState<string>('');
  const [uploadedMediaUrl, setUploadedMediaUrl] = useState<string>('');
  const [selectedWorkoutType, setSelectedWorkoutType] = useState<WorkoutType | null>(null);
  const [loadingMessage, setLoadingMessage] = useState('Analyzing your workout...');
  const [analysisResult, setAnalysisResult] = useState<any>(null);
  const [analysisError, setAnalysisError] = useState(false);
  const [saving, setSaving] = useState(false);
  const [isVideoMedia, setIsVideoMedia] = useState(false);
  const [videoDuration, setVideoDuration] = useState(0);
  const [trimStart, setTrimStart] = useState(0);
  const [trimEnd, setTrimEnd] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const videoRef = useRef<Video>(null);
  const timelineWidth = useRef(0);
  const startHandlePosition = useRef(new Animated.Value(0)).current;
  const endHandlePosition = useRef(new Animated.Value(1)).current;

  const [editedReps, setEditedReps] = useState('');
  const [editedSets, setEditedSets] = useState('');
  const [editedDuration, setEditedDuration] = useState('');
  const [editedDistance, setEditedDistance] = useState('');
  const [editedCalories, setEditedCalories] = useState('');
  const [editedNotes, setEditedNotes] = useState('');

  const resetState = () => {
    setStep('choice');
    setAnalysisType('workout');
    setMediaUri('');
    setUploadedMediaUrl('');
    setSelectedWorkoutType(null);
    setLoadingMessage('Analyzing your workout...');
    setAnalysisResult(null);
    setAnalysisError(false);
    setSaving(false);
    setIsVideoMedia(false);
    setEditedReps('');
    setEditedSets('');
    setEditedDuration('');
    setEditedDistance('');
    setEditedCalories('');
    setEditedNotes('');
    setVideoDuration(0);
    setTrimStart(0);
    setTrimEnd(0);
    setIsPlaying(false);
    setCurrentTime(0);
    if (videoRef.current) {
      videoRef.current.pauseAsync();
    }
  };

  const handleClose = () => {
    resetState();
    onClose();
  };

  const pickMedia = async () => {
    const permissionResult =
      await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (permissionResult.granted === false) {
      alert('Permission to access media library is required!');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.All,
      allowsEditing: false,
      quality: 0.5,
      videoQuality: ImagePicker.UIImagePickerControllerQualityType.Medium,
      videoMaxDuration: 30,
    });

    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      const isVideo = asset.type === 'video';

      if (Platform.OS !== 'web') {
        const fileInfo = await getInfoAsync(asset.uri);
        const fileSizeInMB = fileInfo.exists && 'size' in fileInfo ? fileInfo.size / (1024 * 1024) : 0;

        const maxSizeInMB = isVideo ? 100 : 10;
        if (fileSizeInMB > maxSizeInMB) {
          alert(`File too large! ${isVideo ? 'Videos' : 'Images'} must be under ${maxSizeInMB}MB. Your file is ${fileSizeInMB.toFixed(1)}MB. Please select a shorter video or reduce quality.`);
          return;
        }
      }

      setMediaUri(asset.uri);
      setIsVideoMedia(isVideo);

      if (isVideo && asset.duration) {
        const durationInSeconds = asset.duration / 1000;
        setVideoDuration(durationInSeconds);
        setTrimStart(0);
        setTrimEnd(durationInSeconds);
      }
    }
  };

  const takePhoto = async () => {
    const permissionResult = await ImagePicker.requestCameraPermissionsAsync();

    if (permissionResult.granted === false) {
      alert('Permission to access camera is required!');
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.All,
      allowsEditing: false,
      quality: 0.5,
      videoQuality: ImagePicker.UIImagePickerControllerQualityType.Medium,
      videoMaxDuration: 30,
    });

    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      const isVideo = asset.type === 'video';

      if (Platform.OS !== 'web') {
        const fileInfo = await getInfoAsync(asset.uri);
        const fileSizeInMB = fileInfo.exists && 'size' in fileInfo ? fileInfo.size / (1024 * 1024) : 0;

        const maxSizeInMB = isVideo ? 100 : 10;
        if (fileSizeInMB > maxSizeInMB) {
          alert(`File too large! ${isVideo ? 'Videos' : 'Images'} must be under ${maxSizeInMB}MB. Your file is ${fileSizeInMB.toFixed(1)}MB. Please record a shorter video.`);
          return;
        }
      }

      setMediaUri(asset.uri);
      setIsVideoMedia(isVideo);

      if (isVideo && asset.duration) {
        const durationInSeconds = asset.duration / 1000;
        setVideoDuration(durationInSeconds);
        setTrimStart(0);
        setTrimEnd(durationInSeconds);
      }
    }
  };

  const handleRetake = () => {
    setMediaUri('');
  };

  const uploadMediaToStorage = async (uri: string): Promise<string> => {
    try {
      console.log('📤 Starting media upload...');

      const fileExt = uri.split('.').pop()?.toLowerCase() || 'jpg';
      const isVideo = fileExt === 'mp4' || fileExt === 'mov' || fileExt === 'webm';

      let processedUri = uri;

      if (isVideo) {
        const originalSize = await getVideoFileSize(uri);
        console.log(`📹 Original video size: ${formatFileSize(originalSize)}`);

        if (Platform.OS === 'web' && originalSize > 50 * 1024 * 1024) {
          console.log('🔄 Compressing video...');
          setLoadingMessage('Compressing video for upload...');
          processedUri = await compressVideo(uri, {
            maxWidth: 1280,
            maxHeight: 720,
            quality: 0.7,
            bitrate: 2500000,
          });

          const compressedSize = await getVideoFileSize(processedUri);
          console.log(`✅ Compressed video size: ${formatFileSize(compressedSize)}`);
        } else if (Platform.OS !== 'web' && originalSize > 200 * 1024 * 1024) {
          throw new Error(
            'Video is too large (>200MB). Please record a shorter video or use the web version for automatic compression.'
          );
        }
      }

      const uploadFileExt = isVideo && Platform.OS === 'web' ? 'webm' : fileExt;
      const fileName = `${user?.id}/${Date.now()}.${uploadFileExt}`;
      const contentType = isVideo
        ? (Platform.OS === 'web' ? 'video/webm' : 'video/mp4')
        : `image/${fileExt === 'jpg' ? 'jpeg' : fileExt}`;

      let fileData;

      if (Platform.OS === 'web') {
        const response = await fetch(processedUri);
        fileData = await response.blob();
      } else {
        const base64 = await readAsStringAsync(processedUri, { encoding: 'base64' });
        const binaryString = atob(base64);
        const bytes = new Uint8Array(binaryString.length);
        for (let i = 0; i < binaryString.length; i++) {
          bytes[i] = binaryString.charCodeAt(i);
        }
        fileData = bytes.buffer;
      }

      setLoadingMessage('Uploading to storage...');

      const { data, error } = await supabase.storage
        .from('training-videos')
        .upload(fileName, fileData, {
          contentType,
          cacheControl: '3600',
        });

      if (error) {
        console.error('❌ Storage upload error:', error);
        throw error;
      }

      const {
        data: { publicUrl },
      } = supabase.storage.from('training-videos').getPublicUrl(fileName);

      console.log('✅ Media uploaded successfully');
      return publicUrl;
    } catch (error) {
      console.error('❌ Error uploading media:', error);
      throw error;
    }
  };


  const analyzeWorkout = async (
    imageUrl: string,
    type: AnalysisType,
    workoutType?: WorkoutType,
    isVideo: boolean = false
  ): Promise<WorkoutAnalysisResult | StravaAnalysisResult> => {
    const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
    const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

    if (!supabaseUrl || !supabaseAnonKey) {
      throw new Error('Supabase configuration missing');
    }

    const payload = {
      imageUrl,
      analysisType: type,
      workoutType: workoutType?.name,
      mediaType: isVideo ? 'video' : 'image',
    };

    console.log('📤 Request payload:', payload);

    const response = await fetch(`${supabaseUrl}/functions/v1/analyze-workout`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${supabaseAnonKey}`,
      },
      body: JSON.stringify(payload),
    });

    console.log('📥 Response status:', response.status, response.statusText);

    if (!response.ok) {
      const errorText = await response.text();
      console.error('❌ Analysis failed:', response.status, errorText);
      throw new Error(`Analysis failed: ${response.status}`);
    }

    const result = await response.json();
    console.log('📥 Full response:', result);
    return result;
  };

  const handleAnalyzeWorkout = async () => {
    if (!isPremium) {
      Alert.alert(
        'Premium Feature',
        'Automated workout analysis is a premium feature. Upgrade to Premium to get AI-powered rep counting!',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Upgrade',
            onPress: () => {
              handleClose();
              router.push('/settings/subscription');
            },
          },
        ]
      );
      return;
    }

    if (analysisType === 'strava' || selectedWorkoutType) {
      await startAnalysis();
    } else {
      setStep('workout-type');
    }
  };

  const handleWorkoutTypeSelect = async (workoutType: WorkoutType) => {
    console.log('🏋️ Workout type selected:', workoutType.name);
    setSelectedWorkoutType(workoutType);

    // If we already have analysis results (changing workout type from review),
    // just go back to review instead of re-analyzing
    if (analysisResult) {
      console.log('📊 Returning to review with selected type');
      setStep('review');
    } else {
      console.log('🔄 Starting analysis with selected type');
      await startAnalysis(workoutType);
    }
  };

  const startAnalysis = async (workoutType?: WorkoutType) => {
    setStep('analyzing');
    setAnalysisError(false);

    const timer1 = setTimeout(() => setLoadingMessage('Preparing analysis...'), 500);
    const timer2 = setTimeout(
      () =>
        setLoadingMessage(
          analysisType === 'strava'
            ? 'Extracting activity data...'
            : isVideoMedia
            ? 'Analyzing video...'
            : 'Analyzing workout...'
        ),
      2500
    );
    const timer3 = setTimeout(() => setLoadingMessage('Calculating metrics...'), 5000);

    let uploadedUrl = '';

    try {
      setLoadingMessage('Uploading media...');
      uploadedUrl = await uploadMediaToStorage(mediaUri);
      setUploadedMediaUrl(uploadedUrl);

      if (isVideoMedia && analysisType === 'workout') {
        console.log('🎬 Starting video analysis...');
        setLoadingMessage('Analyzing video...');

        const result = await analyzeVideo(
          uploadedUrl,
          workoutType?.name || selectedWorkoutType?.name || 'unknown',
          trimStart,
          trimEnd
        );

        console.log('📥 Video analysis complete:', result);

        clearTimeout(timer1);
        clearTimeout(timer2);
        clearTimeout(timer3);

        setAnalysisResult(result);
        setEditedReps(result.repsEstimate?.toString() || '');
        setEditedSets('1');
        setEditedNotes(result.recommendations?.join(', ') || '');
        setStep('review');
      } else {
        console.log('📤 Sending to edge function:', {
          uploadedUrl,
          analysisType,
          workoutType: workoutType?.name || selectedWorkoutType?.name,
        });

        const result = await analyzeWorkout(
          uploadedUrl,
          analysisType,
          workoutType || selectedWorkoutType || undefined,
          false
        );

        console.log('📥 Analysis result received:', result);

        clearTimeout(timer1);
        clearTimeout(timer2);
        clearTimeout(timer3);

        setAnalysisResult(result);

        if (analysisType === 'strava') {
          const stravaResult = result as StravaAnalysisResult;
          const distanceInKm = stravaResult.distance || 0;
          const displayDistance = preferences.units === 'imperial'
            ? convertDistance(distanceInKm, 'metric', 'imperial')
            : distanceInKm;
          setEditedDistance(displayDistance.toFixed(2));
          setEditedDuration(stravaResult.durationMinutes?.toString() || '');
          setEditedCalories(stravaResult.calories?.toString() || '');

          if (!selectedWorkoutType && stravaResult.activityType) {
            const activityTypeLower = stravaResult.activityType.toLowerCase();
            const matchedType = workoutTypes.find(
              wt => wt.name.toLowerCase() === activityTypeLower ||
                    (activityTypeLower.includes('run') && wt.name.toLowerCase() === 'running') ||
                    (activityTypeLower.includes('bike') && wt.name.toLowerCase() === 'cycling') ||
                    (activityTypeLower.includes('cycl') && wt.name.toLowerCase() === 'cycling')
            );
            if (matchedType) {
              setSelectedWorkoutType(matchedType);
            }
          }
        } else {
          const workoutResult = result as WorkoutAnalysisResult;
          setEditedReps(workoutResult.repsEstimate?.toString() || '');
          setEditedSets(workoutResult.sets?.toString() || '');
          setEditedNotes(workoutResult.recommendations?.join(', ') || '');
        }

        setStep('review');
      }
    } catch (error) {
      console.error('❌ Error analyzing workout:', error);

      clearTimeout(timer1);
      clearTimeout(timer2);
      clearTimeout(timer3);
      setAnalysisError(true);

      if (uploadedUrl) {
        setUploadedMediaUrl(uploadedUrl);
      }

      const mockResult =
        analysisType === 'strava'
          ? {
              activityType: 'running',
              distance: 5.0,
              durationMinutes: 30,
              pace: '6:00/km',
              elevation: 50,
              calories: 300,
              heartRateAvg: 140,
              confidence: 'low',
            }
          : {
              exerciseType: workoutType?.name || selectedWorkoutType?.name || 'pushups',
              repsEstimate: 20,
              sets: 3,
              formQuality: 'good',
              formIssues: [],
              recommendations: ['Keep up the great work'],
              difficultyLevel: 'intermediate',
              confidence: 'low',
            };

      setAnalysisResult(mockResult);
      setStep('review');
    }
  };

  const handleSave = async () => {
    if (!selectedWorkoutType) {
      alert('Please select a workout type before saving.');
      return;
    }

    setSaving(true);
    try {
      const distanceInKm = editedDistance
        ? (preferences.units === 'imperial'
          ? convertDistance(parseFloat(editedDistance), 'imperial', 'metric')
          : parseFloat(editedDistance))
        : 0;

      const editedData =
        analysisType === 'strava'
          ? {
              distance: distanceInKm,
              duration: parseInt(editedDuration) || 0,
              calories: parseInt(editedCalories) || 0,
              pace: analysisResult?.pace,
            }
          : {
              reps: parseInt(editedReps) || 0,
              sets: parseInt(editedSets) || 0,
              duration: parseInt(editedDuration) || 0,
              distance: distanceInKm,
              calories: parseInt(editedCalories) || 0,
              notes: editedNotes,
            };

      await onSave({
        workoutType: selectedWorkoutType,
        mediaUrl: uploadedMediaUrl,
        mediaType: analysisType === 'strava' ? 'strava_screenshot' : 'photo',
        analysisResult,
        editedData,
      });

      handleClose();
    } catch (error) {
      console.error('Error saving workout:', error);
      alert('Failed to save workout. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const renderChoiceStep = () => (
    <View style={styles.stepContainer}>
      <Text style={styles.stepTitle}>How do you want to log?</Text>

      <View style={styles.choiceContainer}>
        <TouchableOpacity
          style={styles.choiceButton}
          onPress={() => {
            setAnalysisType('workout');
            setStep('media');
          }}
        >
          <Camera size={48} color="#fff" strokeWidth={2} />
          <Text style={styles.choiceButtonText}>Workout Photo/Video</Text>
          <Text style={styles.choiceButtonSubtext}>
            Upload and log your workout
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.choiceButton}
          onPress={() => {
            setAnalysisType('strava');
            setStep('media');
          }}
        >
          <ImageIcon size={48} color="#fff" strokeWidth={2} />
          <Text style={styles.choiceButtonText}>Strava Screenshot</Text>
          <Text style={styles.choiceButtonSubtext}>
            Import activity from Strava
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.choiceButton}
          onPress={() => setStep('manual-entry')}
        >
          <Edit3 size={48} color="#fff" strokeWidth={2} />
          <Text style={styles.choiceButtonText}>Manual Entry</Text>
          <Text style={styles.choiceButtonSubtext}>Enter workout manually</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  const renderMediaStep = () => (
    <View style={styles.stepContainer}>
      <Text style={styles.stepTitle}>
        {analysisType === 'strava' ? 'Upload Strava Screenshot' : 'Capture Workout'}
      </Text>

      {!mediaUri ? (
        <View style={styles.photoActions}>
          <TouchableOpacity style={styles.photoButton} onPress={takePhoto}>
            <Camera size={48} color="#fff" strokeWidth={2} />
            <Text style={styles.photoButtonText}>Take Photo</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.photoButton} onPress={pickMedia}>
            <ImageIcon size={48} color="#fff" strokeWidth={2} />
            <Text style={styles.photoButtonText}>Upload from Library</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.previewContainer}>
          <Image source={{ uri: mediaUri }} style={styles.previewImage} />
          <View style={styles.previewActions}>
            <TouchableOpacity style={styles.retakeButton} onPress={handleRetake}>
              <RefreshCw size={20} color="#fff" strokeWidth={2} />
              <Text style={styles.retakeButtonText}>Retake</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.analyzeButton}
              onPress={() => {
                if (isVideoMedia) {
                  setStep('trim-video');
                } else {
                  handleAnalyzeWorkout();
                }
              }}
            >
              {!isPremium && !isVideoMedia && <Crown size={16} color="#000" strokeWidth={2} style={{ marginRight: 8 }} />}
              <Text style={styles.analyzeButtonText}>
                {isVideoMedia ? 'Next: Trim Video' : `Analyze Workout${!isPremium ? ' (Premium)' : ''}`}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </View>
  );

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handleVideoLoad = async (status: AVPlaybackStatus) => {
    if (status.isLoaded && status.durationMillis) {
      const durationSec = status.durationMillis / 1000;
      if (videoDuration === 0) {
        setVideoDuration(durationSec);
        setTrimEnd(durationSec);
      }
    }
  };

  const handlePlaybackUpdate = (status: AVPlaybackStatus) => {
    if (status.isLoaded) {
      const currentSec = (status.positionMillis || 0) / 1000;
      setCurrentTime(currentSec);

      if (currentSec >= trimEnd && isPlaying) {
        videoRef.current?.pauseAsync();
        videoRef.current?.setPositionAsync(trimStart * 1000);
        setIsPlaying(false);
      }
    }
  };

  const togglePlayPause = async () => {
    if (!videoRef.current) return;

    if (isPlaying) {
      await videoRef.current.pauseAsync();
      setIsPlaying(false);
    } else {
      if (currentTime >= trimEnd || currentTime < trimStart) {
        await videoRef.current.setPositionAsync(trimStart * 1000);
      }
      await videoRef.current.playAsync();
      setIsPlaying(true);
    }
  };

  const resetToStart = async () => {
    if (!videoRef.current) return;
    await videoRef.current.pauseAsync();
    await videoRef.current.setPositionAsync(trimStart * 1000);
    setIsPlaying(false);
  };

  const createHandlePanResponder = (isStart: boolean) => {
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderMove: (_, gestureState) => {
        if (timelineWidth.current === 0) return;

        const newPosition = Math.max(0, Math.min(gestureState.moveX - 20, timelineWidth.current));
        const newTime = (newPosition / timelineWidth.current) * videoDuration;

        if (isStart) {
          if (newTime < trimEnd - 1) {
            setTrimStart(newTime);
          }
        } else {
          if (newTime > trimStart + 1) {
            setTrimEnd(newTime);
          }
        }
      },
    });
  };

  const startHandlePanResponder = createHandlePanResponder(true);
  const endHandlePanResponder = createHandlePanResponder(false);

  const renderTrimVideoStep = () => (
    <View style={styles.stepContainer}>
      <Text style={styles.stepTitle}>Trim Video</Text>
      <Text style={styles.trimSubtitle}>
        Drag the handles to select the portion to upload
      </Text>

      <View style={styles.videoContainer}>
        <Video
          ref={videoRef}
          source={{ uri: mediaUri }}
          style={styles.video}
          resizeMode={ResizeMode.CONTAIN}
          shouldPlay={false}
          isLooping={false}
          onLoad={handleVideoLoad}
          onPlaybackStatusUpdate={handlePlaybackUpdate}
        />
      </View>

      <View style={styles.videoControls}>
        <TouchableOpacity style={styles.controlButton} onPress={resetToStart}>
          <SkipBack size={24} color="#fff" strokeWidth={2} />
        </TouchableOpacity>
        <TouchableOpacity style={styles.playButton} onPress={togglePlayPause}>
          {isPlaying ? (
            <Pause size={32} color="#000" strokeWidth={2} fill="#000" />
          ) : (
            <Play size={32} color="#000" strokeWidth={2} fill="#000" />
          )}
        </TouchableOpacity>
        <View style={styles.timeDisplay}>
          <Text style={styles.timeText}>{formatTime(currentTime)}</Text>
          <Text style={styles.timeText}>/</Text>
          <Text style={styles.timeText}>{formatTime(videoDuration)}</Text>
        </View>
      </View>

      <View style={styles.trimmerContainer}>
        <View style={styles.trimmerHeader}>
          <Text style={styles.trimmerLabel}>
            <Text style={styles.trimmerLabelHighlight}>{formatTime(trimEnd - trimStart)}</Text>
            {' '}selected
          </Text>
          <Text style={styles.trimmerTime}>
            {formatTime(trimStart)} - {formatTime(trimEnd)}
          </Text>
        </View>

        <View
          style={styles.timelineContainer}
          onLayout={(e) => {
            timelineWidth.current = e.nativeEvent.layout.width - 40;
          }}
        >
          <View style={styles.timeline}>
            <View
              style={[
                styles.selectedRegion,
                {
                  left: `${(trimStart / videoDuration) * 100}%`,
                  width: `${((trimEnd - trimStart) / videoDuration) * 100}%`,
                },
              ]}
            />

            <View
              {...startHandlePanResponder.panHandlers}
              style={[
                styles.trimHandle,
                styles.trimHandleStart,
                { left: `${(trimStart / videoDuration) * 100}%` },
              ]}
            >
              <View style={styles.trimHandleBar} />
              <View style={styles.trimHandleBar} />
            </View>

            <View
              {...endHandlePanResponder.panHandlers}
              style={[
                styles.trimHandle,
                styles.trimHandleEnd,
                { left: `${(trimEnd / videoDuration) * 100}%` },
              ]}
            >
              <View style={styles.trimHandleBar} />
              <View style={styles.trimHandleBar} />
            </View>

            <View
              style={[
                styles.playheadIndicator,
                { left: `${(currentTime / videoDuration) * 100}%` },
              ]}
            />
          </View>
        </View>
      </View>

      <View style={styles.trimActions}>
        <TouchableOpacity
          style={styles.trimBackButton}
          onPress={() => {
            videoRef.current?.pauseAsync();
            setIsPlaying(false);
            setStep('media');
          }}
        >
          <Text style={styles.trimBackButtonText}>Back</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.trimContinueButton}
          onPress={() => {
            videoRef.current?.pauseAsync();
            setIsPlaying(false);
            handleAnalyzeWorkout();
          }}
        >
          <Text style={styles.trimContinueButtonText}>Continue</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  const renderWorkoutTypeStep = () => {
    console.log('📋 Total workout types available:', workoutTypes.length);
    const strengthTypes = workoutTypes.filter((wt) => wt.category === 'strength');
    const cardioTypes = workoutTypes.filter((wt) => wt.category === 'cardio');
    const mobilityTypes = workoutTypes.filter((wt) => wt.category === 'mobility');
    console.log(`💪 Strength: ${strengthTypes.length}, ❤️ Cardio: ${cardioTypes.length}, 🧘 Mobility: ${mobilityTypes.length}`);

    return (
      <ScrollView
        style={styles.stepContainer}
        contentContainerStyle={styles.workoutTypeScrollContent}
      >
        <Text style={styles.stepTitle}>Select Workout Type</Text>

        {workoutTypes.length === 0 && (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>
              No workout types available. Please check your database.
            </Text>
          </View>
        )}

        {strengthTypes.length > 0 && (
          <View style={styles.categorySection}>
            <View style={styles.categoryHeader}>
              <Dumbbell size={20} color="#fff" strokeWidth={2} />
              <Text style={styles.categoryTitle}>Strength</Text>
            </View>
            <View style={styles.workoutTypeGrid}>
              {strengthTypes.map((type) => (
                <TouchableOpacity
                  key={type.id}
                  style={styles.workoutTypeCard}
                  onPress={() => handleWorkoutTypeSelect(type)}
                  activeOpacity={0.7}
                >
                  <Text style={styles.workoutTypeText}>{type.name}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        {cardioTypes.length > 0 && (
          <View style={styles.categorySection}>
            <View style={styles.categoryHeader}>
              <Activity size={20} color="#fff" strokeWidth={2} />
              <Text style={styles.categoryTitle}>Cardio</Text>
            </View>
            <View style={styles.workoutTypeGrid}>
              {cardioTypes.map((type) => (
                <TouchableOpacity
                  key={type.id}
                  style={styles.workoutTypeCard}
                  onPress={() => handleWorkoutTypeSelect(type)}
                  activeOpacity={0.7}
                >
                  <Text style={styles.workoutTypeText}>{type.name}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        {mobilityTypes.length > 0 && (
          <View style={styles.categorySection}>
            <View style={styles.categoryHeader}>
              <StretchHorizontal size={20} color="#fff" strokeWidth={2} />
              <Text style={styles.categoryTitle}>Mobility</Text>
            </View>
            <View style={styles.workoutTypeGrid}>
              {mobilityTypes.map((type) => (
                <TouchableOpacity
                  key={type.id}
                  style={styles.workoutTypeCard}
                  onPress={() => handleWorkoutTypeSelect(type)}
                  activeOpacity={0.7}
                >
                  <Text style={styles.workoutTypeText}>{type.name}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}
      </ScrollView>
    );
  };

  const renderAnalyzingStep = () => (
    <View style={styles.stepContainer}>
      <ActivityIndicator size="large" color="#fff" style={styles.loader} />
      <Text style={styles.loadingText}>{loadingMessage}</Text>
      {isVideoAnalyzing && videoAnalysisProgress > 0 && (
        <View style={styles.progressContainer}>
          <View style={styles.progressBar}>
            <View style={[styles.progressFill, { width: `${videoAnalysisProgress}%` }]} />
          </View>
          <Text style={styles.progressText}>{Math.round(videoAnalysisProgress)}%</Text>
        </View>
      )}
    </View>
  );

  const renderReviewStep = () => {
    if (analysisType === 'strava') {
      return renderStravaReview();
    }
    return renderWorkoutReview();
  };

  const renderWorkoutReview = () => {
    const isJumpRope = selectedWorkoutType?.name.toLowerCase().includes('jump') &&
                       selectedWorkoutType?.name.toLowerCase().includes('rope');

    return (
      <ScrollView style={styles.stepContainer}>
        <Text style={styles.stepTitle}>Review Workout</Text>

        {analysisError && (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>
              Analysis failed - using estimated data. Edit the values below.
            </Text>
          </View>
        )}

        <View style={styles.formCard}>
          <Text style={styles.formLabel}>Exercise</Text>
          <Text style={styles.formValue}>
            {selectedWorkoutType?.name || 'Unknown'}
          </Text>
        </View>

        {isJumpRope ? (
          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>Duration (minutes)</Text>
            <TextInput
              style={styles.input}
              value={editedDuration}
              onChangeText={setEditedDuration}
              keyboardType="numeric"
              placeholder="5"
              placeholderTextColor="#666"
            />
          </View>
        ) : (
          <View style={styles.inputRow}>
            <View style={styles.inputHalf}>
              <Text style={styles.inputLabel}>Reps</Text>
              <TextInput
                style={styles.input}
                value={editedReps}
                onChangeText={setEditedReps}
                keyboardType="numeric"
                placeholder="20"
                placeholderTextColor="#666"
              />
            </View>
            <View style={styles.inputHalf}>
              <Text style={styles.inputLabel}>Sets</Text>
              <TextInput
                style={styles.input}
                value={editedSets}
                onChangeText={setEditedSets}
                keyboardType="numeric"
                placeholder="3"
                placeholderTextColor="#666"
              />
            </View>
          </View>
        )}

        <View style={styles.inputContainer}>
          <Text style={styles.inputLabel}>Notes</Text>
          <TextInput
            style={[styles.input, styles.notesInput]}
            value={editedNotes}
            onChangeText={setEditedNotes}
            placeholder="Add any notes about your workout..."
            placeholderTextColor="#666"
            multiline
          />
        </View>

        <View style={styles.reviewActions}>
          <TouchableOpacity
            style={styles.saveButton}
            onPress={handleSave}
            disabled={saving}
          >
            {saving ? (
              <ActivityIndicator color="#000" />
            ) : (
              <Text style={styles.saveButtonText}>Save Workout</Text>
            )}
          </TouchableOpacity>
          <TouchableOpacity style={styles.cancelButton} onPress={handleClose}>
            <Text style={styles.cancelButtonText}>Cancel</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    );
  };

  const renderStravaReview = () => (
    <ScrollView style={styles.stepContainer}>
      <Text style={styles.stepTitle}>Review Strava Activity</Text>

      {analysisError && (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>
            Could not extract data. Please enter manually.
          </Text>
        </View>
      )}

      <View style={styles.formCard}>
        <Text style={styles.formLabel}>Activity Type</Text>
        <Text style={styles.formValue}>
          {analysisResult?.activityType || 'Running'}
        </Text>
      </View>

      <View style={styles.inputContainer}>
        <Text style={styles.inputLabel}>Workout Type</Text>
        {selectedWorkoutType ? (
          <View style={styles.selectedWorkoutBox}>
            <Text style={styles.selectedWorkoutText}>{selectedWorkoutType.name}</Text>
            <TouchableOpacity onPress={() => setStep('workout-type')}>
              <Text style={styles.changeWorkoutText}>Change</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <TouchableOpacity
            style={styles.selectWorkoutButton}
            onPress={() => setStep('workout-type')}
          >
            <Text style={styles.selectWorkoutButtonText}>Select Workout Type</Text>
          </TouchableOpacity>
        )}
      </View>

      <View style={styles.inputRow}>
        <View style={styles.inputHalf}>
          <Text style={styles.inputLabel}>Distance ({getDistanceUnit(preferences.units)})</Text>
          <TextInput
            style={styles.input}
            value={editedDistance}
            onChangeText={setEditedDistance}
            keyboardType="decimal-pad"
            placeholder="5.0"
            placeholderTextColor="#666"
          />
        </View>
        <View style={styles.inputHalf}>
          <Text style={styles.inputLabel}>Duration (min)</Text>
          <TextInput
            style={styles.input}
            value={editedDuration}
            onChangeText={setEditedDuration}
            keyboardType="numeric"
            placeholder="30"
            placeholderTextColor="#666"
          />
        </View>
      </View>

      <View style={styles.inputContainer}>
        <Text style={styles.inputLabel}>Calories</Text>
        <TextInput
          style={styles.input}
          value={editedCalories}
          onChangeText={setEditedCalories}
          keyboardType="numeric"
          placeholder="300"
          placeholderTextColor="#666"
        />
      </View>

      {analysisResult?.pace && (
        <View style={styles.formCard}>
          <Text style={styles.formLabel}>Pace</Text>
          <Text style={styles.formValue}>{analysisResult.pace}</Text>
        </View>
      )}

      <View style={styles.reviewActions}>
        <TouchableOpacity
          style={styles.saveButton}
          onPress={handleSave}
          disabled={saving}
        >
          {saving ? (
            <ActivityIndicator color="#000" />
          ) : (
            <Text style={styles.saveButtonText}>Save Activity</Text>
          )}
        </TouchableOpacity>
        <TouchableOpacity style={styles.cancelButton} onPress={handleClose}>
          <Text style={styles.cancelButtonText}>Cancel</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );

  const renderManualEntryStep = () => {
    const strengthTypes = workoutTypes.filter((wt) => wt.category === 'strength');
    const cardioTypes = workoutTypes.filter((wt) => wt.category === 'cardio');
    const mobilityTypes = workoutTypes.filter((wt) => wt.category === 'mobility');

    return (
      <ScrollView style={styles.stepContainer}>
        <Text style={styles.stepTitle}>Manual Entry</Text>
        <Text style={styles.manualSubtitle}>Log your workout manually</Text>

        <Text style={styles.inputLabel}>Select Workout Type</Text>

        {!selectedWorkoutType && (
          <View style={styles.warningBox}>
            <Text style={styles.warningText}>⚠️ Please select a workout type to continue</Text>
          </View>
        )}

        {selectedWorkoutType && (
          <View style={styles.selectedWorkoutBox}>
            <Text style={styles.selectedWorkoutLabel}>Selected:</Text>
            <Text style={styles.selectedWorkoutText}>{selectedWorkoutType.name}</Text>
            <TouchableOpacity onPress={() => setSelectedWorkoutType(null)}>
              <Text style={styles.changeWorkoutText}>Change</Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={styles.manualCategorySection}>
          <View style={styles.categoryHeader}>
            <Dumbbell size={16} color="#fff" strokeWidth={2} />
            <Text style={styles.manualCategoryTitle}>Strength</Text>
          </View>
          <View style={styles.manualWorkoutGrid}>
            {strengthTypes.map((type) => (
              <TouchableOpacity
                key={type.id}
                style={[
                  styles.manualWorkoutCard,
                  selectedWorkoutType?.id === type.id && styles.manualWorkoutCardSelected,
                ]}
                onPress={() => setSelectedWorkoutType(type)}
              >
                <Text
                  style={[
                    styles.manualWorkoutText,
                    selectedWorkoutType?.id === type.id && styles.manualWorkoutTextSelected,
                  ]}
                >
                  {type.name}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={styles.manualCategorySection}>
          <View style={styles.categoryHeader}>
            <Activity size={16} color="#fff" strokeWidth={2} />
            <Text style={styles.manualCategoryTitle}>Cardio</Text>
          </View>
          <View style={styles.manualWorkoutGrid}>
            {cardioTypes.map((type) => (
              <TouchableOpacity
                key={type.id}
                style={[
                  styles.manualWorkoutCard,
                  selectedWorkoutType?.id === type.id && styles.manualWorkoutCardSelected,
                ]}
                onPress={() => setSelectedWorkoutType(type)}
              >
                <Text
                  style={[
                    styles.manualWorkoutText,
                    selectedWorkoutType?.id === type.id && styles.manualWorkoutTextSelected,
                  ]}
                >
                  {type.name}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={styles.manualCategorySection}>
          <View style={styles.categoryHeader}>
            <StretchHorizontal size={16} color="#fff" strokeWidth={2} />
            <Text style={styles.manualCategoryTitle}>Mobility</Text>
          </View>
          <View style={styles.manualWorkoutGrid}>
            {mobilityTypes.map((type) => (
              <TouchableOpacity
                key={type.id}
                style={[
                  styles.manualWorkoutCard,
                  selectedWorkoutType?.id === type.id && styles.manualWorkoutCardSelected,
                ]}
                onPress={() => setSelectedWorkoutType(type)}
              >
                <Text
                  style={[
                    styles.manualWorkoutText,
                    selectedWorkoutType?.id === type.id && styles.manualWorkoutTextSelected,
                  ]}
                >
                  {type.name}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={styles.inputRow}>
          <View style={styles.inputHalf}>
            <Text style={styles.inputLabel}>Reps</Text>
            <TextInput
              style={styles.input}
              value={editedReps}
              onChangeText={setEditedReps}
              keyboardType="numeric"
              placeholder="20"
              placeholderTextColor="#666"
            />
          </View>
          <View style={styles.inputHalf}>
            <Text style={styles.inputLabel}>Sets</Text>
            <TextInput
              style={styles.input}
              value={editedSets}
              onChangeText={setEditedSets}
              keyboardType="numeric"
              placeholder="3"
              placeholderTextColor="#666"
            />
          </View>
        </View>

        <View style={styles.inputRow}>
          <View style={styles.inputHalf}>
            <Text style={styles.inputLabel}>Duration (min)</Text>
            <TextInput
              style={styles.input}
              value={editedDuration}
              onChangeText={setEditedDuration}
              keyboardType="numeric"
              placeholder="30"
              placeholderTextColor="#666"
            />
          </View>
          <View style={styles.inputHalf}>
            <Text style={styles.inputLabel}>Distance ({getDistanceUnit(preferences.units)})</Text>
            <TextInput
              style={styles.input}
              value={editedDistance}
              onChangeText={setEditedDistance}
              keyboardType="decimal-pad"
              placeholder="5.0"
              placeholderTextColor="#666"
            />
          </View>
        </View>

        <View style={styles.inputContainer}>
          <Text style={styles.inputLabel}>Calories</Text>
          <TextInput
            style={styles.input}
            value={editedCalories}
            onChangeText={setEditedCalories}
            keyboardType="numeric"
            placeholder="300"
            placeholderTextColor="#666"
          />
        </View>

        <View style={styles.inputContainer}>
          <Text style={styles.inputLabel}>Notes</Text>
          <TextInput
            style={[styles.input, styles.notesInput]}
            value={editedNotes}
            onChangeText={setEditedNotes}
            placeholder="Add any notes..."
            placeholderTextColor="#666"
            multiline
          />
        </View>

        <TouchableOpacity
          style={[styles.saveButton, (!selectedWorkoutType || saving) && styles.saveButtonDisabled]}
          onPress={handleSave}
          disabled={!selectedWorkoutType || saving}
        >
          {saving ? (
            <ActivityIndicator color="#000" />
          ) : (
            <Text style={styles.saveButtonText}>Save Workout</Text>
          )}
        </TouchableOpacity>
      </ScrollView>
    );
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={handleClose}>
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={handleClose} style={styles.closeButton}>
            <X size={24} color="#fff" strokeWidth={2} />
          </TouchableOpacity>
        </View>

        {step === 'choice' && renderChoiceStep()}
        {step === 'media' && renderMediaStep()}
        {step === 'trim-video' && renderTrimVideoStep()}
        {step === 'workout-type' && renderWorkoutTypeStep()}
        {step === 'analyzing' && renderAnalyzingStep()}
        {step === 'review' && renderReviewStep()}
        {step === 'manual-entry' && renderManualEntryStep()}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0a0a',
  },
  header: {
    paddingTop: 60,
    paddingHorizontal: 20,
    paddingBottom: 10,
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  closeButton: {
    padding: 8,
  },
  stepContainer: {
    flex: 1,
    padding: 20,
  },
  stepTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 24,
  },
  choiceContainer: {
    flex: 1,
    justifyContent: 'center',
    gap: 20,
  },
  choiceButton: {
    backgroundColor: '#1a1a1a',
    padding: 32,
    borderRadius: 16,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#333',
  },
  choiceButtonText: {
    color: '#fff',
    fontSize: 20,
    fontWeight: 'bold',
    marginTop: 16,
    marginBottom: 8,
  },
  choiceButtonSubtext: {
    color: '#666',
    fontSize: 14,
  },
  photoActions: {
    flex: 1,
    justifyContent: 'center',
    gap: 20,
  },
  photoButton: {
    backgroundColor: '#1a1a1a',
    padding: 40,
    borderRadius: 12,
    alignItems: 'center',
    gap: 12,
  },
  photoButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
  previewContainer: {
    flex: 1,
  },
  previewImage: {
    width: '100%',
    height: 400,
    borderRadius: 12,
    marginBottom: 20,
  },
  previewActions: {
    flexDirection: 'row',
    gap: 12,
  },
  retakeButton: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: '#333',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  retakeButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  analyzeButton: {
    flex: 2,
    backgroundColor: '#4ade80',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  analyzeButtonText: {
    color: '#000',
    fontSize: 16,
    fontWeight: 'bold',
  },
  workoutTypeScrollContent: {
    paddingBottom: 40,
  },
  categorySection: {
    marginBottom: 32,
  },
  categoryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
  },
  categoryTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
  },
  workoutTypeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  workoutTypeCard: {
    backgroundColor: '#1a1a1a',
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#333',
    minHeight: 56,
    justifyContent: 'center',
    alignItems: 'center',
  },
  workoutTypeText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  loader: {
    marginTop: 100,
    marginBottom: 20,
  },
  loadingText: {
    color: '#fff',
    fontSize: 18,
    textAlign: 'center',
  },
  errorBox: {
    backgroundColor: '#2a1a1a',
    padding: 16,
    borderRadius: 8,
    marginBottom: 20,
    borderLeftWidth: 4,
    borderLeftColor: '#ff4444',
  },
  errorText: {
    color: '#ff6666',
    fontSize: 14,
  },
  formCard: {
    backgroundColor: '#1a1a1a',
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
  },
  formLabel: {
    fontSize: 12,
    color: '#888',
    marginBottom: 4,
  },
  formValue: {
    fontSize: 18,
    fontWeight: '600',
    color: '#fff',
    textTransform: 'capitalize',
  },
  inputContainer: {
    marginBottom: 16,
  },
  inputRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  inputHalf: {
    flex: 1,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#1a1a1a',
    borderWidth: 1,
    borderColor: '#333',
    borderRadius: 8,
    paddingVertical: 14,
    paddingHorizontal: 16,
    fontSize: 16,
    color: '#fff',
  },
  notesInput: {
    minHeight: 100,
    textAlignVertical: 'top',
  },
  recommendationText: {
    fontSize: 14,
    color: '#ccc',
    marginTop: 4,
    lineHeight: 20,
  },
  reviewActions: {
    gap: 12,
    marginTop: 24,
    marginBottom: 40,
  },
  saveButton: {
    backgroundColor: '#4ade80',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  saveButtonDisabled: {
    opacity: 0.5,
  },
  saveButtonText: {
    color: '#000',
    fontSize: 16,
    fontWeight: 'bold',
  },
  cancelButton: {
    padding: 16,
    alignItems: 'center',
  },
  cancelButtonText: {
    color: '#888',
    fontSize: 16,
  },
  manualSubtitle: {
    fontSize: 16,
    color: '#999',
    marginBottom: 32,
  },
  workoutTypeScroll: {
    marginBottom: 24,
    maxHeight: 50,
  },
  workoutTypeChip: {
    backgroundColor: '#1a1a1a',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 20,
    marginRight: 8,
    borderWidth: 2,
    borderColor: '#333',
  },
  workoutTypeChipSelected: {
    backgroundColor: '#4ade80',
    borderColor: '#4ade80',
  },
  workoutTypeChipText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  workoutTypeChipTextSelected: {
    color: '#000',
  },
  warningBox: {
    backgroundColor: '#2a1a1a',
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
    borderLeftWidth: 4,
    borderLeftColor: '#f59e0b',
  },
  warningText: {
    color: '#f59e0b',
    fontSize: 14,
    fontWeight: '600',
  },
  selectedWorkoutBox: {
    backgroundColor: '#1a3a1a',
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
    borderWidth: 2,
    borderColor: '#4ade80',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  selectedWorkoutLabel: {
    color: '#4ade80',
    fontSize: 14,
    fontWeight: '600',
  },
  selectedWorkoutText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
    flex: 1,
    textTransform: 'capitalize',
  },
  changeWorkoutText: {
    color: '#4ade80',
    fontSize: 14,
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
  selectWorkoutButton: {
    backgroundColor: '#2a1a1a',
    padding: 16,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#f59e0b',
    alignItems: 'center',
  },
  selectWorkoutButtonText: {
    color: '#f59e0b',
    fontSize: 16,
    fontWeight: '600',
  },
  manualCategorySection: {
    marginBottom: 24,
  },
  manualCategoryTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#fff',
  },
  manualWorkoutGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  manualWorkoutCard: {
    backgroundColor: '#1a1a1a',
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#333',
  },
  manualWorkoutCardSelected: {
    backgroundColor: '#1a3a1a',
    borderColor: '#4ade80',
  },
  manualWorkoutText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  manualWorkoutTextSelected: {
    color: '#4ade80',
  },
  trimSubtitle: {
    fontSize: 14,
    color: '#999',
    marginBottom: 20,
    lineHeight: 20,
  },
  videoContainer: {
    width: '100%',
    height: 280,
    backgroundColor: '#000',
    borderRadius: 12,
    overflow: 'hidden',
    marginBottom: 16,
  },
  video: {
    width: '100%',
    height: '100%',
  },
  videoControls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 20,
    marginBottom: 24,
    paddingVertical: 12,
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
  },
  controlButton: {
    padding: 8,
  },
  playButton: {
    backgroundColor: '#4ade80',
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timeDisplay: {
    flexDirection: 'row',
    gap: 4,
  },
  timeText: {
    fontSize: 14,
    color: '#fff',
    fontWeight: '600',
  },
  trimmerContainer: {
    backgroundColor: '#1a1a1a',
    padding: 16,
    borderRadius: 12,
    marginBottom: 20,
  },
  trimmerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  trimmerLabel: {
    fontSize: 14,
    color: '#999',
    fontWeight: '600',
  },
  trimmerLabelHighlight: {
    color: '#4ade80',
    fontSize: 16,
    fontWeight: 'bold',
  },
  trimmerTime: {
    fontSize: 12,
    color: '#666',
    fontWeight: '600',
  },
  timelineContainer: {
    width: '100%',
    paddingVertical: 20,
  },
  timeline: {
    height: 60,
    backgroundColor: '#2a2a2a',
    borderRadius: 8,
    position: 'relative',
    overflow: 'visible',
  },
  selectedRegion: {
    position: 'absolute',
    top: 0,
    height: '100%',
    backgroundColor: '#4ade80',
    opacity: 0.3,
    borderLeftWidth: 3,
    borderRightWidth: 3,
    borderColor: '#4ade80',
  },
  trimHandle: {
    position: 'absolute',
    width: 32,
    height: 80,
    top: -10,
    backgroundColor: '#4ade80',
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.5,
    shadowRadius: 4,
    elevation: 5,
    zIndex: 10,
  },
  trimHandleStart: {
    marginLeft: -16,
  },
  trimHandleEnd: {
    marginLeft: -16,
  },
  trimHandleBar: {
    width: 3,
    height: 20,
    backgroundColor: '#000',
    borderRadius: 1.5,
  },
  playheadIndicator: {
    position: 'absolute',
    width: 2,
    height: '100%',
    backgroundColor: '#fff',
    top: 0,
    zIndex: 5,
  },
  trimActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 32,
  },
  trimBackButton: {
    flex: 1,
    backgroundColor: '#333',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  trimBackButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  trimContinueButton: {
    flex: 2,
    backgroundColor: '#4ade80',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  trimContinueButtonText: {
    color: '#000',
    fontSize: 16,
    fontWeight: 'bold',
  },
  progressContainer: {
    width: '100%',
    alignItems: 'center',
    marginTop: 24,
    paddingHorizontal: 40,
  },
  progressBar: {
    width: '100%',
    height: 8,
    backgroundColor: '#333',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#4ade80',
    borderRadius: 4,
  },
  progressText: {
    color: '#4ade80',
    fontSize: 14,
    fontWeight: '600',
    marginTop: 8,
  },
});
