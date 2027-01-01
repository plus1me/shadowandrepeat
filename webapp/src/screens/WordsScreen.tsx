import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Alert } from '../dialogs';
import { PrimaryButton } from '../components';
import { articlePrefix, fullForm, isLearnable, isNew, Word } from '../scheduler';
import { useStore } from '../store';
import { ARTICLE_STYLE, C } from '../theme';
import EditWordScreen, { blankWord } from './EditWordScreen';
import ListenScreen from './ListenScreen';

type Filter = 'all' | 'list' | 'notPicked' | 'picked' | 'learning';

/**
 * Browse all words: pick what to learn, manage your remember list,
 * edit or delete words, or add your own. "Select" lets you act on many words at once.
 */
export default function WordsScreen() {
  const { words, setQueued, setStarred, stopLearning, deleteWords, deletedCount, restoreDeleted, setTab } = useStore();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [editing, setEditing] = useState<{ word: Word; isNew: boolean } | null>(null);
  const [selecting, setSelecting] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [listenOpen, setListenOpen] = useState(false);

  const picked = words.filter(isLearnable).length;
  const listCount = words.filter((w) => w.starred).length;

  const filters: { key: Filter; label: string }[] = [
    { key: 'all', label: 'All' },
    { key: 'list', label: `★ Remember list${listCount ? ` · ${listCount}` : ''}` },
    { key: 'notPicked', label: 'Not picked' },
    { key: 'picked', label: 'Picked' },
    { key: 'learning', label: 'Learning' },
  ];

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return words
      .filter((w) => {
        if (filter === 'list' && !w.starred) return false;
        if (filter === 'notPicked' && !(isNew(w) && !w.queued)) return false;
        if (filter === 'picked' && !isLearnable(w)) return false;
        if (filter === 'learning' && isNew(w)) return false;
        if (!q) return true;
        return [w.german, w.english, w.example, w.topic].some((f) => f.toLowerCase().includes(q));
      })
      .sort((a, b) => a.order - b.order);
  }, [words, query, filter]);

  const groups = useMemo(() => {
    const byTopic = new Map<string, Word[]>();
    for (const w of visible) byTopic.set(w.topic, [...(byTopic.get(w.topic) ?? []), w]);
    return [...byTopic.entries()];
  }, [visible]);

  // MARK: Selection

  const toggleSelect = (id: string) =>
    setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  const allVisibleSelected = visible.length > 0 && visible.every((w) => selected.includes(w.id));
  const stopSelecting = () => {
    setSelecting(false);
    setSelected([]);
  };

  const bulk = (fn: (ids: string[]) => void) => {
    if (!selected.length) return;
    fn(selected);
    stopSelecting();
  };

  const selectedLearning = words.filter((w) => selected.includes(w.id) && (!isNew(w) || w.queued)).length;
  const confirmStopLearning = () => {
    if (!selectedLearning) return;
    Alert.alert(
      `Stop learning ${selectedLearning} word${selectedLearning === 1 ? '' : 's'}?`,
      'They leave your reviews and go back to "not picked". Their review progress is reset. The words themselves stay.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Stop learning', style: 'destructive', onPress: () => bulk(stopLearning) },
      ],
    );
  };

  const confirmBulkDelete = () => {
    if (!selected.length) return;
    const n = selected.length;
    Alert.alert(
      `Delete ${n} word${n === 1 ? '' : 's'}?`,
      'Their progress and recordings are removed. Built-in words can be restored later.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: () => bulk(deleteWords) },
      ],
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: C.ground }}>
      <ScrollView contentContainerStyle={st.content} keyboardShouldPersistTaps="handled">
        <View style={st.header}>
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={st.title}>Words</Text>
            <Text style={st.sub}>
              {selecting ? `${selected.length} selected` : 'Pick what to learn, star words to remember, edit or add your own'}
            </Text>
          </View>
          {!selecting && (
            <Pressable accessibilityRole="button" accessibilityLabel="Open listen list" onPress={() => setListenOpen(true)} style={st.headIcon}>
              <Ionicons name="headset-outline" size={24} color={C.blue} />
            </Pressable>
          )}
          <Pressable
            accessibilityRole="button"
            onPress={() => (selecting ? stopSelecting() : setSelecting(true))}
            style={st.selectBtn}
          >
            <Text style={st.selectText}>{selecting ? 'Done' : 'Select'}</Text>
          </Pressable>
          {!selecting && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Add a new word"
              onPress={() => setEditing({ word: blankWord(), isNew: true })}
              style={st.addBtn}
            >
              <Ionicons name="add" size={26} color={C.onAccent} />
            </Pressable>
          )}
        </View>

        <View style={st.search}>
          <Ionicons name="search" size={18} color={C.muted} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search German or English"
            placeholderTextColor={C.curveGrey}
            accessibilityLabel="Search words"
            autoCorrect={false}
            autoCapitalize="none"
            style={st.searchInput}
          />
          {!!query && (
            <Pressable accessibilityLabel="Clear search" onPress={() => setQuery('')} style={st.clear}>
              <Ionicons name="close-circle" size={18} color={C.muted} />
            </Pressable>
          )}
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={st.filters}>
          {filters.map((f) => {
            const on = filter === f.key;
            return (
              <Pressable
                key={f.key}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
                onPress={() => setFilter(f.key)}
                style={[st.filter, on && st.filterOn]}
              >
                <Text style={[st.filterText, on && { color: C.onAccent }]}>{f.label}</Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {filter === 'list' && !selecting && (
          <View style={st.listNote}>
            <Ionicons name="star" size={18} color={C.yellowInk} />
            <Text style={st.listNoteText}>
              {listCount
                ? 'Extra practice and the 3-6-9 routine use these words. Tap ☆ on any word to add or remove it.'
                : 'Your remember list is empty. Tap ☆ next to a word, or use Select to add several at once.'}
            </Text>
          </View>
        )}

        {selecting && visible.length > 0 && (
          <Pressable
            accessibilityRole="button"
            onPress={() => setSelected(allVisibleSelected ? [] : visible.map((w) => w.id))}
            style={st.selectAll}
          >
            <Ionicons name={allVisibleSelected ? 'checkmark-circle' : 'ellipse-outline'} size={22} color={C.blue} />
            <Text style={st.selectAllText}>{allVisibleSelected ? 'Deselect all' : `Select all ${visible.length}`}</Text>
          </Pressable>
        )}

        {groups.length === 0 && (
          <Text style={[st.sub, { textAlign: 'center', marginTop: 24 }]}>
            {filter === 'list' ? 'No words on your remember list yet.' : 'No words match. Tap + to add your own.'}
          </Text>
        )}

        {groups.map(([topic, list]) => {
          const pickable = list.filter(isNew);
          const allPicked = pickable.length > 0 && pickable.every((w) => w.queued);
          return (
            <View key={topic} style={{ gap: 8 }}>
              <View style={st.topicHead}>
                <Text style={st.topic}>{topic.toUpperCase()}</Text>
                {!selecting && pickable.length > 0 && (
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => setQueued(pickable.map((w) => w.id), !allPicked)}
                    style={st.topicAction}
                  >
                    <Text style={st.topicActionText}>{allPicked ? 'Unpick all' : 'Pick all'}</Text>
                  </Pressable>
                )}
              </View>
              <View style={st.list}>
                {list.map((w, i) => (
                  <WordRow
                    key={w.id}
                    word={w}
                    last={i === list.length - 1}
                    selecting={selecting}
                    selected={selected.includes(w.id)}
                    onSelect={() => toggleSelect(w.id)}
                    onTogglePick={() => setQueued([w.id], !w.queued)}
                    onToggleStar={() => setStarred([w.id], !w.starred)}
                    onEdit={() => setEditing({ word: w, isNew: false })}
                  />
                ))}
              </View>
            </View>
          );
        })}

        {deletedCount > 0 && !selecting && (
          <Pressable
            accessibilityRole="button"
            onPress={() =>
              Alert.alert('Restore deleted words?', `${deletedCount} built-in word${deletedCount === 1 ? '' : 's'} will come back.`, [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Restore', onPress: restoreDeleted },
              ])
            }
            style={st.restore}
          >
            <Ionicons name="arrow-undo-outline" size={16} color={C.blue} />
            <Text style={st.restoreText}>
              Restore {deletedCount} deleted built-in word{deletedCount === 1 ? '' : 's'}
            </Text>
          </Pressable>
        )}
      </ScrollView>

      {selecting ? (
        <View style={st.bulkBar}>
          <BulkButton icon="star" label="Add to list" disabled={!selected.length} onPress={() => bulk((ids) => setStarred(ids, true))} />
          <BulkButton icon="star-outline" label="Remove" disabled={!selected.length} onPress={() => bulk((ids) => setStarred(ids, false))} />
          <BulkButton icon="school-outline" label="Learn" disabled={!selected.length} onPress={() => bulk((ids) => setQueued(ids, true))} />
          <BulkButton icon="remove-circle-outline" label="Stop learning" disabled={!selectedLearning} onPress={confirmStopLearning} />
          <BulkButton icon="trash-outline" label="Delete" danger disabled={!selected.length} onPress={confirmBulkDelete} />
        </View>
      ) : (
        picked > 0 && (
          <View style={st.footer}>
            <PrimaryButton
              title={`Learn ${picked} picked word${picked === 1 ? '' : 's'}`}
              icon="arrow-forward"
              onPress={() => setTab('learn')}
            />
          </View>
        )
      )}

      {listenOpen && <ListenScreen onClose={() => setListenOpen(false)} />}
      {editing && <EditWordScreen word={editing.word} isNewWord={editing.isNew} onClose={() => setEditing(null)} />}
    </View>
  );
}

function BulkButton({
  icon, label, onPress, disabled, danger,
}: {
  icon: keyof typeof Ionicons.glyphMap; label: string; onPress: () => void; disabled?: boolean; danger?: boolean;
}) {
  const color = danger ? C.orangeInk : C.blueDark;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[st.bulkBtn, disabled && { opacity: 0.4 }]}
    >
      <Ionicons name={icon} size={22} color={color} />
      <Text style={[st.bulkText, { color }]} numberOfLines={2}>
        {label}
      </Text>
    </Pressable>
  );
}

function WordRow({
  word, last, selecting, selected, onSelect, onTogglePick, onToggleStar, onEdit,
}: {
  word: Word;
  last: boolean;
  selecting: boolean;
  selected: boolean;
  onSelect: () => void;
  onTogglePick: () => void;
  onToggleStar: () => void;
  onEdit: () => void;
}) {
  const learning = !isNew(word);
  const style = ARTICLE_STYLE[word.article];
  const hasVoice = !!word.wordAudio || !!word.exampleAudio;
  const name = fullForm(word);

  let left;
  if (selecting) {
    left = (
      <View style={st.check}>
        <Ionicons name={selected ? 'checkmark-circle' : 'ellipse-outline'} size={24} color={selected ? C.blue : C.curveGrey} />
      </View>
    );
  } else if (learning) {
    left = (
      <View style={st.check} accessible accessibilityLabel="Learning">
        <Ionicons name="school" size={20} color={C.teal} />
      </View>
    );
  } else {
    left = (
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked: word.queued }}
        accessibilityLabel={`Pick ${name} for learning`}
        onPress={onTogglePick}
        style={st.check}
      >
        <Ionicons name={word.queued ? 'checkbox' : 'square-outline'} size={24} color={word.queued ? C.blue : C.curveGrey} />
      </Pressable>
    );
  }

  return (
    <Pressable
      accessibilityRole={selecting ? 'checkbox' : 'button'}
      accessibilityState={selecting ? { checked: selected } : undefined}
      accessibilityHint={selecting ? undefined : 'Edit word and record your voice'}
      onPress={selecting ? onSelect : onEdit}
      style={[st.row, !last && st.rowLine, selected && { backgroundColor: C.blueTint }]}
    >
      {left}
      <View style={st.rowMain}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={st.word} numberOfLines={1}>
            <Text style={{ color: style.color, fontWeight: '700' }}>{articlePrefix(word)}</Text>
            {word.german}
          </Text>
          <Text style={st.meaning} numberOfLines={1}>
            {word.english}
            {learning ? ' · learning' : ''}
          </Text>
        </View>
        {hasVoice && <Ionicons name="mic" size={16} color={C.blue} accessibilityLabel="Has your recording" />}
        {word.custom && (
          <View style={st.mine}>
            <Text style={st.mineText}>mine</Text>
          </View>
        )}
      </View>
      {!selecting && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={word.starred ? `Remove ${name} from remember list` : `Add ${name} to remember list`}
          onPress={onToggleStar}
          hitSlop={4}
          style={st.star}
        >
          <Ionicons name={word.starred ? 'star' : 'star-outline'} size={22} color={word.starred ? C.yellow : C.curveGrey} />
        </Pressable>
      )}
    </Pressable>
  );
}

const st = StyleSheet.create({
  content: { padding: 24, paddingTop: 16, gap: 16, paddingBottom: 32 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { fontSize: 32, fontWeight: '800', color: C.ink },
  sub: { fontSize: 15, color: C.muted, lineHeight: 21 },
  selectBtn: { minHeight: 44, paddingHorizontal: 8, justifyContent: 'center' },
  headIcon: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  selectText: { fontSize: 16, fontWeight: '600', color: C.blue },
  addBtn: { width: 48, height: 48, borderRadius: 24, backgroundColor: C.blue, alignItems: 'center', justifyContent: 'center' },
  search: {
    flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 48, paddingLeft: 14, borderRadius: 14,
    backgroundColor: C.white, borderWidth: 1, borderColor: C.line,
  },
  searchInput: { flex: 1, fontSize: 16, color: C.ink, minHeight: 48 },
  clear: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  filters: { gap: 8 },
  filter: {
    minHeight: 36, paddingHorizontal: 14, borderRadius: 999, justifyContent: 'center',
    backgroundColor: C.white, borderWidth: 1, borderColor: C.line,
  },
  filterOn: { backgroundColor: C.blue, borderColor: C.blue },
  filterText: { fontSize: 14, fontWeight: '600', color: C.ink },
  listNote: {
    flexDirection: 'row', gap: 10, alignItems: 'flex-start', backgroundColor: C.yellowTint, borderRadius: 14,
    paddingHorizontal: 14, paddingVertical: 12,
  },
  listNoteText: { flex: 1, fontSize: 14, lineHeight: 20, color: C.yellowInk },
  selectAll: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44 },
  selectAllText: { fontSize: 15, fontWeight: '600', color: C.blue },
  topicHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  topic: { fontSize: 13, letterSpacing: 0.8, fontWeight: '600', color: C.muted },
  topicAction: { minHeight: 36, justifyContent: 'center', paddingHorizontal: 4 },
  topicActionText: { fontSize: 14, fontWeight: '600', color: C.blue },
  list: { backgroundColor: C.white, borderRadius: 20, borderWidth: 1, borderColor: C.line, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', paddingLeft: 4, minHeight: 60 },
  rowLine: { borderBottomWidth: 1, borderBottomColor: C.line },
  check: { width: 48, minHeight: 60, alignItems: 'center', justifyContent: 'center' },
  rowMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8 },
  word: { fontSize: 17, color: C.ink, fontWeight: '600' },
  meaning: { fontSize: 14, color: C.muted },
  mine: { backgroundColor: C.yellowTint, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2 },
  mineText: { fontSize: 11, fontWeight: '700', color: C.yellowInk },
  star: { width: 52, minHeight: 60, alignItems: 'center', justifyContent: 'center' },
  restore: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, minHeight: 44 },
  restoreText: { fontSize: 14, fontWeight: '600', color: C.blue },
  footer: { paddingHorizontal: 24, paddingVertical: 12, backgroundColor: C.ground, borderTopWidth: 1, borderTopColor: C.line },
  bulkBar: {
    flexDirection: 'row', paddingHorizontal: 8, paddingVertical: 8, backgroundColor: C.white,
    borderTopWidth: 1, borderTopColor: C.line,
  },
  bulkBtn: { flex: 1, minHeight: 56, alignItems: 'center', justifyContent: 'center', gap: 4, borderRadius: 12 },
  bulkText: { fontSize: 12, fontWeight: '600', textAlign: 'center', lineHeight: 14 },
});
