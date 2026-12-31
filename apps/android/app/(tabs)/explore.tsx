import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  formatDistance,
  QUIETNESS_LEVELS,
  type Place,
  type PlaceCategory,
  type ProviderStatus,
  type QuietnessLevel,
} from '@quitehours/shared';
import { useMobile } from '@/context/MobileContext';
import { mobileApiClient, resolveMobileAssetUrl } from '@/lib/api';

export default function ExploreScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    query?: string;
    quietness?: QuietnessLevel;
    category?: PlaceCategory;
    city?: string;
  }>();
  const { palette, location } = useMobile();

  const [query, setQuery] = useState(params.query ?? '');
  const [places, setPlaces] = useState<Place[]>([]);
  const [providerStatus, setProviderStatus] =
    useState<ProviderStatus['places'] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function runSearch() {
    setLoading(true);
    setError(null);
    try {
      const res = await mobileApiClient.searchPlaces({
        query: query.trim() || undefined,
        category: params.category || undefined,
        quietness: params.quietness || undefined,
        city: params.city || location.city || undefined,
        lat: location.lat,
        lng: location.lng,
      });
      setPlaces(res.places);
      setProviderStatus(res.providerStatus);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Search failed.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    runSearch();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.query, params.category, params.quietness, params.city]);

  return (
    <View style={[styles.container, { backgroundColor: palette.cream }]}>
      <View
        style={[
          styles.searchBar,
          { backgroundColor: palette.surface, borderColor: palette.border },
        ]}
      >
        <TextInput
          value={query}
          onChangeText={setQuery}
          onSubmitEditing={runSearch}
          placeholder="Search places..."
          placeholderTextColor={palette.textSecondary}
          style={[styles.input, { color: palette.textPrimary }]}
        />
        <TouchableOpacity
          onPress={runSearch}
          style={[styles.searchBtn, { backgroundColor: palette.forest }]}
        >
          <Text style={{ color: '#FFFFFF', fontWeight: '600', fontSize: 13 }}>
            Go
          </Text>
        </TouchableOpacity>
      </View>

      {providerStatus && !providerStatus.available ? (
        <View style={styles.banner}>
          <Text style={{ fontWeight: '700', color: '#5C3D1E', fontSize: 13 }}>
            Live Places Unavailable ({providerStatus.status})
          </Text>
          <Text style={{ color: '#5C3D1E', fontSize: 12, marginTop: 2 }}>
            {providerStatus.message}
          </Text>
        </View>
      ) : null}

      {error ? (
        <Text style={{ color: palette.danger, paddingHorizontal: 16 }}>{error}</Text>
      ) : null}

      {loading ? (
        <ActivityIndicator
          size="large"
          color={palette.forest}
          style={{ marginTop: 32 }}
        />
      ) : (
        <FlatList
          data={places}
          keyExtractor={(item) => item.googlePlaceId}
          contentContainerStyle={{ padding: 16, gap: 14 }}
          ListEmptyComponent={
            <Text
              style={{
                textAlign: 'center',
                color: palette.textSecondary,
                marginTop: 32,
              }}
            >
              No places found. Enter a query or city to search live places.
            </Text>
          }
          renderItem={({ item }) => {
            const photo = item.photos[0];
            const quietMeta = item.quietness?.level
              ? QUIETNESS_LEVELS[item.quietness.level]
              : null;

            return (
              <TouchableOpacity
                onPress={() =>
                  router.push(`/place/${encodeURIComponent(item.googlePlaceId)}`)
                }
                style={[
                  styles.placeCard,
                  { backgroundColor: palette.surface, borderColor: palette.border },
                ]}
              >
                {photo ? (
                  <Image
                    source={{ uri: resolveMobileAssetUrl(photo.url) }}
                    style={styles.photo}
                  />
                ) : (
                  <View
                    style={[
                      styles.photoPlaceholder,
                      { backgroundColor: palette.surfaceMuted },
                    ]}
                  >
                    <Text style={{ color: palette.textSecondary, fontSize: 12 }}>
                      Photo unavailable
                    </Text>
                  </View>
                )}

                <View style={styles.cardBody}>
                  <Text
                    style={[styles.placeName, { color: palette.textPrimary }]}
                    numberOfLines={1}
                  >
                    {item.name}
                  </Text>
                  <Text
                    style={{ color: palette.textSecondary, fontSize: 12 }}
                    numberOfLines={2}
                  >
                    {item.formattedAddress || 'Address unavailable'}
                  </Text>

                  <View style={styles.badges}>
                    {item.rating !== undefined && (
                      <Text style={[styles.badge, { color: palette.textPrimary }]}>
                        ★ {item.rating.toFixed(1)}
                      </Text>
                    )}
                    {item.distanceKm !== undefined && (
                      <Text style={[styles.badge, { color: palette.textSecondary }]}>
                        {formatDistance(item.distanceKm)}
                      </Text>
                    )}
                    {quietMeta && (
                      <Text
                        style={[
                          styles.badge,
                          {
                            backgroundColor: quietMeta.badgeColor,
                            color: '#FFFFFF',
                          },
                        ]}
                      >
                        {quietMeta.label}
                      </Text>
                    )}
                  </View>
                </View>
              </TouchableOpacity>
            );
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    margin: 16,
    borderRadius: 14,
    borderWidth: 1,
    paddingLeft: 12,
    paddingRight: 6,
    paddingVertical: 6,
  },
  input: { flex: 1, fontSize: 14 },
  searchBtn: {
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  banner: {
    marginHorizontal: 16,
    marginBottom: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#B07D4F',
    backgroundColor: '#FAF3E8',
    padding: 12,
  },
  placeCard: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
  },
  photo: { width: '100%', height: 160 },
  photoPlaceholder: {
    width: '100%',
    height: 140,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardBody: { padding: 14, gap: 6 },
  placeName: { fontSize: 16, fontWeight: '700' },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  badge: {
    fontSize: 11,
    fontWeight: '600',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    overflow: 'hidden',
  },
});
