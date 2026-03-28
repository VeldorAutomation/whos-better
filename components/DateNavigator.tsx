import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { ChevronLeft, ChevronRight, Calendar } from 'lucide-react-native';
import { usePreferences } from '@/contexts/PreferencesContext';
import { getTheme } from '@/lib/theme';

interface DateNavigatorProps {
  selectedDate: Date;
  onDateChange: (date: Date) => void;
  onCalendarPress?: () => void;
}

export default function DateNavigator({
  selectedDate,
  onDateChange,
  onCalendarPress,
}: DateNavigatorProps) {
  const { preferences } = usePreferences();
  const theme = getTheme(preferences.theme);

  const handlePrevDay = () => {
    const newDate = new Date(selectedDate);
    newDate.setDate(newDate.getDate() - 1);
    onDateChange(newDate);
  };

  const handleNextDay = () => {
    const newDate = new Date(selectedDate);
    newDate.setDate(newDate.getDate() + 1);
    onDateChange(newDate);
  };

  const isToday = () => {
    const today = new Date();
    return (
      selectedDate.getDate() === today.getDate() &&
      selectedDate.getMonth() === today.getMonth() &&
      selectedDate.getFullYear() === today.getFullYear()
    );
  };

  const formatDate = () => {
    if (isToday()) return 'Today';

    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    if (
      selectedDate.getDate() === yesterday.getDate() &&
      selectedDate.getMonth() === yesterday.getMonth() &&
      selectedDate.getFullYear() === yesterday.getFullYear()
    ) {
      return 'Yesterday';
    }

    const options: Intl.DateTimeFormatOptions = {
      month: 'short',
      day: 'numeric',
      year:
        selectedDate.getFullYear() !== new Date().getFullYear()
          ? 'numeric'
          : undefined,
    };
    return selectedDate.toLocaleDateString('en-US', options);
  };

  const isFutureDate = () => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const selected = new Date(selectedDate);
    selected.setHours(0, 0, 0, 0);
    return selected > today;
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.backgroundSecondary }]}>
      <TouchableOpacity
        style={styles.navButton}
        onPress={handlePrevDay}
      >
        <ChevronLeft size={24} color={theme.text} strokeWidth={2} />
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.dateButton}
        onPress={onCalendarPress}
      >
        <Text style={[styles.dateText, { color: theme.text }]}>
          {formatDate()}
        </Text>
        {onCalendarPress && (
          <Calendar size={16} color={theme.textSecondary} strokeWidth={2} />
        )}
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.navButton, isFutureDate() && styles.disabledButton]}
        onPress={handleNextDay}
        disabled={isFutureDate()}
      >
        <ChevronRight
          size={24}
          color={isFutureDate() ? theme.border : theme.text}
          strokeWidth={2}
        />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
  },
  navButton: {
    padding: 4,
  },
  disabledButton: {
    opacity: 0.3,
  },
  dateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  dateText: {
    fontSize: 16,
    fontWeight: 'bold',
  },
});
