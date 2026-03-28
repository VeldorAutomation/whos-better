import { Platform } from 'react-native';
import * as FileSystem from 'expo-file-system';

interface CompressionOptions {
  maxWidth?: number;
  maxHeight?: number;
  quality?: number;
  bitrate?: number;
}

const DEFAULT_OPTIONS: CompressionOptions = {
  maxWidth: 1280,
  maxHeight: 720,
  quality: 0.7,
  bitrate: 2500000,
};

export async function compressVideo(
  videoUri: string,
  options: CompressionOptions = {}
): Promise<string> {
  const opts = { ...DEFAULT_OPTIONS, ...options };

  if (Platform.OS === 'web') {
    return compressVideoWeb(videoUri, opts);
  } else {
    return compressVideoMobile(videoUri, opts);
  }
}

async function compressVideoWeb(
  videoUri: string,
  options: CompressionOptions
): Promise<string> {
  return new Promise((resolve, reject) => {
    const video = document.createElement('video');
    video.src = videoUri;
    video.muted = true;
    video.playsInline = true;

    video.onloadedmetadata = async () => {
      try {
        const { maxWidth = 1280, maxHeight = 720, quality = 0.7, bitrate = 2500000 } = options;

        let width = video.videoWidth;
        let height = video.videoHeight;

        if (width > maxWidth || height > maxHeight) {
          const aspectRatio = width / height;
          if (width > height) {
            width = maxWidth;
            height = Math.round(maxWidth / aspectRatio);
          } else {
            height = maxHeight;
            width = Math.round(maxHeight * aspectRatio);
          }
        }

        width = Math.round(width / 2) * 2;
        height = Math.round(height / 2) * 2;

        console.log(`🎬 Compressing video: ${video.videoWidth}x${video.videoHeight} → ${width}x${height}`);

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');

        if (!ctx) {
          throw new Error('Failed to get canvas context');
        }

        const stream = canvas.captureStream(30);
        const mediaRecorder = new MediaRecorder(stream, {
          mimeType: 'video/webm;codecs=vp9',
          videoBitsPerSecond: bitrate,
        });

        const chunks: Blob[] = [];

        mediaRecorder.ondataavailable = (event) => {
          if (event.data.size > 0) {
            chunks.push(event.data);
          }
        };

        mediaRecorder.onstop = () => {
          const blob = new Blob(chunks, { type: 'video/webm' });
          const compressedUri = URL.createObjectURL(blob);

          const originalSize = (videoUri.length * 0.75) / (1024 * 1024);
          const compressedSize = blob.size / (1024 * 1024);

          console.log(`✅ Compressed: ${originalSize.toFixed(1)}MB → ${compressedSize.toFixed(1)}MB (${((1 - compressedSize / originalSize) * 100).toFixed(0)}% reduction)`);

          resolve(compressedUri);
        };

        mediaRecorder.onerror = (event) => {
          reject(new Error('MediaRecorder error: ' + event));
        };

        mediaRecorder.start();

        video.play();

        const drawFrame = () => {
          if (!video.paused && !video.ended) {
            ctx.drawImage(video, 0, 0, width, height);
            requestAnimationFrame(drawFrame);
          } else if (video.ended) {
            mediaRecorder.stop();
          }
        };

        video.onplay = () => {
          drawFrame();
        };

        video.onended = () => {
          setTimeout(() => {
            if (mediaRecorder.state !== 'inactive') {
              mediaRecorder.stop();
            }
          }, 500);
        };
      } catch (error) {
        reject(error);
      }
    };

    video.onerror = () => {
      reject(new Error('Failed to load video for compression'));
    };

    video.load();
  });
}

async function compressVideoMobile(
  videoUri: string,
  options: CompressionOptions
): Promise<string> {
  try {
    const videoSize = await getVideoFileSize(videoUri);
    console.log(`📱 Mobile video size: ${formatFileSize(videoSize)}`);

    if (videoSize > 100 * 1024 * 1024) {
      console.warn('⚠️ Video is very large (>100MB). Consider recording shorter videos on mobile.');
    }

    console.log('📱 Note: Mobile video compression not yet implemented. Using original video.');
    console.log('📱 For large videos, consider using the web version for automatic compression.');

    return videoUri;
  } catch (error) {
    console.error('Video size check failed:', error);
    return videoUri;
  }
}

export async function getVideoFileSize(uri: string): Promise<number> {
  if (Platform.OS === 'web') {
    try {
      const response = await fetch(uri);
      const blob = await response.blob();
      return blob.size;
    } catch {
      return 0;
    }
  } else {
    try {
      const info = await FileSystem.getInfoAsync(uri);
      return info.exists && 'size' in info ? info.size : 0;
    } catch {
      return 0;
    }
  }
}

export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}
