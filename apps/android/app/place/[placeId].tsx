import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import {
  QUIETNESS_LEVELS,
  type Place,
  type QuietnessLevel,
  type QuietnessReport,
  type QuietnessSummary,
  type TimePeriod,
} from '@quitehours/shared';
import { useMobile } from '@/context/MobileContext';
import { mobileApiClient, resolveMobileAssetUrl } from '@/lib/api';

export default function PlaceDetailsScreen() {
  const { placeId } = useLocalSearchParams<{ placeId: string }>();
  const decodedId = decodeURIComponent(placeId ?? '');
  const { user, palette, location } = useMobile();

  const [place, setPlace] = useState<Place | null>(null);
  const [summary, setSummary] = useState<QuietnessSummary | null>(null);
  const [reports, setReports] = useState<QuietnessReport[]>([]);
  const [loading, setLoading] = useState(true);

  const [quietnessLevel, setQuietnessLevel] =
    useState<QuietnessLevel>('peaceful');
  const [timePeriod, setTimePeriod] = useState<TimePeriod>('morning');
  const [reportText, setReportText] = useState('');

  useEffect(() => {
    Promise.all([
      mobileApiClient.getPlaceDetails(decodedId, location.lat, location.lng),
      mobileApiClient.getQuietnessReports(decodedId),
    ])
      .then(([detailsRes, quietRes]) => {
        setPlace(detailsRes.place);
        setSummary(quietRes.summary);
        setReports(quietRes.reports);
      })
      .finally(() => setLoading(false));
  }, [decodedId, location.lat, location.lng]);

  async function handleSaveFavourite() {
    if (!user) {
      Alert.alert('Sign in required', 'Please sign in from the Profile tab.');
      return;
    }
    if (!place) return;
    await mobileApiClient.addFavourite({
      googlePlaceId: place.googlePlaceId,
      placeName: place.name,
      placeAddress: place.formattedAddress,
      category: place.category,
      photoUrl: place.photos[0]?.url ?? null,
      googleMapsUri: place.googleMapsUri,
    });
    Alert.alert('Saved', `${place.name} was added to your Saved places.`);
  }

  async function handleSubmitReport() {
    if (!user) {
      Alert.alert('Sign in required', 'Please sign in to submit a report.');
      return;
    }
    if (reportText.trim().length < 5) {
      Alert.alert('Too short', 'Please write at least 5 characters.');
      return;
    }

    const res = await mobileApiClient.submitQuietnessReport({
      googlePlaceId: decodedId,
      placeName: place?.name,
      placeAddress: place?.formattedAddress,
      quietnessLevel,
      activityType: 'studying',
      timePeriod,
      reportText: reportText.trim(),
    });
    setReports((prev) => [res.report, ...prev]);
    setSummary(res.summary);
    setReportText('');
    Alert.alert('Submitted', 'Thank you for sharing your quietness report!');
  }

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: palette.cream }]}>
        <ActivityIndicator size="large" color={palette.forest} />
      </View>
    );
  }

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: palette.cream }]}
      contentContainerStyle={styles.content}
    >
      {place ? (
        <>
          {place.photos[0] ? (
            <Image
              source={{ uri: resolveMobileAssetUrl(place.photos[0].url) }}
              style={styles.heroPhoto}
            />
          ) : (
            <View
              style={[
                styles.photoPlaceholder,
                { backgroundColor: palette.surfaceMuted },
              ]}
            >
              <Text style={{ color: palette.textSecondary }}>
                Photo unavailable
              </Text>
            </View>
          )}

          <Text style={[styles.title, { color: palette.textPrimary }]}>
            {place.name}
          </Text>
          <Text style={{ color: palette.textSecondary, fontSize: 13 }}>
            {place.formattedAddress}
          </Text>

          <View style={styles.actionsRow}>
            <TouchableOpacity
              onPress={() => Linking.openURL(place.directionsUrl)}
              style={[styles.primaryBtn, { backgroundColor: palette.forest }]}
            >
              <Text style={{ color: '#FFFFFF', fontWeight: '700' }}>
                Directions
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={handleSaveFavourite}
              style={[styles.secondaryBtn, { borderColor: palette.forest }]}
            >
              <Text style={{ color: palette.forest, fontWeight: '700' }}>
                Save
              </Text>
            </TouchableOpacity>
          </View>
        </>
      ) : (
        <View
          style={[
            styles.card,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          <Text style={{ color: palette.textSecondary, fontSize: 13 }}>
            Live Google Place details are unavailable until billing is enabled.
            Community quietness reports below remain active.
          </Text>
        </View>
      )}

      <View
        style={[
          styles.card,
          { backgroundColor: palette.surface, borderColor: palette.border },
        ]}
      >
        <Text style={[styles.sectionTitle, { color: palette.forest }]}>
          Community Quietness
        </Text>
        <Text style={{ color: palette.textSecondary, fontSize: 12 }}>
          Community feedback — not real-time decibel measurements.
        </Text>
        {summary?.level ? (
          <Text style={{ color: palette.textPrimary, fontWeight: '700' }}>
            {QUIETNESS_LEVELS[summary.level].label} ({summary.reportCount} reports,{' '}
            {summary.confidence} confidence)
          </Text>
        ) : (
          <Text style={{ color: palette.textSecondary, fontSize: 12 }}>
            No reports yet for this place.
          </Text>
        )}

        <View style={styles.chipRow}>
          {Object.values(QUIETNESS_LEVELS).map((q) => (
            <TouchableOpacity
              key={q.level}
              onPress={() => setQuietnessLevel(q.level)}
              style={[
                styles.chip,
                {
                  backgroundColor:
                    quietnessLevel === q.level ? palette.forest : palette.cream,
                  borderColor: palette.border,
                },
              ]}
            >
              <Text
                style={{
                  color: quietnessLevel === q.level ? '#FFFFFF' : palette.textPrimary,
                  fontSize: 11,
                }}
              >
                {q.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.chipRow}>
          {(['morning', 'afternoon', 'evening', 'night'] as TimePeriod[]).map(
            (p) => (
              <TouchableOpacity
                key={p}
                onPress={() => setTimePeriod(p)}
                style={[
                  styles.chip,
                  {
                    backgroundColor:
                      timePeriod === p ? palette.sage : palette.cream,
                    borderColor: palette.border,
                  },
                ]}
              >
                <Text
                  style={{
                    color: timePeriod === p ? '#FFFFFF' : palette.textPrimary,
                    fontSize: 11,
                    textTransform: 'capitalize',
                  }}
                >
                  {p}
                </Text>
              </TouchableOpacity>
            )
          )}
        </View>

        <TextInput
          value={reportText}
          onChangeText={setReportText}
          placeholder="Share how quiet it was..."
          placeholderTextColor={palette.textSecondary}
          multiline
          style={[
            styles.input,
            { borderColor: palette.border, color: palette.textPrimary },
          ]}
        />

        <TouchableOpacity
          onPress={handleSubmitReport}
          style={[styles.primaryBtn, { backgroundColor: palette.forest }]}
        >
          <Text style={{ color: '#FFFFFF', fontWeight: '700' }}>
            Submit Quietness Report
          </Text>
        </TouchableOpacity>

        {reports.map((r) => (
          <View
            key={r.id}
            style={{
              borderTopWidth: 1,
              borderTopColor: palette.border,
              paddingTop: 8,
              marginTop: 4,
            }}
          >
            <Text style={{ color: palette.forest, fontSize: 12, fontWeight: '700' }}>
              {QUIETNESS_LEVELS[r.quietnessLevel].label} · {r.timePeriod}
            </Text>
            <Text style={{ color: palette.textPrimary, fontSize: 13 }}>
              {r.reportText}
            </Text>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 16, gap: 12, paddingBottom: 32 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  heroPhoto: { width: '100%', height: 210, borderRadius: 16 },
  photoPlaceholder: {
    width: '100%',
    height: 180,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { fontSize: 22, fontWeight: '700' },
  actionsRow: { flexDirection: 'row', gap: 10 },
  primaryBtn: {
    flex: 1,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  secondaryBtn: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  card: { borderRadius: 16, borderWidth: 1, padding: 14, gap: 10 },
  sectionTitle: { fontSize: 16, fontWeight: '700' },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
    minHeight: 70,
    textAlignVertical: 'top',
  },
});
