import { useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  FlatList,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

const defaultExercises = [
  {
    id: '1',
    name: 'Morning Stretch',
    description:
      'A gentle full-body stretch routine to wake up your muscles and improve mobility.',
    imageUrl:
      'https://images.unsplash.com/photo-1599901860904-17e6ed7083a0?auto=format&fit=crop&w=900&q=80',
    completed: false,
  },
  {
    id: '2',
    name: 'Push-Up Circuit',
    description:
      'Three sets of push-ups with short rests to build upper body strength.',
    imageUrl:
      'https://images.unsplash.com/photo-1599058917212-d750089bc07e?auto=format&fit=crop&w=900&q=80',
    completed: false,
  },
  {
    id: '3',
    name: 'Evening Jog',
    description:
      'A steady 20-minute jog to boost endurance and clear your mind after work.',
    imageUrl:
      'https://images.unsplash.com/photo-1552674605-db6ffd4facb5?auto=format&fit=crop&w=900&q=80',
    completed: false,
  },
];

const EXERCISES_STORAGE_KEY = 'pulselog_exercises_v1';

function App() {
  return (
    <SafeAreaProvider>
      <StatusBar barStyle="light-content" />
      <AppContent />
    </SafeAreaProvider>
  );
}

function AppContent() {
  const [exercises, setExercises] = useState(defaultExercises);
  const [isHydrated, setIsHydrated] = useState(false);
  const [screen, setScreen] = useState('home');
  const [selectedExerciseId, setSelectedExerciseId] = useState(null);

  const [newName, setNewName] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newImageUrl, setNewImageUrl] = useState('');
  const [formError, setFormError] = useState('');

  const [quote, setQuote] = useState(
    'Discipline is choosing what you want most over what you want now.',
  );
  const [quoteAuthor, setQuoteAuthor] = useState('Unknown');
  const [quoteLoading, setQuoteLoading] = useState(false);
  const [quoteError, setQuoteError] = useState('');

  const selectedExercise = useMemo(
    () =>
      exercises.find(exercise => exercise.id === selectedExerciseId) || null,
    [exercises, selectedExerciseId],
  );

  const completedCount = useMemo(
    () => exercises.filter(exercise => exercise.completed).length,
    [exercises],
  );

  const toggleCompleted = exerciseId => {
    setExercises(currentExercises =>
      currentExercises.map(exercise =>
        exercise.id === exerciseId
          ? { ...exercise, completed: !exercise.completed }
          : exercise,
      ),
    );
  };

  const onOpenExerciseDetail = exerciseId => {
    setSelectedExerciseId(exerciseId);
    setScreen('detail');
  };

  const onAddExercise = () => {
    const normalizedName = newName.trim();
    const normalizedDescription = newDescription.trim();

    if (!normalizedName || !normalizedDescription) {
      setFormError('Please enter both exercise name and description.');
      return;
    }

    const createdExercise = {
      id: `${Date.now()}`,
      name: normalizedName,
      description: normalizedDescription,
      imageUrl:
        newImageUrl.trim() ||
        'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?auto=format&fit=crop&w=900&q=80',
      completed: false,
    };

    setExercises(currentExercises => [createdExercise, ...currentExercises]);
    setNewName('');
    setNewDescription('');
    setNewImageUrl('');
    setFormError('');
    setScreen('home');
  };

  const fetchMotivationalQuote = async () => {
    setQuoteLoading(true);
    setQuoteError('');

    try {
      const response = await fetch('https://zenquotes.io/api/random');
      const data = await response.json();
      const firstQuote = Array.isArray(data) ? data[0] : null;

      if (!firstQuote?.q) {
        throw new Error('Invalid quote payload');
      }

      setQuote(firstQuote.q);
      setQuoteAuthor(firstQuote.a || 'Unknown');
    } catch (_error) {
      setQuoteError('Unable to fetch a quote right now. Please try again.');
    } finally {
      setQuoteLoading(false);
    }
  };

  useEffect(() => {
    let isMounted = true;

    const loadExercises = async () => {
      try {
        const storedExercises = await AsyncStorage.getItem(
          EXERCISES_STORAGE_KEY,
        );

        if (!storedExercises) {
          return;
        }

        const parsedExercises = JSON.parse(storedExercises);

        if (Array.isArray(parsedExercises) && isMounted) {
          setExercises(parsedExercises);
        }
      } catch (_error) {
        // Keep default seed data if cached exercises cannot be read.
      } finally {
        if (isMounted) {
          setIsHydrated(true);
        }
      }
    };

    loadExercises();

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (!isHydrated) {
      return;
    }

    AsyncStorage.setItem(
      EXERCISES_STORAGE_KEY,
      JSON.stringify(exercises),
    ).catch(() => {
      // Best-effort persistence; app remains usable if a write fails.
    });
  }, [exercises, isHydrated]);

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      {screen === 'home' ? (
        <View style={styles.screenWrap}>
          <Text style={styles.title}>PulseLog</Text>
          <Text style={styles.subtitle}>
            Track your daily exercises and celebrate every small win.
          </Text>

          <View style={styles.rowActions}>
            <Pressable
              style={({ pressed }) => [
                styles.actionButton,
                pressed && styles.buttonPressed,
              ]}
              onPress={() => setScreen('add')}
            >
              <Text style={styles.actionButtonText}>Add Exercise</Text>
            </Pressable>

            <Pressable
              style={({ pressed }) => [
                styles.secondaryButton,
                pressed && styles.buttonPressed,
              ]}
              onPress={() => setScreen('quotes')}
            >
              <Text style={styles.secondaryButtonText}>Motivation</Text>
            </Pressable>
          </View>

          <Text style={styles.progressText}>
            Completed: {completedCount}/{exercises.length}
          </Text>

          <FlatList
            data={exercises}
            keyExtractor={item => item.id}
            contentContainerStyle={styles.listContent}
            renderItem={({ item }) => (
              <View style={styles.exerciseCard}>
                <View style={styles.exerciseInfo}>
                  <Text style={styles.exerciseName}>{item.name}</Text>
                  <Text style={styles.exerciseDescription} numberOfLines={2}>
                    {item.description}
                  </Text>
                </View>

                <View style={styles.exerciseActions}>
                  <Pressable
                    style={({ pressed }) => [
                      styles.detailButton,
                      pressed && styles.buttonPressed,
                    ]}
                    onPress={() => onOpenExerciseDetail(item.id)}
                  >
                    <Text style={styles.detailButtonText}>Details</Text>
                  </Pressable>

                  <Pressable
                    style={({ pressed }) => [
                      item.completed ? styles.doneBadge : styles.todoBadge,
                      pressed && styles.buttonPressed,
                    ]}
                    onPress={() => toggleCompleted(item.id)}
                  >
                    <Text style={styles.badgeText}>
                      {item.completed ? 'Completed' : 'Mark Done'}
                    </Text>
                  </Pressable>
                </View>
              </View>
            )}
          />
        </View>
      ) : null}

      {screen === 'detail' && selectedExercise ? (
        <ScrollView
          style={styles.screenWrap}
          contentContainerStyle={styles.detailContent}
        >
          <Pressable
            style={styles.backButtonWrap}
            onPress={() => setScreen('home')}
          >
            <Text style={styles.backText}>Back to Home</Text>
          </Pressable>

          <Text style={styles.detailTitle}>{selectedExercise.name}</Text>

          <Image
            source={{ uri: selectedExercise.imageUrl }}
            style={styles.detailImage}
          />

          <Text style={styles.detailDescription}>
            {selectedExercise.description}
          </Text>

          <Pressable
            style={({ pressed }) => [
              selectedExercise.completed
                ? styles.doneBadgeLarge
                : styles.todoBadgeLarge,
              pressed && styles.buttonPressed,
            ]}
            onPress={() => toggleCompleted(selectedExercise.id)}
          >
            <Text style={styles.badgeText}>
              {selectedExercise.completed
                ? 'Completed Today'
                : 'Mark as Completed'}
            </Text>
          </Pressable>
        </ScrollView>
      ) : null}

      {screen === 'add' ? (
        <KeyboardAvoidingView
          style={styles.screenWrap}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView contentContainerStyle={styles.formContent}>
            <Pressable
              style={styles.backButtonWrap}
              onPress={() => setScreen('home')}
            >
              <Text style={styles.backText}>Back to Home</Text>
            </Pressable>

            <Text style={styles.detailTitle}>Add Exercise</Text>

            <TextInput
              value={newName}
              onChangeText={setNewName}
              style={styles.input}
              placeholder="Exercise name"
              placeholderTextColor="#8d98b5"
            />

            <TextInput
              value={newDescription}
              onChangeText={setNewDescription}
              style={[styles.input, styles.multilineInput]}
              placeholder="Short description"
              placeholderTextColor="#8d98b5"
              multiline
            />

            <TextInput
              value={newImageUrl}
              onChangeText={setNewImageUrl}
              style={styles.input}
              placeholder="Image URL (optional)"
              placeholderTextColor="#8d98b5"
              autoCapitalize="none"
            />

            {formError ? (
              <Text style={styles.errorText}>{formError}</Text>
            ) : null}

            <Pressable
              style={({ pressed }) => [
                styles.actionButton,
                styles.fullWidthButton,
                pressed && styles.buttonPressed,
              ]}
              onPress={onAddExercise}
            >
              <Text style={styles.actionButtonText}>Save Exercise</Text>
            </Pressable>
          </ScrollView>
        </KeyboardAvoidingView>
      ) : null}

      {screen === 'quotes' ? (
        <View style={styles.screenWrap}>
          <Pressable
            style={styles.backButtonWrap}
            onPress={() => setScreen('home')}
          >
            <Text style={styles.backText}>Back to Home</Text>
          </Pressable>

          <Text style={styles.detailTitle}>Motivation Corner</Text>

          <View style={styles.quoteCard}>
            <Text style={styles.quoteText}>"{quote}"</Text>
            <Text style={styles.quoteAuthor}>- {quoteAuthor}</Text>
          </View>

          {quoteError ? (
            <Text style={styles.errorText}>{quoteError}</Text>
          ) : null}

          <Pressable
            style={({ pressed }) => [
              styles.secondaryButton,
              styles.fullWidthButton,
              pressed && styles.buttonPressed,
              { marginVertical: 14 },
            ]}
            onPress={fetchMotivationalQuote}
            disabled={quoteLoading}
          >
            <Text style={styles.secondaryButtonText}>
              {quoteLoading ? 'Loading...' : 'Get New Quote'}
            </Text>
          </Pressable>
        </View>
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#040b1f',
  },
  screenWrap: {
    flex: 1,
    paddingHorizontal: 18,
    paddingTop: 16,
  },
  title: {
    fontSize: 34,
    fontWeight: '800',
    color: '#f3f6ff',
    letterSpacing: 0.5,
    textShadowColor: '#9ea8be66',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  subtitle: {
    marginTop: 8,
    fontSize: 15,
    color: '#b9c5df',
    lineHeight: 22,
  },
  rowActions: {
    marginTop: 16,
    flexDirection: 'row',
    gap: 10,
  },
  actionButton: {
    backgroundColor: '#d3a94f',
    paddingVertical: 11,
    paddingHorizontal: 15,
    borderRadius: 12,
  },
  secondaryButton: {
    backgroundColor: '#5e6e8d',
    paddingVertical: 11,
    paddingHorizontal: 15,
    borderRadius: 12,
  },
  actionButtonText: {
    color: '#1d2233',
    fontWeight: '700',
  },
  secondaryButtonText: {
    color: '#f3f6ff',
    fontWeight: '700',
  },
  buttonPressed: {
    opacity: 0.82,
  },
  progressText: {
    marginTop: 14,
    marginBottom: 8,
    fontWeight: '700',
    color: '#d8b460',
  },
  listContent: {
    paddingBottom: 24,
  },
  exerciseCard: {
    borderRadius: 14,
    backgroundColor: '#111a36',
    padding: 14,
    marginVertical: 7,
    borderWidth: 1,
    borderColor: '#66708e',
  },
  exerciseInfo: {
    marginBottom: 12,
  },
  exerciseName: {
    fontSize: 18,
    fontWeight: '700',
    color: '#edf1ff',
  },
  exerciseDescription: {
    marginTop: 6,
    color: '#b6c0d8',
    lineHeight: 20,
  },
  exerciseActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  detailButton: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: '#9ea8be',
  },
  detailButtonText: {
    color: '#1a2133',
    fontWeight: '700',
  },
  todoBadge: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: '#d3a94f',
  },
  doneBadge: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: '#6f7e9d',
  },
  badgeText: {
    color: '#f8faff',
    fontWeight: '700',
  },
  backButtonWrap: {
    alignSelf: 'flex-start',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#8d97af',
    backgroundColor: '#101936',
    paddingVertical: 7,
    paddingHorizontal: 12,
    marginBottom: 10,
  },
  backText: {
    color: '#eff2ff',
    fontWeight: '700',
  },
  detailContent: {
    paddingBottom: 24,
  },
  detailTitle: {
    fontSize: 28,
    color: '#f3f6ff',
    fontWeight: '800',
    marginBottom: 12,
  },
  detailImage: {
    width: '100%',
    height: 220,
    borderRadius: 16,
    marginBottom: 14,
  },
  detailDescription: {
    color: '#c3ccdf',
    fontSize: 16,
    lineHeight: 24,
    marginBottom: 18,
  },
  todoBadgeLarge: {
    backgroundColor: '#d3a94f',
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  doneBadgeLarge: {
    backgroundColor: '#6f7e9d',
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  formContent: {
    paddingBottom: 22,
  },
  input: {
    backgroundColor: '#101936',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#6a7591',
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 10,
    color: '#f2f5ff',
  },
  multilineInput: {
    minHeight: 110,
    textAlignVertical: 'top',
  },
  errorText: {
    color: '#f08f8f',
    marginBottom: 12,
    fontWeight: '600',
  },
  fullWidthButton: {
    alignItems: 'center',
  },
  quoteCard: {
    marginTop: 10,
    borderRadius: 16,
    backgroundColor: '#111a36',
    borderColor: '#66708e',
    borderWidth: 1,
    padding: 18,
  },
  quoteText: {
    fontSize: 19,
    lineHeight: 28,
    color: '#e9eeff',
    fontWeight: '600',
  },
  quoteAuthor: {
    marginTop: 10,
    color: '#d0ad5b',
    fontWeight: '700',
  },
});

export default App;
