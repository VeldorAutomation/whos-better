import { useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Image,
  Alert,
} from 'react-native';
import { X, Search, Star, Utensils, Store, Book, Plus } from 'lucide-react-native';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { usePreferences } from '@/contexts/PreferencesContext';
import { getTheme } from '@/lib/theme';

type TabType = 'favorites' | 'templates' | 'restaurants' | 'recipes';

interface QuickAddModalProps {
  visible: boolean;
  onClose: () => void;
  preselectedMealType?: 'breakfast' | 'lunch' | 'dinner' | 'snack';
  onAdd: (data: {
    mealType: string;
    name: string;
    macros: any;
    photoUrl?: string;
  }) => void;
}

interface Item {
  id: string;
  name: string;
  macros: any;
  photo_url?: string;
  category?: string;
  restaurant_name?: string;
  item_name?: string;
  description?: string;
}

export default function QuickAddModal({
  visible,
  onClose,
  preselectedMealType,
  onAdd,
}: QuickAddModalProps) {
  const { user } = useAuth();
  const { preferences } = usePreferences();
  const theme = getTheme(preferences.theme);

  const [activeTab, setActiveTab] = useState<TabType>('favorites');
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [mealType, setMealType] = useState<string>(
    preselectedMealType || 'breakfast'
  );

  useEffect(() => {
    if (visible) {
      loadItems();
    }
  }, [visible, activeTab]);

  const loadItems = async () => {
    if (!user) return;

    try {
      setLoading(true);

      let data: any[] = [];

      switch (activeTab) {
        case 'favorites':
          const { data: favData, error: favError } = await supabase
            .from('favorite_meals')
            .select('*')
            .eq('user_id', user.id)
            .order('created_at', { ascending: false });

          if (favError) throw favError;
          data = favData || [];
          break;

        case 'templates':
          const { data: templateData, error: templateError } = await supabase
            .from('meal_templates')
            .select('*')
            .eq('is_public', true);

          if (templateError) throw templateError;
          data = templateData || [];
          break;

        case 'restaurants':
          const { data: restaurantData, error: restaurantError } = await supabase
            .from('restaurant_items')
            .select('*')
            .order('restaurant_name', { ascending: true });

          if (restaurantError) throw restaurantError;
          data = restaurantData || [];
          break;

        case 'recipes':
          const { data: recipeData, error: recipeError } = await supabase
            .from('recipes')
            .select('*')
            .or(`user_id.eq.${user.id},is_public.eq.true`)
            .order('created_at', { ascending: false });

          if (recipeError) throw recipeError;
          data = recipeData?.map((r) => ({
            ...r,
            macros: r.total_macros,
          })) || [];
          break;
      }

      setItems(data);
    } catch (error) {
      console.error('Error loading items:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAdd = (item: Item) => {
    const name =
      activeTab === 'restaurants'
        ? `${item.restaurant_name} - ${item.item_name}`
        : item.name;

    onAdd({
      mealType,
      name,
      macros: item.macros,
      photoUrl: item.photo_url,
    });

    onClose();
  };

  const filteredItems = items.filter((item) => {
    const query = searchQuery.toLowerCase();
    if (activeTab === 'restaurants') {
      return (
        item.restaurant_name?.toLowerCase().includes(query) ||
        item.item_name?.toLowerCase().includes(query)
      );
    }
    return item.name?.toLowerCase().includes(query);
  });

  const tabs = [
    { key: 'favorites' as TabType, label: 'Favorites', icon: Star },
    { key: 'templates' as TabType, label: 'Templates', icon: Utensils },
    { key: 'restaurants' as TabType, label: 'Restaurants', icon: Store },
    { key: 'recipes' as TabType, label: 'Recipes', icon: Book },
  ];

  const mealTypes = [
    { value: 'breakfast', label: 'Breakfast' },
    { value: 'lunch', label: 'Lunch' },
    { value: 'dinner', label: 'Dinner' },
    { value: 'snack', label: 'Snack' },
  ];

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
      <View style={[styles.container, { backgroundColor: theme.background }]}>
        <View style={[styles.header, { borderBottomColor: theme.border }]}>
          <Text style={[styles.title, { color: theme.text }]}>Quick Add</Text>
          <TouchableOpacity onPress={onClose}>
            <X size={24} color={theme.text} strokeWidth={2} />
          </TouchableOpacity>
        </View>

        <View style={styles.tabContainer}>
          {tabs.map((tab) => (
            <TouchableOpacity
              key={tab.key}
              style={[
                styles.tab,
                activeTab === tab.key && {
                  borderBottomColor: theme.success,
                  borderBottomWidth: 2,
                },
              ]}
              onPress={() => setActiveTab(tab.key)}
            >
              <tab.icon
                size={18}
                color={activeTab === tab.key ? theme.success : theme.textSecondary}
                strokeWidth={2}
              />
              <Text
                style={[
                  styles.tabText,
                  {
                    color:
                      activeTab === tab.key ? theme.success : theme.textSecondary,
                  },
                ]}
              >
                {tab.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.mealTypeContainer}>
          {mealTypes.map((mt) => (
            <TouchableOpacity
              key={mt.value}
              style={[
                styles.mealTypeButton,
                {
                  backgroundColor:
                    mealType === mt.value ? theme.success : theme.backgroundSecondary,
                },
              ]}
              onPress={() => setMealType(mt.value)}
            >
              <Text
                style={[
                  styles.mealTypeText,
                  {
                    color: mealType === mt.value ? '#000' : theme.text,
                  },
                ]}
              >
                {mt.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={[styles.searchContainer, { backgroundColor: theme.backgroundSecondary }]}>
          <Search size={20} color={theme.textSecondary} strokeWidth={2} />
          <TextInput
            style={[styles.searchInput, { color: theme.text }]}
            placeholder="Search..."
            placeholderTextColor={theme.textSecondary}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>

        <ScrollView style={styles.content}>
          {loading ? (
            <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
              Loading...
            </Text>
          ) : filteredItems.length === 0 ? (
            <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
              {activeTab === 'favorites'
                ? 'No favorites yet. Save meals from the detail view.'
                : `No ${activeTab} found`}
            </Text>
          ) : (
            filteredItems.map((item) => (
              <TouchableOpacity
                key={item.id}
                style={[styles.item, { backgroundColor: theme.backgroundSecondary }]}
                onPress={() => handleAdd(item)}
              >
                {item.photo_url && (
                  <Image source={{ uri: item.photo_url }} style={styles.itemImage} />
                )}
                <View style={styles.itemContent}>
                  <Text style={[styles.itemName, { color: theme.text }]}>
                    {activeTab === 'restaurants'
                      ? `${item.restaurant_name} - ${item.item_name}`
                      : item.name}
                  </Text>
                  {item.description && (
                    <Text
                      style={[styles.itemDescription, { color: theme.textSecondary }]}
                      numberOfLines={1}
                    >
                      {item.description}
                    </Text>
                  )}
                  <View style={styles.macrosRow}>
                    <Text style={[styles.macroText, { color: theme.textSecondary }]}>
                      {Math.round(item.macros.kcal)} cal
                    </Text>
                    <Text style={[styles.macroText, { color: theme.textSecondary }]}>
                      P: {Math.round(item.macros.protein)}g
                    </Text>
                    <Text style={[styles.macroText, { color: theme.textSecondary }]}>
                      C: {Math.round(item.macros.carbs)}g
                    </Text>
                    <Text style={[styles.macroText, { color: theme.textSecondary }]}>
                      F: {Math.round(item.macros.fat)}g
                    </Text>
                  </View>
                </View>
                <Plus size={24} color={theme.success} strokeWidth={2} />
              </TouchableOpacity>
            ))
          )}
        </ScrollView>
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
  tabContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingTop: 12,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingBottom: 12,
  },
  tabText: {
    fontSize: 12,
    fontWeight: '600',
  },
  mealTypeContainer: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  mealTypeButton: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  mealTypeText: {
    fontSize: 12,
    fontWeight: '600',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 20,
    marginBottom: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 8,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
  },
  emptyText: {
    textAlign: 'center',
    fontSize: 14,
    marginTop: 40,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    marginBottom: 8,
    gap: 12,
  },
  itemImage: {
    width: 60,
    height: 60,
    borderRadius: 8,
  },
  itemContent: {
    flex: 1,
  },
  itemName: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 4,
  },
  itemDescription: {
    fontSize: 12,
    marginBottom: 4,
  },
  macrosRow: {
    flexDirection: 'row',
    gap: 12,
  },
  macroText: {
    fontSize: 11,
  },
});
