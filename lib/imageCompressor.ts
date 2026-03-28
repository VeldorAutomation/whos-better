import { Platform } from 'react-native';
import * as FileSystem from 'expo-file-system';
import * as ImageManipulator from 'expo-image-manipulator';

interface ImageCompressionOptions {
  maxWidth?: number;
  maxHeight?: number;
  quality?: number;
}

const DEFAULT_OPTIONS: ImageCompressionOptions = {
  maxWidth: 2048,
  maxHeight: 2048,
  quality: 0.8,
};

export async function compressImage(
  imageUri: string,
  options: ImageCompressionOptions = {}
): Promise<string> {
  const opts = { ...DEFAULT_OPTIONS, ...options };

  if (Platform.OS === 'web') {
    return compressImageWeb(imageUri, opts);
  } else {
    return compressImageMobile(imageUri, opts);
  }
}

async function compressImageWeb(
  imageUri: string,
  options: ImageCompressionOptions
): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';

    img.onload = () => {
      try {
        const { maxWidth = 2048, maxHeight = 2048, quality = 0.8 } = options;

        let width = img.width;
        let height = img.height;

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

        console.log(`🖼️ Compressing image: ${img.width}x${img.height} → ${width}x${height}`);

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          throw new Error('Failed to get canvas context');
        }

        ctx.drawImage(img, 0, 0, width, height);

        canvas.toBlob(
          (blob) => {
            if (!blob) {
              reject(new Error('Failed to compress image'));
              return;
            }

            const compressedUri = URL.createObjectURL(blob);
            const compressedSize = blob.size / (1024 * 1024);

            console.log(`✅ Compressed image: ${compressedSize.toFixed(2)}MB`);
            resolve(compressedUri);
          },
          'image/jpeg',
          quality
        );
      } catch (error) {
        reject(error);
      }
    };

    img.onerror = () => {
      reject(new Error('Failed to load image for compression'));
    };

    img.src = imageUri;
  });
}

async function compressImageMobile(
  imageUri: string,
  options: ImageCompressionOptions
): Promise<string> {
  try {
    const { maxWidth = 2048, maxHeight = 2048, quality = 0.8 } = options;

    console.log(`📱 Compressing image on mobile...`);

    const manipulatedImage = await ImageManipulator.manipulateAsync(
      imageUri,
      [{ resize: { width: maxWidth, height: maxHeight } }],
      {
        compress: quality,
        format: ImageManipulator.SaveFormat.JPEG,
      }
    );

    const compressedSize = await getImageFileSize(manipulatedImage.uri);
    console.log(`✅ Mobile compressed image size: ${formatFileSize(compressedSize)}`);

    return manipulatedImage.uri;
  } catch (error) {
    console.error('Mobile image compression failed:', error);
    return imageUri;
  }
}

function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

export async function getImageFileSize(uri: string): Promise<number> {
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
