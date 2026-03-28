import { useState } from 'react';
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
  Alert,
} from 'react-native';
import { Camera, X, Sunrise, Sun, Sunset, Cookie, RefreshCw, Edit3, Crown } from 'lucide-react-native';
import * as ImagePicker from 'expo-image-picker';
import { readAsStringAsync } from 'expo-file-system/legacy';
import { supabase } from '@/lib/supabase';
import { compressImage, getImageFileSize } from '@/lib/imageCompressor';
import { formatFileSize } from '@/lib/videoCompressor';
import { useSubscription } from '@/hooks/useSubscription';
import { useRouter } from 'expo-router';

type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';

type FoodItem = {
  name: string;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
};

type AnalysisResult = {
  items: FoodItem[];
  total: {
    kcal: number;
    protein: number;
    carbs: number;
    fat: number;
  };
};

type PhotoLoggingModalProps = {
  visible: boolean;
  onClose: () => void;
  preselectedMealType?: MealType;
  onSave: (data: {
    mealType: MealType;
    photoUrl: string;
    aiMacros: AnalysisResult;
    editedMacros: AnalysisResult;
  }) => Promise<void>;
};

type Step = 'choice' | 'photo' | 'meal-type' | 'analyzing' | 'review' | 'manual-entry';

export default function PhotoLoggingModal({
  visible,
  onClose,
  preselectedMealType,
  onSave,
  user,
}: PhotoLoggingModalProps & { user: any }) {
  const { isPremium, loading: subscriptionLoading } = useSubscription();
  const router = useRouter();
  const [step, setStep] = useState<Step>('choice');
  const [photoUri, setPhotoUri] = useState<string>('');
  const [uploadedPhotoUrl, setUploadedPhotoUrl] = useState<string>('');
  const [mealType, setMealType] = useState<MealType | null>(
    preselectedMealType || null
  );
  const [loadingMessage, setLoadingMessage] = useState('Analyzing your meal...');
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);
  const [editedItems, setEditedItems] = useState<FoodItem[]>([]);
  const [analysisError, setAnalysisError] = useState(false);
  const [saving, setSaving] = useState(false);
  const [manualCalories, setManualCalories] = useState('');
  const [manualProtein, setManualProtein] = useState('');
  const [manualCarbs, setManualCarbs] = useState('');
  const [manualFat, setManualFat] = useState('');

  const resetState = () => {
    setStep('choice');
    setPhotoUri('');
    setUploadedPhotoUrl('');
    setMealType(preselectedMealType || null);
    setLoadingMessage('Analyzing your meal...');
    setAnalysisResult(null);
    setEditedItems([]);
    setAnalysisError(false);
    setSaving(false);
    setManualCalories('');
    setManualProtein('');
    setManualCarbs('');
    setManualFat('');
  };

  const handleClose = () => {
    resetState();
    onClose();
  };

  const pickImage = async () => {
    const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (permissionResult.granted === false) {
      alert('Permission to access camera roll is required!');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      setPhotoUri(result.assets[0].uri);
    }
  };

  const takePhoto = async () => {
    const permissionResult = await ImagePicker.requestCameraPermissionsAsync();

    if (permissionResult.granted === false) {
      alert('Permission to access camera is required!');
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      setPhotoUri(result.assets[0].uri);
    }
  };

  const handleRetake = () => {
    setPhotoUri('');
  };

  const uploadImageToStorage = async (uri: string): Promise<string> => {
    try {
      console.log('📤 Starting image upload...');

      const originalSize = await getImageFileSize(uri);
      console.log(`📸 Original image size: ${formatFileSize(originalSize)}`);

      let processedUri = uri;

      if (originalSize > 5 * 1024 * 1024) {
        console.log('🔄 Compressing image...');
        setLoadingMessage('Compressing image for upload...');
        processedUri = await compressImage(uri, {
          maxWidth: 2048,
          maxHeight: 2048,
          quality: 0.8,
        });

        const compressedSize = await getImageFileSize(processedUri);
        console.log(`✅ Compressed image size: ${formatFileSize(compressedSize)}`);
      }

      const fileName = `${user?.id}/${Date.now()}.jpg`;
      const contentType = 'image/jpeg';

      let fileData;

      if (Platform.OS === 'web') {
        const response = await fetch(processedUri);
        fileData = await response.blob();
      } else {
        const base64 = await readAsStringAsync(processedUri, {
          encoding: 'base64',
        });

        const binaryString = atob(base64);
        const bytes = new Uint8Array(binaryString.length);
        for (let i = 0; i < binaryString.length; i++) {
          bytes[i] = binaryString.charCodeAt(i);
        }
        fileData = bytes.buffer;
      }

      setLoadingMessage('Uploading image...');

      const { data, error } = await supabase.storage
        .from('meal-photos')
        .upload(fileName, fileData, {
          contentType,
          cacheControl: '3600',
        });

      if (error) {
        console.error('❌ Storage upload error:', error);
        throw error;
      }

      const { data: { publicUrl } } = supabase.storage
        .from('meal-photos')
        .getPublicUrl(fileName);

      console.log('✅ Image uploaded successfully');
      return publicUrl;
    } catch (error) {
      console.error('❌ Error uploading image:', error);
      throw error;
    }
  };

  const handleAnalyzeMeal = async () => {
    if (!isPremium) {
      Alert.alert(
        'Premium Feature',
        'AI-powered meal analysis is a premium feature. Upgrade to Premium to automatically analyze your meals!',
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

    if (preselectedMealType || mealType) {
      await startAnalysis(preselectedMealType || mealType!);
    } else {
      setStep('meal-type');
    }
  };

  const handleMealTypeSelect = async (type: MealType) => {
    setMealType(type);
    await startAnalysis(type);
  };

  const analyzeWithOpenAI = async (imageUrl: string): Promise<AnalysisResult> => {
    const openaiApiKey = process.env.EXPO_PUBLIC_OPENAI_API_KEY;

    console.log('=== OpenAI API Configuration ===');
    console.log('API Key present:', !!openaiApiKey);
    console.log('API Key length:', openaiApiKey?.length || 0);
    console.log('API Key starts with:', openaiApiKey?.substring(0, 7));
    console.log('API Key ends with:', openaiApiKey?.substring(openaiApiKey.length - 4));
    console.log('Image URL:', imageUrl?.substring(0, 50));

    if (!openaiApiKey || openaiApiKey === 'your-openai-api-key-here') {
      console.error('OpenAI API key not configured properly');
      throw new Error('OpenAI API key not configured');
    }

    const prompt = `You are a highly accurate nutrition expert analyzing a food photograph.\n\nYour task:\n1. Carefully examine the image and identify EVERY visible food item\n2. Estimate realistic portion sizes for each item\n3. Calculate accurate nutritional values (calories, protein, carbs, fat in grams)\n4. Be specific with food names (e.g., "Spaghetti with Meatballs" not "Pasta")\n5. Include sauces, toppings, and side items\n\nIMPORTANT: Only identify foods that are ACTUALLY visible in the image. Do not make assumptions.\n\nReturn ONLY a valid JSON object in this exact format:\n{\n  "items": [\n    {"name": "Food Item Name", "kcal": 150, "protein": 10, "carbs": 20, "fat": 5}\n  ],\n  "total": {"kcal": 150, "protein": 10, "carbs": 20, "fat": 5}\n}\n\nDo not include markdown, explanations, or any other text. Return only the JSON object.`;

    console.log('🚀 Calling OpenAI API directly...');

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${openaiApiKey}`,
      },
      body: JSON.stringify({
        model: 'gpt-4o',
        messages: [
          {
            role: 'user',
            content: [
              { type: 'text', text: prompt },
              { type: 'image_url', image_url: { url: imageUrl } },
            ],
          },
        ],
        max_tokens: 1000,
      }),
    });

    console.log('OpenAI response status:', response.status);

    if (!response.ok) {
      const errorText = await response.text();
      console.error('❌ OpenAI API error:', response.status);
      console.error('Error details:', errorText);
      throw new Error(`OpenAI API failed: ${response.status}`);
    }

    const data = await response.json();
    const content = data.choices[0]?.message?.content;

    if (!content) {
      console.error('❌ No content in OpenAI response');
      throw new Error('No response from OpenAI');
    }

    try {
      let cleanedContent = content.trim();

      if (cleanedContent.startsWith('```')) {
        cleanedContent = cleanedContent.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '').trim();
      }

      const result = JSON.parse(cleanedContent);
      console.log('✅ OpenAI analysis successful!');
      console.log('Result:', JSON.stringify(result, null, 2));
      return result;
    } catch (e) {
      console.error('❌ Failed to parse OpenAI response');
      console.error('Raw content:', content);
      throw new Error('Invalid response format from AI');
    }
  };

  const startAnalysis = async (selectedMealType: MealType) => {
    setStep('analyzing');
    setAnalysisError(false);

    const timer1 = setTimeout(() => setLoadingMessage('Uploading image...'), 500);
    const timer2 = setTimeout(() => setLoadingMessage('Identifying foods...'), 2500);
    const timer3 = setTimeout(() => setLoadingMessage('Calculating nutrition...'), 5000);

    let uploadedUrl = '';

    try {
      const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
      const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
      const openaiApiKey = process.env.EXPO_PUBLIC_OPENAI_API_KEY;

      console.log('=== Starting Meal Analysis ===');
      console.log('Meal Type:', selectedMealType);
      console.log('Supabase URL present:', !!supabaseUrl);
      console.log('Supabase Key present:', !!supabaseAnonKey);
      console.log('OpenAI Key present:', !!openaiApiKey);

      if (!supabaseUrl || !supabaseAnonKey) {
        throw new Error('Supabase configuration missing');
      }

      console.log('📤 Uploading image to storage...');
      try {
        uploadedUrl = await uploadImageToStorage(photoUri);
        setUploadedPhotoUrl(uploadedUrl);
        console.log('✅ Image uploaded successfully:', uploadedUrl.substring(0, 50));
      } catch (uploadError) {
        console.error('❌ Image upload failed:', uploadError);
        throw new Error('Failed to upload image. Please try again.');
      }

      if (!uploadedUrl) {
        throw new Error('No public URL available for analysis');
      }

      console.log('🔍 Starting AI analysis with public URL...');

      let result: AnalysisResult;

      if (openaiApiKey && openaiApiKey !== 'your-openai-api-key-here') {
        console.log('🔑 Mode: Direct OpenAI API (Local)');
        try {
          result = await analyzeWithOpenAI(uploadedUrl);
        } catch (openaiError) {
          console.error('❌ Direct OpenAI call failed:', openaiError);
          console.log('🔄 Attempting fallback to Edge Function...');

          const response = await fetch(
            `${supabaseUrl}/functions/v1/analyze-meal`,
            {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${supabaseAnonKey}`,
              },
              body: JSON.stringify({
                imageUrl: uploadedUrl,
                mealType: selectedMealType,
              }),
            }
          );

          if (!response.ok) {
            const errorText = await response.text();
            console.error('❌ Edge Function failed:', response.status, errorText);
            throw new Error(`Analysis failed: ${response.status}`);
          }

          result = await response.json();
          console.log('✅ Edge Function analysis successful');
        }
      } else {
        console.log('🌐 Mode: Edge Function (Production)');
        const response = await fetch(
          `${supabaseUrl}/functions/v1/analyze-meal`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${supabaseAnonKey}`,
            },
            body: JSON.stringify({
              imageUrl: uploadedUrl || photoUri,
              mealType: selectedMealType,
            }),
          }
        );

        if (!response.ok) {
          const errorText = await response.text();
          console.error('❌ Analysis failed:', response.status, errorText);
          throw new Error(`Analysis failed: ${response.status} - ${errorText}`);
        }

        result = await response.json();
        console.log('✅ Analysis successful');
      }

      clearTimeout(timer1);
      clearTimeout(timer2);
      clearTimeout(timer3);
      setMealType(selectedMealType);
      setAnalysisResult(result);
      setEditedItems([...result.items]);
      setStep('review');
      console.log('✅ Analysis complete, showing review screen');
    } catch (error) {
      console.error('❌ Error analyzing meal:', error);
      console.log('📋 Showing mock data for manual editing');

      clearTimeout(timer1);
      clearTimeout(timer2);
      clearTimeout(timer3);
      setAnalysisError(true);
      setUploadedPhotoUrl(uploadedUrl);
      setAnalysisResult({
        items: [{ name: 'Food Item', kcal: 500, protein: 25, carbs: 50, fat: 15 }],
        total: { kcal: 500, protein: 25, carbs: 50, fat: 15 },
      });
      setEditedItems([{ name: 'Food Item', kcal: 500, protein: 25, carbs: 50, fat: 15 }]);
      setStep('review');
    }
  };

  const updateItem = (index: number, field: keyof FoodItem, value: string) => {
    const newItems = [...editedItems];
    if (field === 'name') {
      newItems[index][field] = value;
    } else {
      newItems[index][field] = parseFloat(value) || 0;
    }
    setEditedItems(newItems);
  };

  const addItem = () => {
    setEditedItems([
      ...editedItems,
      { name: '', kcal: 0, protein: 0, carbs: 0, fat: 0 },
    ]);
  };

  const removeItem = (index: number) => {
    if (editedItems.length > 1) {
      setEditedItems(editedItems.filter((_, i) => i !== index));
    }
  };

  const calculateTotals = () => {
    return editedItems.reduce(
      (acc, item) => ({
        kcal: acc.kcal + item.kcal,
        protein: acc.protein + item.protein,
        carbs: acc.carbs + item.carbs,
        fat: acc.fat + item.fat,
      }),
      { kcal: 0, protein: 0, carbs: 0, fat: 0 }
    );
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const editedResult: AnalysisResult = {
        items: editedItems,
        total: calculateTotals(),
      };

      await onSave({
        mealType: (mealType || preselectedMealType)!,
        photoUrl: uploadedPhotoUrl,
        aiMacros: analysisResult || editedResult,
        editedMacros: editedResult,
      });

      handleClose();
    } catch (error) {
      console.error('Error saving meal:', error);
      alert('Failed to save meal. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleManualEntry = () => {
    if (preselectedMealType) {
      setStep('manual-entry');
    } else {
      setStep('meal-type');
    }
  };

  const handleMealTypeSelectForManual = (type: MealType) => {
    setMealType(type);
    setStep('manual-entry');
  };

  const handleSaveManualEntry = async () => {
    const calories = parseFloat(manualCalories);
    const protein = parseFloat(manualProtein);
    const carbs = parseFloat(manualCarbs);
    const fat = parseFloat(manualFat);

    if (isNaN(calories) || isNaN(protein) || isNaN(carbs) || isNaN(fat)) {
      alert('Please enter valid numbers for all fields');
      return;
    }

    if (calories <= 0 || protein < 0 || carbs < 0 || fat < 0) {
      alert('Values must be positive numbers');
      return;
    }

    if (!mealType && !preselectedMealType) {
      alert('Please select a meal type');
      return;
    }

    setSaving(true);
    try {
      const manualResult: AnalysisResult = {
        items: [{
          name: 'Manual Entry',
          kcal: calories,
          protein,
          carbs,
          fat,
        }],
        total: {
          kcal: calories,
          protein,
          carbs,
          fat,
        },
      };

      await onSave({
        mealType: (mealType || preselectedMealType)!,
        photoUrl: '',
        aiMacros: manualResult,
        editedMacros: manualResult,
      });

      handleClose();
    } catch (error) {
      console.error('Error saving manual entry:', error);
      alert('Failed to save meal. Please try again.');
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
          onPress={() => setStep('photo')}
        >
          <Camera size={48} color="#fff" strokeWidth={2} />
          <Text style={styles.choiceButtonText}>Photo Logging</Text>
          <Text style={styles.choiceButtonSubtext}>Take or upload a photo</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.choiceButton}
          onPress={handleManualEntry}
        >
          <Edit3 size={48} color="#fff" strokeWidth={2} />
          <Text style={styles.choiceButtonText}>Manual Entry</Text>
          <Text style={styles.choiceButtonSubtext}>Enter macros manually</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  const renderPhotoStep = () => (
    <View style={styles.stepContainer}>
      <Text style={styles.stepTitle}>Log Your Meal</Text>

      {!photoUri ? (
        <View style={styles.photoActions}>
          <TouchableOpacity style={styles.photoButton} onPress={takePhoto}>
            <Camera size={48} color="#fff" strokeWidth={2} />
            <Text style={styles.photoButtonText}>Take Photo</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.photoButton} onPress={pickImage}>
            <Camera size={48} color="#fff" strokeWidth={2} />
            <Text style={styles.photoButtonText}>Upload Photo</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.previewContainer}>
          <Image source={{ uri: photoUri }} style={styles.previewImage} />
          <View style={styles.previewActions}>
            <TouchableOpacity style={styles.retakeButton} onPress={handleRetake}>
              <RefreshCw size={20} color="#fff" strokeWidth={2} />
              <Text style={styles.retakeButtonText}>Retake</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.analyzeButton}
              onPress={handleAnalyzeMeal}
            >
              {!isPremium && <Crown size={16} color="#000" strokeWidth={2} style={{ marginRight: 8 }} />}
              <Text style={styles.analyzeButtonText}>
                Analyze Meal {!isPremium && '(Premium)'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </View>
  );

  const renderMealTypeStep = () => {
    const isForManualEntry = photoUri === '';
    const handleSelect = isForManualEntry ? handleMealTypeSelectForManual : handleMealTypeSelect;

    return (
      <View style={styles.stepContainer}>
        <Text style={styles.stepTitle}>Select Meal Type</Text>
        <View style={styles.mealTypeGrid}>
          <TouchableOpacity
            style={[styles.mealTypeCard, mealType === 'breakfast' && styles.mealTypeCardSelected]}
            onPress={() => handleSelect('breakfast')}
          >
            <Sunrise size={32} color="#fff" strokeWidth={2} />
            <Text style={styles.mealTypeText}>Breakfast</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.mealTypeCard, mealType === 'lunch' && styles.mealTypeCardSelected]}
            onPress={() => handleSelect('lunch')}
          >
            <Sun size={32} color="#fff" strokeWidth={2} />
            <Text style={styles.mealTypeText}>Lunch</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.mealTypeCard, mealType === 'dinner' && styles.mealTypeCardSelected]}
            onPress={() => handleSelect('dinner')}
          >
            <Sunset size={32} color="#fff" strokeWidth={2} />
            <Text style={styles.mealTypeText}>Dinner</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.mealTypeCard, mealType === 'snack' && styles.mealTypeCardSelected]}
            onPress={() => handleSelect('snack')}
          >
            <Cookie size={32} color="#fff" strokeWidth={2} />
            <Text style={styles.mealTypeText}>Snack</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  const renderAnalyzingStep = () => (
    <View style={styles.stepContainer}>
      <ActivityIndicator size="large" color="#fff" style={styles.loader} />
      <Text style={styles.loadingText}>{loadingMessage}</Text>
    </View>
  );

  const renderReviewStep = () => {
    const totals = calculateTotals();

    return (
      <ScrollView style={styles.stepContainer}>
        <Text style={styles.stepTitle}>Review & Edit Nutrition</Text>

        {analysisError && (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>
              Analysis failed - using mock data. Edit the values below to match your meal.
            </Text>
            <Text style={styles.errorSubtext}>
              Check console for detailed error information.
            </Text>
          </View>
        )}

        <View style={styles.totalsCard}>
          <Text style={styles.totalsTitle}>Total Nutrition</Text>
          <View style={styles.totalsGrid}>
            <View style={styles.totalItem}>
              <Text style={styles.totalValue}>{totals.kcal}</Text>
              <Text style={styles.totalLabel}>Calories</Text>
            </View>
            <View style={styles.totalItem}>
              <Text style={styles.totalValue}>{totals.protein}g</Text>
              <Text style={styles.totalLabel}>Protein</Text>
            </View>
            <View style={styles.totalItem}>
              <Text style={styles.totalValue}>{totals.carbs}g</Text>
              <Text style={styles.totalLabel}>Carbs</Text>
            </View>
            <View style={styles.totalItem}>
              <Text style={styles.totalValue}>{totals.fat}g</Text>
              <Text style={styles.totalLabel}>Fat</Text>
            </View>
          </View>
        </View>

        <Text style={styles.itemsTitle}>Food Items</Text>
        {editedItems.map((item, index) => (
          <View key={index} style={styles.itemCard}>
            <TextInput
              style={styles.itemNameInput}
              placeholder="Food name"
              placeholderTextColor="#666"
              value={item.name}
              onChangeText={(value) => updateItem(index, 'name', value)}
            />
            <View style={styles.itemMacros}>
              <View style={styles.macroInput}>
                <Text style={styles.macroLabel}>Cal</Text>
                <TextInput
                  style={styles.macroValue}
                  keyboardType="numeric"
                  value={item.kcal.toString()}
                  onChangeText={(value) => updateItem(index, 'kcal', value)}
                />
              </View>
              <View style={styles.macroInput}>
                <Text style={styles.macroLabel}>P</Text>
                <TextInput
                  style={styles.macroValue}
                  keyboardType="numeric"
                  value={item.protein.toString()}
                  onChangeText={(value) => updateItem(index, 'protein', value)}
                />
              </View>
              <View style={styles.macroInput}>
                <Text style={styles.macroLabel}>C</Text>
                <TextInput
                  style={styles.macroValue}
                  keyboardType="numeric"
                  value={item.carbs.toString()}
                  onChangeText={(value) => updateItem(index, 'carbs', value)}
                />
              </View>
              <View style={styles.macroInput}>
                <Text style={styles.macroLabel}>F</Text>
                <TextInput
                  style={styles.macroValue}
                  keyboardType="numeric"
                  value={item.fat.toString()}
                  onChangeText={(value) => updateItem(index, 'fat', value)}
                />
              </View>
            </View>
            {editedItems.length > 1 && (
              <TouchableOpacity
                style={styles.removeButton}
                onPress={() => removeItem(index)}
              >
                <X size={16} color="#ff4444" strokeWidth={2} />
              </TouchableOpacity>
            )}
          </View>
        ))}

        <TouchableOpacity style={styles.addItemButton} onPress={addItem}>
          <Text style={styles.addItemText}>+ Add Item</Text>
        </TouchableOpacity>

        <View style={styles.reviewActions}>
          <TouchableOpacity
            style={styles.saveButton}
            onPress={handleSave}
            disabled={saving}
          >
            {saving ? (
              <ActivityIndicator color="#000" />
            ) : (
              <Text style={styles.saveButtonText}>Save Meal</Text>
            )}
          </TouchableOpacity>
          <TouchableOpacity style={styles.cancelButton} onPress={handleClose}>
            <Text style={styles.cancelButtonText}>Cancel</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    );
  };

  const renderManualEntryStep = () => (
    <ScrollView style={styles.stepContainer}>
      <Text style={styles.stepTitle}>Enter Macros</Text>
      <Text style={styles.manualSubtitle}>
        Manually log your meal's nutritional information
      </Text>

      <View style={styles.manualInputContainer}>
        <Text style={styles.inputLabel}>Calories</Text>
        <TextInput
          style={styles.manualInput}
          value={manualCalories}
          onChangeText={setManualCalories}
          keyboardType="numeric"
          placeholder="e.g., 500"
          placeholderTextColor="#666"
        />
      </View>

      <View style={styles.manualInputContainer}>
        <Text style={styles.inputLabel}>Protein (g)</Text>
        <TextInput
          style={styles.manualInput}
          value={manualProtein}
          onChangeText={setManualProtein}
          keyboardType="numeric"
          placeholder="e.g., 30"
          placeholderTextColor="#666"
        />
      </View>

      <View style={styles.manualInputContainer}>
        <Text style={styles.inputLabel}>Carbs (g)</Text>
        <TextInput
          style={styles.manualInput}
          value={manualCarbs}
          onChangeText={setManualCarbs}
          keyboardType="numeric"
          placeholder="e.g., 60"
          placeholderTextColor="#666"
        />
      </View>

      <View style={styles.manualInputContainer}>
        <Text style={styles.inputLabel}>Fat (g)</Text>
        <TextInput
          style={styles.manualInput}
          value={manualFat}
          onChangeText={setManualFat}
          keyboardType="numeric"
          placeholder="e.g., 15"
          placeholderTextColor="#666"
        />
      </View>

      <TouchableOpacity
        style={[styles.saveManualButton, saving && styles.saveManualButtonDisabled]}
        onPress={handleSaveManualEntry}
        disabled={saving}
      >
        {saving ? (
          <ActivityIndicator color="#0a0a0a" />
        ) : (
          <Text style={styles.saveManualButtonText}>Save Meal</Text>
        )}
      </TouchableOpacity>
    </ScrollView>
  );

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={handleClose}>
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={handleClose} style={styles.closeButton}>
            <X size={24} color="#fff" strokeWidth={2} />
          </TouchableOpacity>
        </View>

        {step === 'choice' && renderChoiceStep()}
        {step === 'photo' && renderPhotoStep()}
        {step === 'meal-type' && renderMealTypeStep()}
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
  mealTypeGrid: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
  },
  mealTypeCard: {
    width: '47%',
    aspectRatio: 1,
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  mealTypeCardSelected: {
    borderColor: '#4ade80',
    backgroundColor: '#1a3a1a',
  },
  mealTypeText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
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
    marginBottom: 8,
  },
  errorSubtext: {
    color: '#ff8888',
    fontSize: 12,
    fontStyle: 'italic',
  },
  totalsCard: {
    backgroundColor: '#1a1a1a',
    padding: 20,
    borderRadius: 12,
    marginBottom: 24,
  },
  totalsTitle: {
    color: '#888',
    fontSize: 14,
    marginBottom: 16,
  },
  totalsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  totalItem: {
    alignItems: 'center',
  },
  totalValue: {
    color: '#fff',
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  totalLabel: {
    color: '#666',
    fontSize: 12,
  },
  itemsTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  itemCard: {
    backgroundColor: '#1a1a1a',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
  },
  itemNameInput: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
    padding: 8,
    backgroundColor: '#0a0a0a',
    borderRadius: 6,
  },
  itemMacros: {
    flexDirection: 'row',
    gap: 8,
  },
  macroInput: {
    flex: 1,
    alignItems: 'center',
  },
  macroLabel: {
    color: '#666',
    fontSize: 12,
    marginBottom: 4,
  },
  macroValue: {
    color: '#fff',
    fontSize: 16,
    textAlign: 'center',
    padding: 8,
    backgroundColor: '#0a0a0a',
    borderRadius: 6,
    width: '100%',
  },
  removeButton: {
    position: 'absolute',
    top: 8,
    right: 8,
    padding: 8,
  },
  addItemButton: {
    backgroundColor: '#1a1a1a',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 24,
    borderWidth: 2,
    borderColor: '#333',
    borderStyle: 'dashed',
  },
  addItemText: {
    color: '#888',
    fontSize: 16,
    fontWeight: '600',
  },
  reviewActions: {
    gap: 12,
    marginBottom: 40,
  },
  saveButton: {
    backgroundColor: '#4ade80',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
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
  choiceContainer: {
    flex: 1,
    justifyContent: 'center',
    gap: 20,
    paddingHorizontal: 20,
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
  manualSubtitle: {
    fontSize: 16,
    color: '#999',
    marginBottom: 32,
  },
  manualInputContainer: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 8,
  },
  manualInput: {
    backgroundColor: '#1a1a1a',
    borderWidth: 1,
    borderColor: '#333',
    borderRadius: 8,
    paddingVertical: 14,
    paddingHorizontal: 16,
    fontSize: 16,
    color: '#fff',
  },
  saveManualButton: {
    backgroundColor: '#4ade80',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 16,
    marginBottom: 40,
  },
  saveManualButtonDisabled: {
    opacity: 0.6,
  },
  saveManualButtonText: {
    color: '#000',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
