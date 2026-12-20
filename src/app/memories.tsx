import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Switch, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Card } from '@/components/Card';
import { ChoiceChips } from '@/components/ChoiceChips';
import { Icon } from '@/components/Icon';
import { PrimaryButton } from '@/components/PrimaryButton';
import { Screen } from '@/components/Screen';
import { EmptyState, ErrorState, LoadingState } from '@/components/StateViews';
import { TextField } from '@/components/TextField';
import { DEFAULT_COMPANION_NAME, MEMORY_KINDS } from '@/constants/content';
import { colors, MIN_TOUCH, radius, spacing } from '@/constants/theme';
import { friendlyError } from '@/lib/errors';
import { useSession } from '@/providers/SessionProvider';
import { addMemory, deleteAllMemories, deleteMemory, listMemories, updateMemory } from '@/services/memories';
import type { Memory, MemoryKind } from '@/types';

/**
 * Everything the companion remembers, in plain sight. The user can switch memory off,
 * add, edit or delete any item, or forget everything at once.
 */
export default function Memories() {
  const { user, profile, setMemoryEnabled } = useSession();
  const companion = profile?.companionName || DEFAULT_COMPANION_NAME;
  const [items, setItems] = useState<Memory[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [toggling, setToggling] = useState(false);
  const [editing, setEditing] = useState<{ id: string | null; kind: MemoryKind; text: string } | null>(null);
  const [confirmForget, setConfirmForget] = useState(false);

  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let cancelled = false;
    listMemories()
      .then((list) => !cancelled && setItems(list))
      .catch((e) => !cancelled && setLoadError(friendlyError(e, 'We could not load your memories.')));
    return () => {
      cancelled = true;
    };
  }, [attempt]);
  const retry = () => {
    setLoadError(null);
    setItems(null);
    setAttempt((a) => a + 1);
  };

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setActionError(null);
    try {
      await action();
    } catch (e) {
      setActionError(e instanceof Error ? e.message : 'That change was not saved. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  const saveEdit = () =>
    run(async () => {
      if (!editing || editing.text.trim().length < 2) throw new Error('Please write a few words.');
      const saved = editing.id
        ? await updateMemory(editing.id, editing.kind, editing.text)
        : await addMemory(editing.kind, editing.text);
      setItems((cur) => [saved, ...(cur ?? []).filter((m) => m.id !== saved.id)]);
      setEditing(null);
    });

  const remove = (id: string) =>
    run(async () => {
      await deleteMemory(id);
      setItems((cur) => (cur ?? []).filter((m) => m.id !== id));
    });

  const forgetAll = () =>
    run(async () => {
      if (!user) return;
      await deleteAllMemories(user.id);
      setItems([]);
      setConfirmForget(false);
    });

  async function toggle(enabled: boolean) {
    setToggling(true);
    setActionError(null);
    try {
      await setMemoryEnabled(enabled);
    } catch (e) {
      setActionError(e instanceof Error ? e.message : 'That setting was not saved.');
    } finally {
      setToggling(false);
    }
  }

  const memoryOn = profile?.memoryEnabled ?? false;

  return (
    <Screen keyboard edges={['bottom']}>
      <AppText color={colors.textMuted}>
        {companion} remembers small, everyday things you mention, like a hobby, your studies or a goal, so
        you don&apos;t have to repeat yourself. Everything is listed here, and only you can see it.
      </AppText>

      <Card style={{ marginTop: spacing.lg }}>
        <View style={styles.switchRow}>
          <View style={{ flex: 1 }}>
            <AppText variant="bodyStrong">Remember small things</AppText>
            <AppText variant="caption" color={colors.textMuted}>
              {memoryOn
                ? `${companion} may remember things from your chats.`
                : `Off: ${companion} won't remember or use anything below.`}
            </AppText>
          </View>
          <Switch
            value={memoryOn}
            onValueChange={toggle}
            disabled={toggling}
            trackColor={{ true: colors.sage, false: colors.border }}
            thumbColor={colors.white}
            accessibilityLabel="Remember small things"
          />
        </View>
      </Card>

      <Card tone="cream" style={{ marginTop: spacing.md }}>
        <AppText variant="caption" color={colors.textMuted}>
          🔒 Never remembered: health, medication, trauma, loss, relationships ending, religion, money,
          or anything about other people&apos;s private lives. Those stay in the conversation only.
        </AppText>
      </Card>

      {actionError && (
        <View style={{ marginTop: spacing.md }}>
          <ErrorState message={actionError} />
        </View>
      )}

      {editing ? (
        <Card style={{ marginTop: spacing.lg, gap: spacing.md }}>
          <ChoiceChips
            label="What kind of thing is it?"
            options={MEMORY_KINDS.map((k) => ({ value: k.value, label: `${k.emoji} ${k.label}` }))}
            value={editing.kind}
            onChange={(kind) => kind && setEditing({ ...editing, kind })}
          />
          <TextField
            label={editing.id ? 'Edit memory' : 'Something to remember'}
            value={editing.text}
            onChangeText={(text) => setEditing({ ...editing, text })}
            placeholder="e.g. Loves old Hindi songs"
            maxLength={150}
            autoFocus
          />
          <View style={styles.actions}>
            <PrimaryButton
              title="Cancel"
              variant="secondary"
              onPress={() => {
                setEditing(null);
                setActionError(null);
              }}
              style={{ flex: 1 }}
            />
            <PrimaryButton title="Save" onPress={saveEdit} loading={busy} style={{ flex: 1 }} />
          </View>
        </Card>
      ) : (
        <PrimaryButton
          title="Add something"
          variant="secondary"
          onPress={() => {
            setActionError(null);
            setEditing({ id: null, kind: 'hobby', text: '' });
          }}
          style={{ marginTop: spacing.lg }}
        />
      )}

      {loadError ? (
        <View style={{ marginTop: spacing.lg }}>
          <ErrorState message={loadError} onRetry={retry} />
        </View>
      ) : items === null ? (
        <LoadingState message="Loading…" />
      ) : items.length === 0 ? (
        <Card style={{ marginTop: spacing.lg }}>
          <EmptyState
            icon="leaf-outline"
            title="Nothing yet"
            message={`As you chat, ${companion} will note small things here, and tell you when it does.`}
          />
        </Card>
      ) : (
        MEMORY_KINDS.filter((k) => items.some((m) => m.kind === k.value)).map((k) => (
          <View key={k.value} style={{ marginTop: spacing.xl }}>
            <AppText variant="label" color={colors.textMuted} style={{ marginBottom: spacing.sm }}>
              {k.emoji} {k.label}
            </AppText>
            <Card>
              {items
                .filter((m) => m.kind === k.value)
                .map((m, i) => (
                  <View key={m.id} style={[styles.row, i > 0 && styles.divider]}>
                    <AppText style={{ flex: 1 }}>{m.content}</AppText>
                    <IconButton
                      icon="create-outline"
                      label={`Edit: ${m.content}`}
                      onPress={() => setEditing({ id: m.id, kind: m.kind, text: m.content })}
                      disabled={busy}
                    />
                    <IconButton icon="trash-outline" label={`Forget: ${m.content}`} onPress={() => remove(m.id)} disabled={busy} />
                  </View>
                ))}
            </Card>
          </View>
        ))
      )}

      {items && items.length > 0 && (
        <View style={{ marginTop: spacing.xxl, gap: spacing.sm }}>
          {confirmForget ? (
            <Card tone="cream" style={{ gap: spacing.md }}>
              <AppText>Forget all {items.length} things? This cannot be undone.</AppText>
              <View style={styles.actions}>
                <PrimaryButton title="Keep them" variant="secondary" onPress={() => setConfirmForget(false)} style={{ flex: 1 }} />
                <PrimaryButton title="Forget all" variant="danger" onPress={forgetAll} loading={busy} style={{ flex: 1 }} />
              </View>
            </Card>
          ) : (
            <PrimaryButton title="Forget everything" variant="ghost" onPress={() => setConfirmForget(true)} />
          )}
        </View>
      )}
    </Screen>
  );
}

function IconButton(props: { icon: string; label: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable
      onPress={props.onPress}
      disabled={props.disabled}
      accessibilityRole="button"
      accessibilityLabel={props.label}
      style={({ pressed }) => [styles.iconButton, pressed && { opacity: 0.6 }]}>
      <Icon name={props.icon} size={20} color={colors.textMuted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, paddingVertical: spacing.xs },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  actions: { flexDirection: 'row', gap: spacing.md },
  iconButton: {
    width: MIN_TOUCH,
    height: MIN_TOUCH,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
  },
});
