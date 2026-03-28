import { useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Alert,
  Platform,
} from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { X, Scan, Keyboard, Camera } from 'lucide-react-native';
import { usePreferences } from '@/contexts/PreferencesContext';
import { getTheme } from '@/lib/theme';

interface BarcodeScannerModalProps {
  visible: boolean;
  onClose: () => void;
  onBarcodeScanned: (barcode: string) => void;
}

export default function BarcodeScannerModal({
  visible,
  onClose,
  onBarcodeScanned,
}: BarcodeScannerModalProps) {
  const { preferences } = usePreferences();
  const theme = getTheme(preferences.theme);

  const [manualBarcode, setManualBarcode] = useState('');
  const [permission, requestPermission] = useCameraPermissions();
  const [isScanning, setIsScanning] = useState(false);
  const [scanned, setScanned] = useState(false);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    if (!visible) {
      setManualBarcode('');
      setIsScanning(false);
      setScanned(false);
      setIsReady(false);
    } else {
      setTimeout(() => setIsReady(true), 300);
    }
  }, [visible]);

  const handleManualSubmit = () => {
    if (!manualBarcode.trim()) {
      Alert.alert('Error', 'Please enter a barcode');
      return;
    }

    onBarcodeScanned(manualBarcode.trim());
    setManualBarcode('');
    onClose();
  };

  const handleStartScanning = async () => {
    if (Platform.OS === 'web') {
      Alert.alert('Not Available', 'Camera scanning is only available on iOS and Android devices.');
      return;
    }

    let hasPermission = permission?.granted;

    if (!hasPermission) {
      if (permission && !permission.canAskAgain) {
        Alert.alert(
          'Camera Permission Denied',
          'Camera access was previously denied. Please enable it in your device settings to use barcode scanning.',
          [{ text: 'OK' }]
        );
        return;
      }

      const result = await requestPermission();
      if (!result.granted) {
        return;
      }
      hasPermission = result.granted;
    }

    if (hasPermission) {
      setIsScanning(true);
      setScanned(false);
    }
  };

  const handleBarcodeScanned = ({ data }: { data: string }) => {
    if (scanned) return;

    setScanned(true);
    setIsScanning(false);
    onClose();
    onBarcodeScanned(data);
  };

  const handleClose = () => {
    setManualBarcode('');
    setIsScanning(false);
    setScanned(false);
    onClose();
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={handleClose}
    >
      <View style={[styles.container, { backgroundColor: theme.background }]}>
        <View style={[styles.header, { borderBottomColor: theme.border }]}>
          <Text style={[styles.title, { color: theme.text }]}>Scan Barcode</Text>
          <TouchableOpacity onPress={handleClose} activeOpacity={0.7} disabled={!isReady}>
            <X size={24} color={theme.text} strokeWidth={2} />
          </TouchableOpacity>
        </View>

        <View style={styles.content}>
          {isScanning && Platform.OS !== 'web' ? (
            <View style={styles.cameraContainer}>
              <CameraView
                style={styles.camera}
                barcodeScannerSettings={{
                  barcodeTypes: [
                    'ean13',
                    'ean8',
                    'upc_a',
                    'upc_e',
                    'code128',
                    'code39',
                    'qr',
                  ],
                }}
                onBarcodeScanned={handleBarcodeScanned}
              />
              <View style={styles.scanOverlay}>
                <View style={[styles.scanFrame, { borderColor: theme.success }]} />
                <Text style={[styles.scanInstructions, { color: '#fff' }]}>
                  Position barcode within the frame
                </Text>
              </View>
              <TouchableOpacity
                style={[styles.cancelButton, { backgroundColor: theme.backgroundSecondary }]}
                onPress={() => setIsScanning(false)}
                activeOpacity={0.7}
              >
                <Text style={[styles.cancelButtonText, { color: theme.text }]}>Cancel Scan</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <>
              <View
                style={[
                  styles.scanPlaceholder,
                  { backgroundColor: theme.backgroundSecondary, borderColor: theme.border },
                ]}
              >
                <Camera size={64} color={theme.text} strokeWidth={1.5} />
                <Text style={[styles.placeholderText, { color: theme.text }]}>
                  Camera Barcode Scanning
                </Text>
                <TouchableOpacity
                  style={[
                    styles.scanButton,
                    {
                      backgroundColor: isReady ? theme.primary : theme.backgroundTertiary,
                    },
                  ]}
                  onPress={handleStartScanning}
                  disabled={!isReady}
                  activeOpacity={0.7}
                >
                  <Scan size={20} color={isReady ? '#000' : theme.textSecondary} strokeWidth={2} />
                  <Text style={[styles.scanButtonText, { color: isReady ? '#000' : theme.textSecondary }]}>
                    Start Scanning
                  </Text>
                </TouchableOpacity>
                {Platform.OS === 'web' && (
                  <Text style={[styles.noteText, { color: theme.textSecondary }]}>
                    Camera scanning only available on iOS/Android
                  </Text>
                )}
              </View>
            </>
          )}

          <View style={styles.divider}>
            <View style={[styles.dividerLine, { backgroundColor: theme.border }]} />
            <Text style={[styles.dividerText, { color: theme.textSecondary }]}>OR</Text>
            <View style={[styles.dividerLine, { backgroundColor: theme.border }]} />
          </View>

          <View style={[styles.manualSection, { backgroundColor: theme.backgroundSecondary }]}>
            <View style={styles.manualHeader}>
              <Keyboard size={20} color={theme.text} strokeWidth={2} />
              <Text style={[styles.manualTitle, { color: theme.text }]}>
                Manual Entry
              </Text>
            </View>

            <TextInput
              style={[styles.input, { color: theme.text, borderColor: theme.border }]}
              value={manualBarcode}
              onChangeText={setManualBarcode}
              placeholder="Enter barcode number"
              placeholderTextColor={theme.textSecondary}
              keyboardType="numeric"
            />

            <TouchableOpacity
              style={[
                styles.submitButton,
                {
                  backgroundColor: isReady ? theme.success : theme.backgroundTertiary,
                },
              ]}
              onPress={handleManualSubmit}
              disabled={!isReady}
              activeOpacity={0.7}
            >
              <Text style={[styles.submitButtonText, { color: isReady ? '#000' : theme.textSecondary }]}>
                Look Up Product
              </Text>
            </TouchableOpacity>

            <Text style={[styles.infoText, { color: theme.textSecondary }]}>
              Enter the barcode number from the product packaging. This will search nutrition
              databases to auto-fill nutritional information.
            </Text>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 60,
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  content: {
    flex: 1,
    padding: 20,
  },
  cameraContainer: {
    flex: 1,
    borderRadius: 12,
    overflow: 'hidden',
    position: 'relative',
  },
  camera: {
    flex: 1,
  },
  scanOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scanFrame: {
    width: 250,
    height: 250,
    borderWidth: 3,
    borderRadius: 12,
    borderStyle: 'solid',
  },
  scanInstructions: {
    marginTop: 24,
    fontSize: 16,
    fontWeight: '600',
    textShadowColor: 'rgba(0, 0, 0, 0.75)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  cancelButton: {
    position: 'absolute',
    bottom: 40,
    left: 20,
    right: 20,
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  scanPlaceholder: {
    borderWidth: 2,
    borderStyle: 'dashed',
    borderRadius: 12,
    padding: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  placeholderText: {
    fontSize: 16,
    fontWeight: '600',
    marginTop: 16,
    marginBottom: 16,
  },
  scanButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
    marginTop: 8,
  },
  scanButtonText: {
    color: '#000',
    fontSize: 16,
    fontWeight: 'bold',
  },
  placeholderSubtext: {
    fontSize: 14,
    marginTop: 8,
  },
  noteText: {
    fontSize: 12,
    marginTop: 12,
    fontStyle: 'italic',
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 24,
  },
  dividerLine: {
    flex: 1,
    height: 1,
  },
  dividerText: {
    marginHorizontal: 16,
    fontSize: 14,
    fontWeight: '600',
  },
  manualSection: {
    borderRadius: 12,
    padding: 20,
  },
  manualHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
  },
  manualTitle: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    marginBottom: 16,
  },
  submitButton: {
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 16,
  },
  submitButtonText: {
    color: '#000',
    fontSize: 16,
    fontWeight: 'bold',
  },
  infoText: {
    fontSize: 12,
    lineHeight: 18,
  },
});
