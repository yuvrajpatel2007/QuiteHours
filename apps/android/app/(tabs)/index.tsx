import { useEffect, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  ACTIVITIES,
  BRAND_TAGLINE,
  PLACE_CATEGORIES,
  QUIETNESS_LEVELS,
  type ActivityType,
  type PlaceCategory,
  type ProviderStatus,
  type QuietnessLevel,
} from '@quitehours/shared';
import { useMobile } from '@/context/MobileContext';
import { mobileApiClient } from '@/lib/api';

export default function HomeScreen() {
  const router = useRouter();
  const {
    palette,
    location,
    locationError,
    requestAndroidLocation,
    setManualCity,
  } = useMobile();

  const [query, setQuery] = useState('');
  const [cityInput, setCityInput] = useState('');
  const [selectedQuietness, setSelectedQuietness] =
    useState<QuietnessLevel>('peaceful');
  const [selectedActivity, setSelectedActivity] = useState<ActivityType | ''>('');
  const [selectedCategory, setSelectedCategory] = useState<PlaceCategory | ''>('');
  const [providerStatus, setProviderStatus] = useState<ProviderStatus | null>(null);

  useEffect(() => {
    mobileApiClient
      .getProviderStatus()
      .then(setProviderStatus)
      .catch(() => setProviderStatus(null));
  }, []);

  function handleSearch() {
    router.push({
      pathname: '/(tabs)/explore',
      params: {
        query: query.trim(),
        quietness: selectedQuietness,
        activity: selectedActivity,
        category: selectedCategory,
        city: location.city ?? '',
      },
    });
  }

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: palette.cream }]}
      contentContainerStyle={styles.content}
    >
      <View
        style={[
          styles.card,
          { backgroundColor: palette.surface, borderColor: palette.border },
        ]}
      >
        <Text style={[styles.brandTitle, { color: palette.forest }]}>
          QuiteHours
        </Text>
        <Text style={[styles.tagline, { color: palette.textPrimary }]}>
          {BRAND_TAGLINE}
        </Text>

        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder='Try: "Peaceful cafe for studying"'
          placeholderTextColor={palette.textSecondary}
          style={[
            styles.input,
            {
              backgroundColor: palette.cream,
              borderColor: palette.border,
              color: palette.textPrimary,
            },
          ]}
        />

        <View style={styles.row}>
          <TouchableOpacity
            onPress={requestAndroidLocation}
            style={[styles.secondaryBtn, { borderColor: palette.forest }]}
          >
            <Text style={{ color: palette.forest, fontWeight: '600', fontSize: 12 }}>
              Use Current Location
            </Text>
          </TouchableOpacity>
          <Text style={{ color: palette.textSecondary, fontSize: 12 }}>
            Active: {location.label}
          </Text>
        </View>

        <View style={styles.row}>
          <TextInput
            value={cityInput}
            onChangeText={setCityInput}
            onSubmitEditing={() => setManualCity(cityInput)}
            placeholder="Or enter a city manually"
            placeholderTextColor={palette.textSecondary}
            style={[
              styles.input,
              {
                flex: 1,
                marginTop: 0,
                backgroundColor: palette.cream,
                borderColor: palette.border,
                color: palette.textPrimary,
              },
            ]}
          />
          <TouchableOpacity
            onPress={() => setManualCity(cityInput)}
            style={[styles.smallBtn, { backgroundColor: palette.forest }]}
          >
            <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '600' }}>
              Set
            </Text>
          </TouchableOpacity>
        </View>

        {locationError ? (
          <Text style={{ color: palette.danger, fontSize: 12, marginTop: 6 }}>
            {locationError}
          </Text>
        ) : null}

        <TouchableOpacity
          onPress={handleSearch}
          style={[styles.primaryBtn, { backgroundColor: palette.forest }]}
        >
          <Text style={styles.primaryBtnText}>Discover Places</Text>
        </TouchableOpacity>
      </View>

      {providerStatus && !providerStatus.places.available ? (
        <View
          style={[
            styles.banner,
            { backgroundColor: '#FAF3E8', borderColor: '#B07D4F' },
          ]}
        >
          <Text style={{ fontWeight: '700', color: '#5C3D1E', fontSize: 13 }}>
            Live Place Discovery Setup Required
          </Text>
          <Text style={{ color: '#5C3D1E', fontSize: 12, marginTop: 4 }}>
            {providerStatus.places.message}
          </Text>
        </View>
      ) : null}

      <Text style={[styles.sectionTitle, { color: palette.textPrimary }]}>
        Quietness Preference
      </Text>
      <View style={styles.chipGrid}>
        {Object.values(QUIETNESS_LEVELS).map((q) => {
          const active = selectedQuietness === q.level;
          return (
            <TouchableOpacity
              key={q.level}
              onPress={() => setSelectedQuietness(q.level)}
              style={[
                styles.chip,
                {
                  backgroundColor: active ? palette.forest : palette.surface,
                  borderColor: active ? palette.forest : palette.border,
                },
              ]}
            >
              <Text
                style={{
                  color: active ? '#FFFFFF' : palette.textPrimary,
                  fontSize: 12,
                  fontWeight: '600',
                }}
              >
                {q.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <Text style={[styles.sectionTitle, { color: palette.textPrimary }]}>
        Activity Purpose
      </Text>
      <View style={styles.chipGrid}>
        {Object.values(ACTIVITIES).map((act) => {
          const active = selectedActivity === act.id;
          return (
            <TouchableOpacity
              key={act.id}
              onPress={() => setSelectedActivity(active ? '' : act.id)}
              style={[
                styles.chip,
                {
                  backgroundColor: active ? palette.forest : palette.surface,
                  borderColor: active ? palette.forest : palette.border,
                },
              ]}
            >
              <Text
                style={{
                  color: active ? '#FFFFFF' : palette.textPrimary,
                  fontSize: 12,
                }}
              >
                {act.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <Text style={[styles.sectionTitle, { color: palette.textPrimary }]}>
        Categories
      </Text>
      <View style={styles.chipGrid}>
        {PLACE_CATEGORIES.map((cat) => {
          const active = selectedCategory === cat.id;
          return (
            <TouchableOpacity
              key={cat.id}
              onPress={() => setSelectedCategory(active ? '' : cat.id)}
              style={[
                styles.chip,
                {
                  backgroundColor: active ? palette.forest : palette.surface,
                  borderColor: active ? palette.forest : palette.border,
                },
              ]}
            >
              <Text
                style={{
                  color: active ? '#FFFFFF' : palette.textPrimary,
                  fontSize: 12,
                }}
              >
                {cat.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 16, gap: 16, paddingBottom: 32 },
  card: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 18,
    gap: 10,
  },
  brandTitle: { fontSize: 14, fontWeight: '700' },
  tagline: { fontSize: 20, fontWeight: '700', lineHeight: 26 },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    marginTop: 4,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  secondaryBtn: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  smallBtn: {
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  primaryBtn: {
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
    marginTop: 4,
  },
  primaryBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },
  banner: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
  },
  sectionTitle: { fontSize: 15, fontWeight: '700', marginTop: 4 },
  chipGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
});
