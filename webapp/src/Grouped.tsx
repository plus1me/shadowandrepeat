import { Ionicons } from '@expo/vector-icons';
import { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { C } from './theme';

// Grouped list (iOS-settings style): a small caps header and rows inside one card.

export function Group({ title, right, children }: { title: string; right?: ReactNode; children: ReactNode }) {
  return (
    <View style={{ gap: 8 }}>
      <View style={st.groupHead}>
        <Text style={st.groupTitle}>{title.toUpperCase()}</Text>
        {right}
      </View>
      <View style={st.group}>{children}</View>
    </View>
  );
}

export function Row({
  label, value, onPress, last, strong, dim, trailing,
}: {
  label: string;
  value?: string;
  onPress?: () => void;
  last?: boolean;
  strong?: boolean;
  dim?: boolean;
  trailing?: ReactNode;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [st.row, pressed && { backgroundColor: C.inset }]}
    >
      <View style={[st.rowInner, !last && st.rowLine]}>
        <Text style={[st.rowLabel, strong && { fontWeight: '700' }, dim && { color: C.muted }]} numberOfLines={1}>
          {label}
        </Text>
        {!!value && <Text style={st.rowValue}>{value}</Text>}
        {trailing ?? <Ionicons name="chevron-forward" size={16} color={C.curveGrey} />}
      </View>
    </Pressable>
  );
}

const st = StyleSheet.create({
  groupHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16 },
  groupTitle: { fontSize: 13, fontWeight: '700', letterSpacing: 0.6, color: C.muted },
  group: { backgroundColor: C.white, borderRadius: 16, borderWidth: 1, borderColor: C.line, overflow: 'hidden' },
  row: { paddingLeft: 16 },
  rowInner: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 54, paddingRight: 16 },
  rowLine: { borderBottomWidth: 1, borderBottomColor: C.line },
  rowLabel: { flex: 1, fontSize: 16, color: C.ink },
  rowValue: { fontSize: 14, color: C.muted },
});
