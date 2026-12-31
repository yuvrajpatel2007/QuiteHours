import { useEffect, useState } from 'react';
import {
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import type { FavouritePlace } from '@quitehours/shared';
import { useMobile } from '@/context/MobileContext';
import { mobileApiClient } from '@/lib/api';

export default function SavedScreen() {
  const router = useRouter();
  const { user, palette } = useMobile();
  const [favourites, setFavourites] = useState<FavouritePlace[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    mobileApiClient
      .getFavourites()
      .then((res) => setFavourites(res.favourites))
      .catch(() => setFavourites([]))
      .finally(() => setLoading(false));
  }, [user]);

  if (!user) {
    return (
      <View style={[styles.center, { backgroundColor: palette.cream }]}>
        <Text style={{ color: palette.textPrimary, fontSize: 16, fontWeight: '700' }}>
          Sign in to view Saved Places
        </Text>
        <Text style={{ color: palette.textSecondary, fontSize: 13, marginTop: 6 }}>
          Go to the Profile tab to sign in or create an account.
        </Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: palette.cream }]}>
      <FlatList
        data={favourites}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: 16, gap: 12 }}
        refreshing={loading}
        onRefresh={() => {
          setLoading(true);
          mobileApiClient
            .getFavourites()
            .then((res) => setFavourites(res.favourites))
            .finally(() => setLoading(false));
        }}
        ListEmptyComponent={
          <Text style={{ color: palette.textSecondary, textAlign: 'center', marginTop: 32 }}>
            No saved places yet.
          </Text>
        }
        renderItem={({ item }) => (
          <TouchableOpacity
            onPress={() =>
              router.push(`/place/${encodeURIComponent(item.googlePlaceId)}`)
            }
            style={[
              styles.card,
              { backgroundColor: palette.surface, borderColor: palette.border },
            ]}
          >
            <Text style={{ color: palette.textPrimary, fontSize: 15, fontWeight: '700' }}>
              {item.placeName}
            </Text>
            <Text style={{ color: palette.textSecondary, fontSize: 12, marginTop: 4 }}>
              {item.placeAddress}
            </Text>
          </TouchableOpacity>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  card: { borderRadius: 14, borderWidth: 1, padding: 14 },
});
