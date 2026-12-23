import { useEffect, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Card } from '@/components/Card';
import { FadeIn } from '@/components/FadeIn';
import { PrimaryButton } from '@/components/PrimaryButton';
import { Screen } from '@/components/Screen';
import { colors, radius, spacing } from '@/constants/theme';
import { useReducedMotion } from '@/hooks/useReducedMotion';

/**
 * Two small, calm games for a short break. They run entirely on the phone:
 * nothing is sent anywhere and there are no scores to lose.
 */
export default function Games() {
  const [game, setGame] = useState<'memory' | 'bubbles' | null>(null);

  return (
    <Screen gradient="calm" edges={[]}>
      {game === null && (
        <View style={styles.menu}>
          <AppText color={colors.textMuted}>A little break for your mind. No scores to lose, no rush.</AppText>
          <FadeIn>
            <GameCard
              emoji="🧩"
              title="Memory Match"
              text="Turn over two cards at a time and find all the pairs."
              onPress={() => setGame('memory')}
            />
          </FadeIn>
          <FadeIn delay={120}>
            <GameCard
              emoji="🫧"
              title="Calm Bubbles"
              text="Pop slow, drifting bubbles. Each one holds a kind thought."
              onPress={() => setGame('bubbles')}
            />
          </FadeIn>
        </View>
      )}
      {game === 'memory' && <MemoryMatch onBack={() => setGame(null)} />}
      {game === 'bubbles' && <CalmBubbles onBack={() => setGame(null)} />}
    </Screen>
  );
}

function GameCard({ emoji, title, text, onPress }: { emoji: string; title: string; text: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Play ${title}`}
      style={({ pressed }) => pressed && { transform: [{ scale: 0.98 }] }}>
      <Card style={styles.gameCard}>
        <AppText style={styles.gameEmoji}>{emoji}</AppText>
        <View style={styles.flex}>
          <AppText variant="heading">{title}</AppText>
          <AppText color={colors.textMuted}>{text}</AppText>
        </View>
      </Card>
    </Pressable>
  );
}

// ---------------------------------------------------------------------------
// Memory Match
// ---------------------------------------------------------------------------

const FACES = ['🌸', '🌙', '🍵', '🐢', '🌈', '🎈', '🦋', '🍀'];

type Tile = { id: number; face: string; matched: boolean };

function newDeck(pairs: number): Tile[] {
  const faces = [...FACES].sort(() => Math.random() - 0.5).slice(0, pairs);
  return [...faces, ...faces]
    .map((face, i) => ({ id: i, face, matched: false, order: Math.random() }))
    .sort((a, b) => a.order - b.order)
    .map(({ id, face, matched }) => ({ id, face, matched }));
}

function MemoryMatch({ onBack }: { onBack: () => void }) {
  const [deck, setDeck] = useState(() => newDeck(6));
  const [open, setOpen] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const done = deck.every((t) => t.matched);

  // Two non-matching cards stay visible for a moment, then turn back over.
  useEffect(() => {
    if (open.length !== 2) return;
    const [a, b] = open.map((id) => deck.find((t) => t.id === id)!);
    const match = a.face === b.face;
    const t = setTimeout(
      () => {
        if (match) setDeck((d) => d.map((x) => (x.id === a.id || x.id === b.id ? { ...x, matched: true } : x)));
        setOpen([]);
      },
      match ? 250 : 800,
    );
    return () => clearTimeout(t);
  }, [open, deck]);

  function flip(tile: Tile) {
    if (tile.matched || open.includes(tile.id) || open.length === 2) return;
    if (open.length === 1) setMoves((m) => m + 1);
    setOpen((o) => [...o, tile.id]);
  }

  function restart() {
    setDeck(newDeck(6));
    setOpen([]);
    setMoves(0);
  }

  return (
    <View style={styles.game}>
      <View style={styles.gameHeader}>
        <AppText variant="heading">🧩 Memory Match</AppText>
        <AppText color={colors.textMuted}>{moves === 1 ? '1 try' : `${moves} tries`}</AppText>
      </View>
      <View style={styles.grid}>
        {deck.map((tile) => {
          const shown = tile.matched || open.includes(tile.id);
          return (
            <Pressable
              key={tile.id}
              onPress={() => flip(tile)}
              accessibilityRole="button"
              accessibilityLabel={shown ? `Card ${tile.face}${tile.matched ? ', matched' : ''}` : 'Hidden card'}
              style={[styles.tile, shown ? styles.tileOpen : styles.tileClosed, tile.matched && styles.tileMatched]}>
              <AppText style={styles.tileFace}>{shown ? tile.face : '✦'}</AppText>
            </Pressable>
          );
        })}
      </View>
      {done && (
        <FadeIn>
          <Card style={styles.win}>
            <AppText variant="heading" center>
              All pairs found 🌟
            </AppText>
            <AppText color={colors.textMuted} center>
              {moves} tries. Nicely done. How does your mind feel now?
            </AppText>
          </Card>
        </FadeIn>
      )}
      <View style={styles.buttons}>
        <PrimaryButton title={done ? 'Play again' : 'Shuffle'} onPress={restart} icon="refresh" />
        <PrimaryButton title="Other games" variant="secondary" onPress={onBack} />
      </View>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Calm Bubbles
// ---------------------------------------------------------------------------

const KIND_THOUGHTS = [
  'You are doing better than you think.',
  'One slow breath is enough for now.',
  'It is okay to rest.',
  'Small steps still count.',
  'You deserve kindness, from you too.',
  'This moment will pass.',
  'You have handled hard days before.',
  'Drink some water, gently.',
  'Your feelings make sense.',
  'You don’t have to have it all figured out.',
  'Someone is glad you exist.',
  'Today is allowed to be simple.',
];

const BUBBLE_COLORS = [colors.sageLight, colors.blueLight, '#DDF1EC', '#FBE3EC'];

type Bubble = { key: number; left: number; size: number; color: string; duration: number; start: number };

let bubbleKey = 0;
/** `start` lets the first bubbles begin part-way up, so they don't all rise together. */
function makeBubble(start = 0): Bubble {
  return {
    start,
    key: bubbleKey++,
    left: 5 + Math.random() * 70,
    size: 56 + Math.random() * 36,
    color: BUBBLE_COLORS[Math.floor(Math.random() * BUBBLE_COLORS.length)],
    duration: 9000 + Math.random() * 5000,
  };
}

function CalmBubbles({ onBack }: { onBack: () => void }) {
  const [bubbles, setBubbles] = useState<Bubble[]>(() => Array.from({ length: 5 }, (_, i) => makeBubble(i * 0.18)));
  const [thought, setThought] = useState('Tap a bubble when you are ready.');
  const [popped, setPopped] = useState(0);

  function pop(key: number) {
    setBubbles((b) => [...b.filter((x) => x.key !== key), makeBubble()]);
    setThought(KIND_THOUGHTS[popped % KIND_THOUGHTS.length]);
    setPopped((p) => p + 1);
  }

  function replace(key: number) {
    setBubbles((b) => [...b.filter((x) => x.key !== key), makeBubble()]);
  }

  return (
    <View style={styles.game}>
      <View style={styles.gameHeader}>
        <AppText variant="heading">🫧 Calm Bubbles</AppText>
        <AppText color={colors.textMuted}>{popped} popped</AppText>
      </View>
      <FadeIn key={thought}>
        <Card style={styles.thought}>
          <AppText variant="bodyStrong" center accessibilityLiveRegion="polite">
            {thought}
          </AppText>
        </Card>
      </FadeIn>
      <View style={styles.pond}>
        {bubbles.map((b) => (
          <FloatingBubble key={b.key} bubble={b} onPop={() => pop(b.key)} onGone={() => replace(b.key)} />
        ))}
      </View>
      <PrimaryButton title="Other games" variant="secondary" onPress={onBack} />
    </View>
  );
}

const POND_HEIGHT = 340;

function FloatingBubble({ bubble, onPop, onGone }: { bubble: Bubble; onPop: () => void; onGone: () => void }) {
  const reduced = useReducedMotion();
  const [rise] = useState(() => new Animated.Value(bubble.start));

  useEffect(() => {
    if (reduced === null) return;
    if (reduced) {
      rise.setValue(0.5); // still bubbles, spread in the middle
      return;
    }
    const anim = Animated.timing(rise, {
      toValue: 1,
      duration: bubble.duration * (1 - bubble.start),
      easing: Easing.linear,
      useNativeDriver: true,
    });
    anim.start(({ finished }) => finished && onGone());
    return () => anim.stop();
    // onGone changes every render; the animation must not restart because of it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduced, rise, bubble.duration, bubble.start]);

  return (
    <Animated.View
      style={[
        styles.bubbleWrap,
        {
          left: `${bubble.left}%`,
          transform: [
            { translateY: rise.interpolate({ inputRange: [0, 1], outputRange: [POND_HEIGHT, -bubble.size] }) },
          ],
        },
      ]}>
      <Pressable
        onPress={onPop}
        accessibilityRole="button"
        accessibilityLabel="Pop bubble"
        style={[
          styles.bubble,
          { width: bubble.size, height: bubble.size, borderRadius: bubble.size / 2, backgroundColor: bubble.color },
        ]}
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  menu: { gap: spacing.lg },
  gameCard: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  gameEmoji: { fontSize: 40, lineHeight: 48 },
  game: { gap: spacing.lg },
  gameHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, justifyContent: 'center' },
  tile: {
    width: '30%',
    aspectRatio: 1,
    maxWidth: 110,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  tileClosed: { backgroundColor: colors.sage, borderColor: colors.sage },
  tileOpen: { backgroundColor: colors.white, borderColor: colors.border },
  tileMatched: { backgroundColor: colors.sageSoft, borderColor: colors.sageLight, opacity: 0.75 },
  tileFace: { fontSize: 34, lineHeight: 42, color: colors.white },
  win: { gap: spacing.xs },
  buttons: { gap: spacing.sm },
  thought: { minHeight: 64, justifyContent: 'center' },
  pond: {
    height: POND_HEIGHT,
    borderRadius: radius.lg,
    overflow: 'hidden',
    backgroundColor: 'rgba(255,255,255,0.55)',
    borderWidth: 1,
    borderColor: colors.border,
  },
  bubbleWrap: { position: 'absolute', top: 0 },
  bubble: {
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.9)',
    shadowColor: colors.forest,
    shadowOpacity: 0.08,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
  },
});
