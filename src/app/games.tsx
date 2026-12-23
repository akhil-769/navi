import { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Platform,
  Pressable,
  StyleSheet,
  Vibration,
  View,
  type GestureResponderEvent,
  type LayoutChangeEvent,
} from 'react-native';

import { AppText } from '@/components/AppText';
import { Card } from '@/components/Card';
import { FadeIn } from '@/components/FadeIn';
import { PrimaryButton } from '@/components/PrimaryButton';
import { Screen } from '@/components/Screen';
import { colors, radius, spacing } from '@/constants/theme';
import { useReducedMotion } from '@/hooks/useReducedMotion';

/**
 * Calm toys: small, satisfying things to do with your hands for a minute.
 * Everything runs on the phone: nothing is sent anywhere, and there are no scores to lose.
 */
type Toy = 'sand' | 'breath' | 'wrap' | 'spinner';

const TOYS: { id: Toy; emoji: string; title: string; text: string }[] = [
  {
    id: 'sand',
    emoji: '🏝️',
    title: 'Zen Sand Garden',
    text: 'Rake slow lines in the sand, place a few stones, smooth it all away.',
  },
  {
    id: 'breath',
    emoji: '🫧',
    title: 'Breathing Bubble',
    text: 'Breathe in as the bubble grows, out as it shrinks.',
  },
  {
    id: 'wrap',
    emoji: '🟣',
    title: 'Bubble Wrap',
    text: 'Pop a whole sheet. A new one is always waiting.',
  },
  {
    id: 'spinner',
    emoji: '🌀',
    title: 'Fidget Spinner',
    text: 'Flick it and watch it slowly spin down.',
  },
];

/** A tiny tap you can feel, where the device supports it. */
function tick(ms = 8) {
  try {
    if (Platform.OS === 'web') (navigator as Navigator & { vibrate?: (ms: number) => boolean }).vibrate?.(ms);
    else Vibration.vibrate(ms);
  } catch {
    /* no vibration on this device */
  }
}

export default function CalmToys() {
  const [toy, setToy] = useState<Toy | null>(null);
  const back = () => setToy(null);

  return (
    <Screen gradient="calm" edges={[]} scroll={toy !== 'sand' && toy !== 'spinner'}>
      {toy === null && (
        <View style={styles.menu}>
          <AppText color={colors.textMuted}>A little break for your hands and mind. No scores, no rush.</AppText>
          {TOYS.map((t, i) => (
            <FadeIn key={t.id} delay={i * 90}>
              <Pressable
                onPress={() => setToy(t.id)}
                accessibilityRole="button"
                accessibilityLabel={`Open ${t.title}`}
                style={({ pressed }) => pressed && { transform: [{ scale: 0.98 }] }}>
                <Card style={styles.toyCard}>
                  <AppText style={styles.toyEmoji}>{t.emoji}</AppText>
                  <View style={styles.flex}>
                    <AppText variant="heading">{t.title}</AppText>
                    <AppText color={colors.textMuted}>{t.text}</AppText>
                  </View>
                </Card>
              </Pressable>
            </FadeIn>
          ))}
        </View>
      )}
      {toy === 'sand' && <SandGarden onBack={back} />}
      {toy === 'breath' && <BreathingBubble onBack={back} />}
      {toy === 'wrap' && <BubbleWrap onBack={back} />}
      {toy === 'spinner' && <Spinner onBack={back} />}
    </Screen>
  );
}

function ToyHeader({ title, right }: { title: string; right?: string }) {
  return (
    <View style={styles.toyHeader}>
      <AppText variant="heading">{title}</AppText>
      {right ? <AppText color={colors.textMuted}>{right}</AppText> : null}
    </View>
  );
}

// ---------------------------------------------------------------------------
// 🏝️ Zen Sand Garden: drag to rake three parallel grooves; tap in stone mode to place a stone.
// ---------------------------------------------------------------------------

type Groove = { x: number; y: number };
type Stone = { x: number; y: number; size: number; emoji: string };
const MAX_GROOVES = 1400; // oldest marks fade out so it never slows down
const RAKE_TEETH = [-9, 0, 9];
const STONES = ['🪨', '🪨', '🌸', '🍃'];

function SandGarden({ onBack }: { onBack: () => void }) {
  const [grooves, setGrooves] = useState<Groove[]>([]);
  const [stones, setStones] = useState<Stone[]>([]);
  const [mode, setMode] = useState<'rake' | 'stone'>('rake');
  const last = useRef<{ x: number; y: number } | null>(null);
  const modeRef = useRef(mode);

  function rakeTo(x: number, y: number) {
    const prev = last.current;
    last.current = { x, y };
    if (!prev) return;
    const dx = x - prev.x;
    const dy = y - prev.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 3) return;
    // Perpendicular to the stroke, so the three teeth run side by side.
    const nx = -dy / dist;
    const ny = dx / dist;
    const steps = Math.min(12, Math.ceil(dist / 4));
    const marks: Groove[] = [];
    for (let s = 1; s <= steps; s++) {
      const px = prev.x + (dx * s) / steps;
      const py = prev.y + (dy * s) / steps;
      for (const t of RAKE_TEETH) marks.push({ x: px + nx * t, y: py + ny * t });
    }
    setGrooves((g) => {
      const next = g.concat(marks);
      return next.length > MAX_GROOVES ? next.slice(next.length - MAX_GROOVES) : next;
    });
  }

  function placeStone(x: number, y: number) {
    tick(12);
    setStones((s) =>
      [
        ...s,
        {
          x,
          y,
          size: 30 + Math.random() * 18,
          emoji: STONES[s.length % STONES.length],
        },
      ].slice(-8),
    );
  }

  // Touch handling straight on the sand view (the finger keeps raking even outside small marks).
  const sandTouch = {
    onStartShouldSetResponder: () => true,
    onMoveShouldSetResponder: () => true,
    onResponderTerminationRequest: () => false,
    onResponderGrant: (e: GestureResponderEvent) => {
      const { locationX: x, locationY: y } = e.nativeEvent;
      if (modeRef.current === 'stone') placeStone(x, y);
      last.current = { x, y };
    },
    onResponderMove: (e: GestureResponderEvent) => {
      if (modeRef.current === 'rake') rakeTo(e.nativeEvent.locationX, e.nativeEvent.locationY);
    },
    onResponderRelease: () => {
      last.current = null;
    },
  };

  function switchMode(m: 'rake' | 'stone') {
    modeRef.current = m;
    setMode(m);
  }

  return (
    <View style={styles.game}>
      <ToyHeader title="🏝️ Zen Sand Garden" />
      <AppText variant="caption" color={colors.textMuted}>
        {mode === 'rake' ? 'Drag slowly to rake the sand.' : 'Tap the sand to place a stone.'}
      </AppText>
      <View
        style={styles.sand}
        {...sandTouch}
        accessible
        accessibilityLabel="Sand garden. Drag to rake lines, or switch to stones and tap to place one.">
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          {grooves.map((g, i) => (
            <View key={i} style={[styles.groove, { left: g.x - 2, top: g.y - 2 }]} />
          ))}
          {stones.map((s, i) => (
            <AppText
              key={`s${i}`}
              style={{
                position: 'absolute',
                left: s.x - s.size / 2,
                top: s.y - s.size / 2,
                fontSize: s.size,
                lineHeight: s.size * 1.2,
              }}>
              {s.emoji}
            </AppText>
          ))}
        </View>
      </View>
      <View style={styles.row}>
        <PrimaryButton
          title="Rake"
          compact
          variant={mode === 'rake' ? 'primary' : 'secondary'}
          onPress={() => switchMode('rake')}
          style={styles.flex}
        />
        <PrimaryButton
          title="Stones"
          compact
          variant={mode === 'stone' ? 'primary' : 'secondary'}
          onPress={() => switchMode('stone')}
          style={styles.flex}
        />
        <PrimaryButton
          title="Smooth"
          compact
          variant="secondary"
          onPress={() => {
            setGrooves([]);
            setStones([]);
          }}
          style={styles.flex}
        />
      </View>
      <PrimaryButton title="Other toys" variant="ghost" onPress={onBack} />
    </View>
  );
}

// ---------------------------------------------------------------------------
// 🫧 Breathing Bubble: in 4 s, hold 2 s, out 6 s (a long out-breath helps the body settle).
// ---------------------------------------------------------------------------

const PATTERNS = {
  calm: { label: 'Calm 4 · 2 · 6', inhale: 4000, hold: 2000, exhale: 6000 },
  box: { label: 'Box 4 · 4 · 4', inhale: 4000, hold: 4000, exhale: 4000 },
} as const;

function BreathingBubble({ onBack }: { onBack: () => void }) {
  const reduced = useReducedMotion();
  const [pattern, setPattern] = useState<keyof typeof PATTERNS>('calm');
  const [running, setRunning] = useState(false);
  const [phase, setPhase] = useState<'ready' | 'in' | 'hold' | 'out'>('ready');
  const [breaths, setBreaths] = useState(0);
  const [scale] = useState(() => new Animated.Value(0.55));

  useEffect(() => {
    if (!running) return;
    const p = PATTERNS[pattern];
    let cancelled = false;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const ease = Easing.inOut(Easing.sin);
    const cycle = () => {
      if (cancelled) return;
      setPhase('in');
      if (!reduced)
        Animated.timing(scale, {
          toValue: 1,
          duration: p.inhale,
          easing: ease,
          useNativeDriver: true,
        }).start();
      timers.push(
        setTimeout(() => {
          if (cancelled) return;
          setPhase('hold');
          timers.push(
            setTimeout(() => {
              if (cancelled) return;
              setPhase('out');
              if (!reduced)
                Animated.timing(scale, {
                  toValue: 0.55,
                  duration: p.exhale,
                  easing: ease,
                  useNativeDriver: true,
                }).start();
              timers.push(
                setTimeout(() => {
                  if (cancelled) return;
                  setBreaths((b) => b + 1);
                  cycle();
                }, p.exhale),
              );
            }, p.hold),
          );
        }, p.inhale),
      );
    };
    timers.push(setTimeout(cycle, 0));
    return () => {
      cancelled = true;
      timers.forEach(clearTimeout);
      scale.stopAnimation();
    };
  }, [running, pattern, reduced, scale]);

  function stop() {
    setRunning(false);
    setPhase('ready');
    Animated.timing(scale, {
      toValue: 0.55,
      duration: 600,
      useNativeDriver: true,
    }).start();
  }

  const words = {
    ready: 'Tap start when you are ready',
    in: 'Breathe in…',
    hold: 'Hold softly…',
    out: 'Breathe out slowly…',
  }[phase];

  return (
    <View style={styles.game}>
      <ToyHeader title="🫧 Breathing Bubble" right={breaths === 1 ? '1 breath' : `${breaths} breaths`} />
      <View style={styles.row}>
        {(Object.keys(PATTERNS) as (keyof typeof PATTERNS)[]).map((k) => (
          <PrimaryButton
            key={k}
            title={PATTERNS[k].label}
            compact
            variant={pattern === k ? 'primary' : 'secondary'}
            onPress={() => setPattern(k)}
            disabled={running}
            style={styles.flex}
          />
        ))}
      </View>
      <View style={styles.breathStage}>
        <Animated.View style={[styles.breathRing, { transform: [{ scale }] }]}>
          <View style={styles.breathCore} />
        </Animated.View>
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          <View style={styles.breathWordsWrap}>
            <AppText variant="heading" center accessibilityLiveRegion="polite">
              {words}
            </AppText>
          </View>
        </View>
      </View>
      {breaths >= 5 && !running && (
        <AppText color={colors.textMuted} center>
          {breaths} slow breaths. Notice how your shoulders feel now.
        </AppText>
      )}
      <PrimaryButton title={running ? 'Stop' : 'Start'} onPress={() => (running ? stop() : setRunning(true))} />
      <PrimaryButton title="Other toys" variant="ghost" onPress={onBack} />
    </View>
  );
}

// ---------------------------------------------------------------------------
// 🟣 Bubble Wrap: 6 × 7 bubbles; pop them all and a fresh sheet rolls in.
// ---------------------------------------------------------------------------

const WRAP_COLS = 6;
const WRAP_ROWS = 7;
const freshSheet = () => Array.from({ length: WRAP_COLS * WRAP_ROWS }, () => false);

function BubbleWrap({ onBack }: { onBack: () => void }) {
  const [popped, setPopped] = useState(freshSheet);
  const [total, setTotal] = useState(0);
  const [sheets, setSheets] = useState(1);
  const left = popped.filter((p) => !p).length;

  function pop(i: number) {
    if (popped[i]) return;
    tick(10);
    setTotal((t) => t + 1);
    const next = popped.map((p, j) => (j === i ? true : p));
    if (next.every(Boolean)) {
      setTimeout(() => {
        setPopped(freshSheet());
        setSheets((s) => s + 1);
      }, 700);
    }
    setPopped(next);
  }

  return (
    <View style={styles.game}>
      <ToyHeader title="🟣 Bubble Wrap" right={`${total} popped`} />
      <AppText variant="caption" color={colors.textMuted}>
        {left === 0 ? 'All popped! A fresh sheet is coming…' : `Sheet ${sheets} · ${left} left`}
      </AppText>
      <View style={styles.wrapSheet}>
        {popped.map((isPopped, i) => (
          <WrapBubble key={`${sheets}-${i}`} popped={isPopped} onPop={() => pop(i)} />
        ))}
      </View>
      <PrimaryButton
        title="New sheet"
        variant="secondary"
        icon="refresh"
        onPress={() => {
          setPopped(freshSheet());
          setSheets((s) => s + 1);
        }}
      />
      <PrimaryButton title="Other toys" variant="ghost" onPress={onBack} />
    </View>
  );
}

function WrapBubble({ popped, onPop }: { popped: boolean; onPop: () => void }) {
  const [squash] = useState(() => new Animated.Value(1));
  function press() {
    if (popped) return;
    Animated.sequence([
      Animated.timing(squash, {
        toValue: 0.7,
        duration: 70,
        useNativeDriver: true,
      }),
      Animated.spring(squash, {
        toValue: 0.92,
        friction: 4,
        useNativeDriver: true,
      }),
    ]).start();
    onPop();
  }
  return (
    <Pressable
      onPress={press}
      accessibilityRole="button"
      accessibilityLabel={popped ? 'Popped bubble' : 'Bubble'}
      style={styles.wrapCell}>
      <Animated.View style={[styles.wrapBubble, popped && styles.wrapPopped, { transform: [{ scale: squash }] }]}>
        {!popped && <View style={styles.wrapShine} />}
      </Animated.View>
    </Pressable>
  );
}

// ---------------------------------------------------------------------------
// 🌀 Fidget Spinner: flick to spin; it slows down gently by itself.
// ---------------------------------------------------------------------------

function Spinner({ onBack }: { onBack: () => void }) {
  const [rotation] = useState(() => new Animated.Value(0));
  const angle = useRef(0);
  const [spins, setSpins] = useState(0);
  const center = useRef({ x: 0, y: 0 });
  const lastTouch = useRef<{ a: number; t: number } | null>(null);
  const velocity = useRef(0);

  useEffect(() => {
    const id = rotation.addListener(({ value }) => {
      angle.current = value;
    });
    return () => rotation.removeListener(id);
  }, [rotation]);

  const touchAngle = (e: GestureResponderEvent) =>
    (Math.atan2(e.nativeEvent.locationY - center.current.y, e.nativeEvent.locationX - center.current.x) * 180) /
    Math.PI;

  const spinTouch = {
    onStartShouldSetResponder: () => true,
    onMoveShouldSetResponder: () => true,
    onResponderTerminationRequest: () => false,
    onResponderGrant: (e: GestureResponderEvent) => {
      rotation.stopAnimation();
      lastTouch.current = { a: touchAngle(e), t: Date.now() };
      velocity.current = 0;
    },
    onResponderMove: (e: GestureResponderEvent) => {
      const prev = lastTouch.current;
      const a = touchAngle(e);
      const now = Date.now();
      if (prev) {
        let d = a - prev.a;
        if (d > 180) d -= 360;
        if (d < -180) d += 360;
        rotation.setValue(angle.current + d);
        const dt = Math.max(1, now - prev.t);
        velocity.current = velocity.current * 0.5 + (d / dt) * 0.5; // degrees per ms
      }
      lastTouch.current = { a, t: now };
    },
    onResponderRelease: () => {
      lastTouch.current = null;
      const v = Math.max(-4, Math.min(4, velocity.current));
      if (Math.abs(v) < 0.05) return;
      tick(15);
      setSpins((s) => s + 1);
      Animated.decay(rotation, {
        velocity: v,
        deceleration: 0.9985,
        useNativeDriver: true,
      }).start();
    },
  };

  function flick() {
    tick(15);
    setSpins((s) => s + 1);
    rotation.stopAnimation();
    Animated.decay(rotation, {
      velocity: 2.5,
      deceleration: 0.9985,
      useNativeDriver: true,
    }).start();
  }

  function onLayout(e: LayoutChangeEvent) {
    const { width, height } = e.nativeEvent.layout;
    center.current = { x: width / 2, y: height / 2 };
  }

  const spin = rotation.interpolate({
    inputRange: [0, 360],
    outputRange: ['0deg', '360deg'],
    extrapolate: 'extend',
  });

  return (
    <View style={styles.game}>
      <ToyHeader title="🌀 Fidget Spinner" right={spins === 1 ? '1 spin' : `${spins} spins`} />
      <AppText variant="caption" color={colors.textMuted}>
        Swipe around the spinner, or tap Flick. Watch it slow down.
      </AppText>
      <View style={styles.spinStage} onLayout={onLayout} {...spinTouch}>
        <Animated.View pointerEvents="none" style={[styles.spinner, { transform: [{ rotate: spin }] }]}>
          {[0, 120, 240].map((deg) => (
            <View key={deg} style={[styles.armWrap, { transform: [{ rotate: `${deg}deg` }] }]}>
              <View style={styles.arm} />
              <View style={styles.weight} />
            </View>
          ))}
          <View style={styles.hub} />
        </Animated.View>
      </View>
      <PrimaryButton title="Flick" onPress={flick} />
      <PrimaryButton title="Other toys" variant="ghost" onPress={onBack} />
    </View>
  );
}

const SAND = '#EEDFC2';
const SAND_DARK = '#D2BE97';

const styles = StyleSheet.create({
  flex: { flex: 1 },
  menu: { gap: spacing.lg },
  toyCard: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  toyEmoji: { fontSize: 40, lineHeight: 48 },
  game: { gap: spacing.md, paddingBottom: spacing.xl },
  toyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  row: { flexDirection: 'row', gap: spacing.sm },

  sand: {
    height: 380,
    borderRadius: radius.lg,
    backgroundColor: SAND,
    overflow: 'hidden',
    borderWidth: 6,
    borderColor: '#C9B48C',
  },
  groove: {
    position: 'absolute',
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: SAND_DARK,
  },

  breathStage: { height: 320, alignItems: 'center', justifyContent: 'center' },
  breathRing: {
    width: 260,
    height: 260,
    borderRadius: 130,
    backgroundColor: colors.sageLight,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: 'rgba(255,255,255,0.9)',
  },
  breathCore: {
    width: 170,
    height: 170,
    borderRadius: 85,
    backgroundColor: 'rgba(243,166,143,0.35)',
  },
  breathWordsWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
  },

  wrapSheet: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: spacing.sm,
    borderRadius: radius.lg,
    backgroundColor: 'rgba(255,255,255,0.6)',
    borderWidth: 1,
    borderColor: colors.border,
  },
  wrapCell: { width: `${100 / WRAP_COLS}%`, aspectRatio: 1, padding: 4 },
  wrapBubble: {
    flex: 1,
    borderRadius: 999,
    backgroundColor: colors.sageLight,
    borderWidth: 1,
    borderColor: 'rgba(155,140,242,0.45)',
  },
  wrapPopped: {
    backgroundColor: 'rgba(231,226,253,0.35)',
    borderStyle: 'dashed',
  },
  wrapShine: {
    position: 'absolute',
    top: '18%',
    left: '22%',
    width: '28%',
    height: '22%',
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.85)',
  },

  spinStage: { height: 320, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  spinner: {
    width: 240,
    height: 240,
    alignItems: 'center',
    justifyContent: 'center',
  },
  armWrap: {
    position: 'absolute',
    width: 240,
    height: 240,
    alignItems: 'center',
  },
  arm: {
    position: 'absolute',
    top: 40,
    width: 46,
    height: 90,
    borderRadius: 23,
    backgroundColor: colors.sage,
  },
  weight: {
    position: 'absolute',
    top: 12,
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.blue,
    borderWidth: 6,
    borderColor: colors.sage,
  },
  hub: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: colors.forest,
    borderWidth: 8,
    borderColor: colors.sageLight,
  },
});
