import { Ionicons } from '@expo/vector-icons';
import { t } from './i18n';
import { ReactNode } from 'react';
import { Image, Linking, Pressable, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { hasOwnSentence, saySentence } from './audio';
import { Article, articleLabel, formatInterval, genderLabel, INTERVALS, sourceLine, Word } from './scheduler';
import { ARTICLE_STYLE, C } from './theme';

/**
 * Font size for a big word so long words (Schmetterling, Sehenswürdigkeit) fit on one line.
 * `fits` is how many characters fit at the base size. (adjustsFontSizeToFit only works on phones, not on the web.)
 */
export function fitSize(text: string, base: number, fits: number): number {
  return text.length <= fits ? base : Math.max(Math.round((base * fits) / text.length), Math.round(base * 0.5));
}

/** The Shadow & Repeat mark (gold S ▸ R). `size` is its height. */
export function Logo({ size = 28 }: { size?: number }) {
  return (
    <Image
      source={require('../assets/logo-mark.png')}
      style={{ height: size, width: size * LOGO_RATIO }}
      resizeMode="contain"
      accessibilityElementsHidden
      importantForAccessibility="no"
    />
  );
}
const LOGO_RATIO = 420 / 256;

export function SectionLabel({ children }: { children: string }) {
  return <Text style={s.sectionLabel}>{children.toUpperCase()}</Text>;
}

export function Card({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  return <View style={[s.card, style]}>{children}</View>;
}

export function PrimaryButton({
  title, onPress, disabled, fill = C.blue, color = C.onAccent, icon,
}: {
  title: string; onPress: () => void; disabled?: boolean; fill?: string; color?: string; icon?: keyof typeof Ionicons.glyphMap;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [s.primary, { backgroundColor: fill, opacity: disabled ? 0.5 : pressed ? 0.85 : 1 }]}
    >
      <Text style={[s.primaryText, { color }]}>{title}</Text>
      {icon && <Ionicons name={icon} size={18} color={color} />}
    </Pressable>
  );
}

export function TextButton({ title, onPress }: { title: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={s.textButton}>
      <Text style={s.textButtonText}>{title}</Text>
    </Pressable>
  );
}

export function ArticleChip({ article, showGender }: { article: Article; showGender?: boolean }) {
  const st = ARTICLE_STYLE[article];
  return (
    <View style={s.row8}>
      <View style={[s.chip, { backgroundColor: st.tint }]}>
        <Text style={[s.chipText, { color: st.ink }]}>{articleLabel(article)}</Text>
      </View>
      {showGender && <Text style={s.footnote}>{genderLabel(article)}</Text>}
    </View>
  );
}

const WAVE = [8, 16, 22, 12, 18, 10, 20, 14, 8, 16, 6, 12, 18, 10];

/**
 * The example sentence with its player: your own recording if you made one,
 * otherwise the German system voice. With no sentence it plays the word.
 */
export function SentencePlayer({ word }: { word: Word }) {
  const own = hasOwnSentence(word);
  const hasSentence = !!word.example.trim();
  const parts = word.example.split(word.german);
  return (
    <View style={s.player}>
      {hasSentence && (
        <View style={{ gap: 4 }}>
          <Text style={s.sentence}>
            {parts.map((p, i) => (
              <Text key={i}>
                {p}
                {i < parts.length - 1 && <Text style={{ fontWeight: '700', color: '#FFFFFF' }}>{word.german}</Text>}
              </Text>
            ))}
          </Text>
          {!!word.exampleTranslation && <Text style={s.sub}>{word.exampleTranslation}</Text>}
        </View>
      )}
      <View style={s.playerRow}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={hasSentence ? t('Play sentence') : t('Play word')}
          onPress={() => saySentence(word)}
          style={({ pressed }) => [s.playBtn, pressed && { opacity: 0.85 }]}
        >
          <Ionicons name="play" size={18} color={C.onAccent} style={{ marginLeft: 2 }} />
        </Pressable>
        <View style={s.wave} accessibilityElementsHidden importantForAccessibility="no">
          {WAVE.map((h, i) => (
            <View key={i} style={[s.waveBar, { height: h, backgroundColor: i < 3 ? C.blue : C.blueSoft }]} />
          ))}
        </View>
        <Text style={s.voiceLabel}>{own ? t('your voice') : hasSentence ? t('system voice') : t('word')}</Text>
      </View>
      <SourceTag word={word} />
    </View>
  );
}

/** "🎬 Dark (Netflix) · S2 E1 · 12:30": where the sentence was heard. Tap to open the link, if there is one. */
export function SourceTag({ word }: { word: Word }) {
  const line = sourceLine(word.source);
  const url = word.source?.url;
  if (!line && !url) return null;
  const body = (
    <>
      <Ionicons name="film-outline" size={15} color={C.blue} />
      <Text style={s.sourceText} numberOfLines={2}>
        {line || t('Open link')}
      </Text>
      {!!url && <Ionicons name="open-outline" size={14} color={C.muted} />}
    </>
  );
  return url ? (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={t('Heard in {source}. Open link', { source: line || url })}
      onPress={() => Linking.openURL(url).catch(() => {})}
      style={({ pressed }) => [s.source, pressed && { opacity: 0.7 }]}
    >
      {body}
    </Pressable>
  ) : (
    <View style={s.source} accessibilityLabel={t('Heard in {source}', { source: line })}>
      {body}
    </View>
  );
}

export function TipBox({ text }: { text: string }) {
  return (
    <View style={s.tip}>
      <Text style={s.tipText}>
        <Text style={{ fontWeight: '700' }}>{t('Tip:')} </Text>
        {text}
      </Text>
    </View>
  );
}

/** The fixed review ladder a new word climbs if you keep remembering it. */
export function ScheduleTimeline() {
  const steps = INTERVALS.slice(0, 6);
  return (
    <View>
      <View style={s.timelineLine} />
      <View style={{ flexDirection: 'row' }}>
        {steps.map((interval, i) => (
          <View key={interval} style={{ flex: 1, alignItems: 'center', gap: 8 }}>
            <View
              style={[
                s.dot,
                i === 0 ? { backgroundColor: C.blue, borderColor: C.blue } : { backgroundColor: C.ground, borderColor: C.curveGrey },
              ]}
            />
            <Text numberOfLines={1} style={[s.timelineText, i === 0 && { color: C.blue, fontWeight: '600' }]}>
              {formatInterval(interval)}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

export function StatTile({ label, value }: { label: string; value: string }) {
  return (
    <View style={s.stat}>
      <Text style={s.footnote}>{label}</Text>
      <Text style={s.statValue}>{value}</Text>
    </View>
  );
}

export function ProgressBar({ value, total, label }: { value: number; total: number; label: string }) {
  const pct = total > 0 ? Math.min(1, value / total) : 0;
  return (
    <View style={s.row12}>
      <View style={s.track}>
        <View style={[s.fill, { width: `${pct * 100}%` }]} />
      </View>
      <Text style={s.counter}>{label}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  source: { flexDirection: 'row', alignItems: 'center', gap: 7, alignSelf: 'flex-start', paddingVertical: 4 },
  sourceText: { fontSize: 13, color: C.muted, flexShrink: 1 },
  footnote: { fontSize: 13, color: C.muted },
  sub: { fontSize: 15, color: C.muted, lineHeight: 21 },
  body: { fontSize: 16, color: C.ink, lineHeight: 22 },
  sectionLabel: { fontSize: 13, letterSpacing: 0.8, fontWeight: '600', color: C.muted },
  card: {
    backgroundColor: C.white, borderRadius: 20, borderWidth: 1, borderColor: C.line, padding: 22, gap: 16,
  },
  primary: {
    minHeight: 52, borderRadius: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
  },
  primaryText: { fontSize: 16, fontWeight: '700' },
  textButton: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  textButtonText: { fontSize: 15, fontWeight: '600', color: C.blue },
  row8: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  row12: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  chip: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  chipText: { fontSize: 14, fontWeight: '700' },
  player: { backgroundColor: C.inset, borderRadius: 14, padding: 16, gap: 14 },
  sentence: { fontSize: 18, lineHeight: 26, color: C.ink },
  playerRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  playBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: C.blue, alignItems: 'center', justifyContent: 'center' },
  wave: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 3, height: 24, overflow: 'hidden' },
  waveBar: { width: 3, borderRadius: 2 },
  voiceLabel: { fontSize: 12, color: C.muted },
  tip: { backgroundColor: C.yellowTint, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12 },
  tipText: { fontSize: 15, color: C.yellowInk, lineHeight: 21 },
  timelineLine: { position: 'absolute', top: 5, left: '8%', right: '8%', height: 2, backgroundColor: C.inputLine },
  dot: { width: 12, height: 12, borderRadius: 6, borderWidth: 2 },
  timelineText: { fontSize: 13, color: C.muted },
  stat: { flex: 1, backgroundColor: C.inset, borderRadius: 14, borderWidth: 1, borderColor: C.line, padding: 12, gap: 2 },
  statValue: { fontSize: 20, fontWeight: '600', color: C.ink },
  track: { flex: 1, height: 8, borderRadius: 4, backgroundColor: C.line, overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: C.blue, borderRadius: 4 },
  counter: { fontSize: 15, fontWeight: '600', color: C.muted, minWidth: 40, textAlign: 'right' },
});
