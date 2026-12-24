import { useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Alert, FlatList, Platform, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/AppText';
import { Icon } from '@/components/Icon';
import { PrimaryButton } from '@/components/PrimaryButton';
import { EmptyState, ErrorState, LoadingState } from '@/components/StateViews';
import { colors, MAX_CONTENT, MIN_TOUCH, radius, shadows, spacing } from '@/constants/theme';
import { friendlyError } from '@/lib/errors';
import { useSession } from '@/providers/SessionProvider';
import { deleteConversation, listConversations } from '@/services/chat';
import type { Conversation } from '@/types';

/** List of previous conversations: open one, start a new one, or delete one. */
export default function Conversations() {
  const router = useRouter();
  const companionName = useSession().profile?.companionName || 'NaVi';
  const [items, setItems] = useState<Conversation[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const list = await listConversations(50);
      setItems(list);
      setError(null);
    } catch (e) {
      setError(friendlyError(e, 'We could not load your conversations.'));
    }
  }, []);

  useEffect(() => {
    // Data loading on mount; state is only set after the request finishes.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  function open(id: string) {
    router.dismissTo({ pathname: '/companion', params: { c: id } });
  }

  async function remove(c: Conversation) {
    const doDelete = async () => {
      setActionError(null);
      try {
        await deleteConversation(c.id);
        setItems((cur) => (cur ?? []).filter((x) => x.id !== c.id));
      } catch (e) {
        setActionError(friendlyError(e, 'That conversation could not be deleted. Please try again.'));
      }
    };
    const message = 'This permanently deletes the conversation and all its messages.';
    if (Platform.OS === 'web') {
      if (globalThis.confirm?.(message)) await doDelete();
      return;
    }
    Alert.alert('Delete conversation?', message, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => void doDelete() },
    ]);
  }

  if (!items && !error) return <LoadingState fullscreen message="Loading conversations…" />;

  return (
    <SafeAreaView style={styles.root} edges={['bottom']}>
      {error && !items ? (
        <View style={styles.pad}>
          <ErrorState message={error} onRetry={load} />
        </View>
      ) : (
        <FlatList
          data={items ?? []}
          keyExtractor={(c) => c.id}
          contentContainerStyle={styles.list}
          ListHeaderComponent={
            <View style={{ gap: spacing.md }}>
              <PrimaryButton
                title="New conversation"
                icon="add"
                onPress={() => router.dismissTo({ pathname: '/companion', params: { c: 'new' } })}
              />
              {actionError && <ErrorState message={actionError} />}
            </View>
          }
          ListEmptyComponent={
            <EmptyState
              icon="chatbubbles-outline"
              title="No conversations yet"
              message={`Your conversations with ${companionName} will appear here.`}
            />
          }
          renderItem={({ item }) => (
            <View style={styles.row}>
              <Pressable
                style={styles.main}
                onPress={() => open(item.id)}
                accessibilityRole="button"
                accessibilityLabel={`Open conversation: ${item.title}`}>
                <AppText variant="bodyStrong" numberOfLines={1}>
                  {item.title}
                </AppText>
                <AppText variant="caption" color={colors.textMuted}>
                  {new Date(item.updatedAt).toLocaleString(undefined, {
                    day: 'numeric',
                    month: 'short',
                    hour: 'numeric',
                    minute: '2-digit',
                  })}
                </AppText>
              </Pressable>
              <Pressable
                onPress={() => remove(item)}
                hitSlop={8}
                style={styles.delete}
                accessibilityRole="button"
                accessibilityLabel={`Delete conversation: ${item.title}`}>
                <Icon name="trash-outline" size={20} color={colors.danger} />
              </Pressable>
            </View>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  pad: { padding: spacing.xl },
  list: { padding: spacing.xl, gap: spacing.md, width: '100%', maxWidth: MAX_CONTENT, alignSelf: 'center' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    paddingLeft: spacing.lg,
    ...shadows.card,
  },
  main: { flex: 1, paddingVertical: spacing.md, gap: spacing.xxs },
  delete: { width: MIN_TOUCH, height: MIN_TOUCH, alignItems: 'center', justifyContent: 'center' },
});
