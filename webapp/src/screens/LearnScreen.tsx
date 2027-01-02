import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { t, tn } from '../i18n';
import {
  ArticleChip, Card, fitSize, Logo, PrimaryButton, ProgressBar, ScheduleTimeline, SectionLabel, SentencePlayer, TipBox,
} from '../components';
import { isLearnable, isNew, pluralLine, articlePrefix } from '../scheduler';
import { useStore } from '../store';
import { ARTICLE_STYLE, C } from '../theme';

export default function LearnScreen() {
  const { words, learn, setTab } = useStore();
  const queue = words.filter(isLearnable);
  const word = queue[0];
  const unpicked = words.filter((w) => isNew(w) && !w.queued).length;

  if (!word) {
    return (
      <View style={st.empty}>
        <Logo size={64} />
        <Text style={st.emptyTitle}>{unpicked > 0 ? t('Pick words to learn') : t("You've met every word")}</Text>
        <Text style={st.emptyText}>
          {unpicked > 0
            ? tn(unpicked, 'Choose from {n} word in the Words tab, or add your own.', 'Choose from {n} words in the Words tab, or add your own.')
            : t('Add your own words in the Words tab. Keep reviewing so the others stay strong.')}
        </Text>
        <View style={{ alignSelf: 'stretch', marginTop: 8 }}>
          <PrimaryButton title={t('Open Words')} onPress={() => setTab('words')} />
        </View>
      </View>
    );
  }

  // Progress through this session: words learned today out of today's + remaining picks.
  const learnedToday = words.filter(
    (w) => w.introducedAt !== undefined && new Date(w.introducedAt).toDateString() === new Date().toDateString(),
  ).length;
  const total = learnedToday + queue.length;
  const position = learnedToday + 1;

  return (
    <View style={{ flex: 1, backgroundColor: C.ground }}>
      <ScrollView contentContainerStyle={st.content}>
        <ProgressBar value={position - 1} total={total} label={`${position}/${total}`} />
        <SectionLabel>{`${word.topic} · ${t('New word')}`}</SectionLabel>

        <Card>
          <ArticleChip article={word.article} showGender />
          <View style={{ gap: 6 }}>
            <Text style={[st.german, { fontSize: fitSize(articlePrefix(word) + word.german, 38, 13) }]} numberOfLines={1} adjustsFontSizeToFit>
              <Text style={{ color: ARTICLE_STYLE[word.article].color }}>{articlePrefix(word)}</Text>
              {word.german}
            </Text>
            <Text style={st.sub}>
              {word.english} · {pluralLine(word)}
            </Text>
          </View>
          <SentencePlayer word={word} />
          {word.tip && <TipBox text={word.tip} />}
        </Card>

        <View style={{ gap: 14 }}>
          <SectionLabel>{t('Your review schedule')}</SectionLabel>
          <ScheduleTimeline />
          <Text style={st.sub}>{t("Each review lands just as you're about to forget — that's when a memory sticks best.")}</Text>
        </View>
      </ScrollView>
      <View style={st.footer}>
        <PrimaryButton title={t('Got it · next word')} onPress={() => learn(word.id)} />
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  content: { padding: 24, paddingTop: 16, gap: 20 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  german: { fontSize: 38, fontWeight: '800', color: C.ink, letterSpacing: -0.5 },
  sub: { fontSize: 15, color: C.muted, lineHeight: 21 },
  divider: { height: 1, backgroundColor: C.line },
  english: { fontSize: 20, fontWeight: '600', color: C.ink },
  footer: { paddingHorizontal: 24, paddingVertical: 12, backgroundColor: C.ground },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 16, backgroundColor: C.ground },
  emptyTitle: { fontSize: 26, fontWeight: '800', color: C.ink, textAlign: 'center' },
  emptyText: { fontSize: 16, color: C.muted, textAlign: 'center', lineHeight: 22 },
});
