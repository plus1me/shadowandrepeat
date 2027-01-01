import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { LayoutChangeEvent, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line, Path, Text as SvgText } from 'react-native-svg';
import { ArticleChip, SectionLabel, StatTile } from '../components';
import { Alert } from '../dialogs';
import { Group, Row } from '../Grouped';
import { hasOwnSentence } from '../audio';
import { DAY, fullForm, INTERVALS, isNew, recall, relative, TARGET_RECALL, Word } from '../scheduler';
import { useStore } from '../store';
import { C } from '../theme';

const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`;

const DE_WEEKDAY = new Intl.DateTimeFormat('de-DE', { weekday: 'short' });

export default function ProgressScreen() {
  const { words, now: getNow, exportBackup, importBackup } = useStore();
  const [busy, setBusy] = useState<'export' | 'import' | null>(null);
  const recordingCount = words.filter(hasOwnSentence).length;
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const now = getNow();

  const learned = words.filter((w) => !isNew(w));
  const selected =
    learned.find((w) => w.id === selectedId) ??
    [...learned].sort((a, b) => (b.lastReviewed ?? 0) - (a.lastReviewed ?? 0))[0];

  const reviews = learned.reduce((n, w) => n + w.reviewCount, 0);
  const avg = learned.length ? learned.reduce((n, w) => n + recall(w, now), 0) / learned.length : 0;

  // Upcoming reviews per day for the next 7 days (today includes overdue ones).
  const startOfToday = new Date(now);
  startOfToday.setHours(0, 0, 0, 0);
  const upcoming = Array.from({ length: 7 }, (_, i) => {
    const start = new Date(startOfToday);
    start.setDate(start.getDate() + i);
    const end = new Date(start);
    end.setDate(end.getDate() + 1);
    const count = learned.filter((w) => {
      const d = w.dueDate ?? Infinity;
      return d < end.getTime() && (i === 0 || d >= start.getTime());
    }).length;
    return { label: i === 0 ? 'Heute' : DE_WEEKDAY.format(start), count };
  });
  const maxCount = Math.max(1, ...upcoming.map((u) => u.count));

  return (
    <ScrollView style={{ backgroundColor: C.ground }} contentContainerStyle={st.content}>
      <View style={{ gap: 4 }}>
        <Text style={st.title}>Progress</Text>
        <Text style={st.sub}>How your memory is holding up</Text>
      </View>

      {selected ? (
        <View style={st.card}>
          <View style={st.cardHead}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Word: ${fullForm(selected)}. Change word`}
              onPress={() => setPickerOpen((o) => !o)}
              style={st.row8}
            >
              <ArticleChip article={selected.article} />
              <Text style={st.wordName}>{selected.german}</Text>
              <Ionicons name={pickerOpen ? 'chevron-up' : 'chevron-down'} size={16} color={C.muted} />
            </Pressable>
            <Text style={st.footnote}>
              Stage {selected.stage + 1} of {INTERVALS.length}
            </Text>
          </View>

          {pickerOpen && (
            <View style={st.picker}>
              {learned.map((w) => (
                <Pressable
                  key={w.id}
                  onPress={() => {
                    setSelectedId(w.id);
                    setPickerOpen(false);
                  }}
                  style={[st.pickItem, w.id === selected.id && { backgroundColor: C.blueTint }]}
                >
                  <Text style={st.pickText}>{fullForm(w)}</Text>
                </Pressable>
              ))}
            </View>
          )}

          <ForgettingCurve word={selected} now={now} />

          <View style={st.legend}>
            <LegendItem label="With reviews" color={C.blue} />
            <LegendItem label="Without" color={C.curveGrey} dashed />
            <LegendItem label="80% target" color={C.yellow} dashed />
          </View>

          <View style={st.row8}>
            <StatTile label="Recall now" value={`${Math.round(recall(selected, now) * 100)}%`} />
            <StatTile
              label="Next review"
              value={!selected.dueDate ? '—' : selected.dueDate <= now ? 'due now' : relative(selected.dueDate, now)}
            />
          </View>
        </View>
      ) : (
        <View style={st.card}>
          <Text style={st.wordName}>No curves yet</Text>
          <Text style={st.sub}>
            Learn a few words and you'll see each one's forgetting curve here, and how every review flattens it.
          </Text>
        </View>
      )}

      <View style={st.row8}>
        <StatTile label="Words learned" value={`${learned.length}`} />
        <StatTile label="Reviews" value={`${reviews}`} />
        <StatTile label="Avg. recall" value={`${Math.round(avg * 100)}%`} />
      </View>

      <View style={{ gap: 12 }}>
        <SectionLabel>Reviews coming up</SectionLabel>
        <View style={st.bars}>
          {upcoming.map((u, i) => (
            <View key={i} style={st.barCol}>
              <Text style={[st.barNum, i === 0 && st.today]}>{u.count}</Text>
              <View
                style={{
                  alignSelf: 'stretch',
                  height: Math.max(4, (64 * u.count) / maxCount),
                  borderRadius: 6,
                  backgroundColor: i === 0 ? C.blue : C.blueSoft,
                }}
              />
              <Text style={[st.barNum, i === 0 && st.today]} numberOfLines={1}>
                {u.label}
              </Text>
            </View>
          ))}
        </View>
      </View>

      <Group title="Backup">
        <Row
          label={busy === 'export' ? 'Preparing backup…' : 'Download backup'}
          value={`${plural(words.length, 'word')} · ${plural(recordingCount, 'recording')}`}
          trailing={<Ionicons name="download-outline" size={18} color={C.blue} />}
          onPress={async () => {
            if (busy) return;
            setBusy('export');
            try {
              await exportBackup();
            } catch (e) {
              Alert.alert('Backup failed', e instanceof Error ? e.message : 'Please try again.');
            } finally {
              setBusy(null);
            }
          }}
        />
        <Row
          last
          label={busy === 'import' ? 'Restoring…' : 'Restore from backup'}
          trailing={<Ionicons name="cloud-upload-outline" size={18} color={C.blue} />}
          onPress={() => {
            if (busy) return;
            Alert.alert(
              'Restore from backup?',
              'This replaces all words, lists, progress and recordings on this device with the ones in the backup file.',
              [
                { text: 'Cancel', style: 'cancel' },
                {
                  text: 'Choose file',
                  style: 'destructive',
                  onPress: async () => {
                    setBusy('import');
                    try {
                      const r = await importBackup();
                      if (r) Alert.alert('Backup restored', `${plural(r.words, 'word')} and ${plural(r.recordings, 'recording')} are now on this device.`);
                    } catch (e) {
                      Alert.alert("Couldn't restore", e instanceof Error ? e.message : 'Please try again.');
                    } finally {
                      setBusy(null);
                    }
                  },
                },
              ],
            );
          }}
        />
      </Group>
      <Text style={st.backupNote}>
        Move everything to another phone or browser: download a backup here, then open the app there and choose
        Restore from backup.
      </Text>
    </ScrollView>
  );
}

function LegendItem({ label, color, dashed }: { label: string; color: string; dashed?: boolean }) {
  return (
    <View style={st.row6}>
      <Svg width={18} height={4}>
        <Line x1={0} y1={2} x2={18} y2={2} stroke={color} strokeWidth={2.5} strokeDasharray={dashed ? '4 3' : undefined} />
      </Svg>
      <Text style={{ fontSize: 12, color: C.muted }}>{label}</Text>
    </View>
  );
}

// MARK: Forgetting curve

function ForgettingCurve({ word, now }: { word: Word; now: number }) {
  const [width, setWidth] = useState(0);
  const height = 210;
  const pad = { left: 36, right: 8, top: 16, bottom: 22 };

  const start = word.reviewDates[0] ?? now;
  const end = Math.max(now, word.dueDate ?? now, start + DAY);
  const spanDays = (end - start) / DAY;

  const plotW = Math.max(1, width - pad.left - pad.right);
  const plotH = height - pad.top - pad.bottom;
  const x = (t: number) => pad.left + ((t - start) / (end - start)) * plotW;
  const y = (r: number) => pad.top + (1 - r / 1.05) * plotH;

  // Saw-tooth: decays as e^(-t/S) after each refresh, jumps back to 100% at each review.
  let withReviews = '';
  word.reviewDates.forEach((d, i) => {
    const s = word.reviewStabilities[i];
    const segEnd = word.reviewDates[i + 1] ?? end;
    if (!s || segEnd <= d) return;
    for (let k = 0; k <= 24; k++) {
      const t = d + ((segEnd - d) * k) / 24;
      withReviews += `${k === 0 ? 'M' : 'L'}${x(t).toFixed(1)} ${y(Math.exp(-(t - d) / s)).toFixed(1)} `;
    }
  });

  // What would have happened after the first exposure with no reviews.
  const s0 = word.reviewStabilities[0];
  let without = '';
  if (s0) {
    for (let k = 0; k <= 60; k++) {
      const t = start + ((end - start) * k) / 60;
      without += `${k === 0 ? 'M' : 'L'}${x(t).toFixed(1)} ${y(Math.exp(-(t - start) / s0)).toFixed(1)} `;
    }
  }

  const ticks = [0, 0.5, 1].map((f) => f * spanDays);
  const fmtDay = (d: number) => `${d < 10 ? d.toFixed(d % 1 === 0 ? 0 : 1) : Math.round(d)} d`;
  const pct = Math.round(recall(word, now) * 100);

  return (
    <View
      onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)}
      style={{ height }}
      accessible
      accessibilityLabel={`Forgetting curve for ${fullForm(word)}. Recall now about ${pct} percent.`}
    >
      {width > 0 && (
        <Svg width={width} height={height}>
          {[0, 0.5, 1].map((r) => (
            <Line key={r} x1={pad.left} x2={width - pad.right} y1={y(r)} y2={y(r)} stroke={C.line} strokeWidth={1} />
          ))}
          {[0, 0.5, 0.8, 1].map((r) => (
            <SvgText key={r} x={pad.left - 6} y={y(r) + 4} fontSize={11} fill={C.muted} textAnchor="end">
              {`${r * 100}%`}
            </SvgText>
          ))}
          <Line
            x1={pad.left} x2={width - pad.right} y1={y(TARGET_RECALL)} y2={y(TARGET_RECALL)}
            stroke={C.yellow} strokeWidth={1.5} strokeDasharray="3 3"
          />
          <Path d={without} fill="none" stroke={C.curveGrey} strokeWidth={2} strokeDasharray="5 5" />
          <Path d={withReviews} fill="none" stroke={C.blue} strokeWidth={2.5} strokeLinejoin="round" />
          {word.reviewDates.map((d, i) => (
            <Circle key={i} cx={x(d)} cy={y(1)} r={4.5} fill={C.blue} stroke={C.ground} strokeWidth={2} />
          ))}
          <Line x1={x(now)} x2={x(now)} y1={pad.top} y2={height - pad.bottom} stroke={C.ink} strokeOpacity={0.35} />
          <SvgText x={x(now)} y={pad.top - 4} fontSize={10} fill={C.muted} textAnchor="middle">
            now
          </SvgText>
          {ticks.map((d, i) => (
            <SvgText
              key={i}
              x={x(start + d * DAY)}
              y={height - 6}
              fontSize={11}
              fill={C.muted}
              textAnchor={i === 0 ? 'start' : i === 2 ? 'end' : 'middle'}
            >
              {fmtDay(d)}
            </SvgText>
          ))}
        </Svg>
      )}
    </View>
  );
}

const st = StyleSheet.create({
  backupNote: { fontSize: 13, color: C.muted, paddingHorizontal: 16, marginTop: -10, lineHeight: 18 },
  content: { padding: 24, paddingTop: 16, gap: 20 },
  title: { fontSize: 32, fontWeight: '800', color: C.ink },
  sub: { fontSize: 15, color: C.muted, lineHeight: 21 },
  footnote: { fontSize: 13, color: C.muted },
  card: { backgroundColor: C.white, borderRadius: 24, borderWidth: 1, borderColor: C.line, padding: 20, gap: 14 },
  cardHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  row6: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  row8: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  wordName: { fontSize: 17, fontWeight: '600', color: C.ink },
  picker: { borderRadius: 14, borderWidth: 1, borderColor: C.line, overflow: 'hidden' },
  pickItem: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 14 },
  pickText: { fontSize: 16, color: C.ink },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
  bars: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, height: 110 },
  barCol: { flex: 1, alignItems: 'center', gap: 4 },
  barNum: { fontSize: 12, color: C.muted },
  today: { color: C.ink, fontWeight: '600' },
});
