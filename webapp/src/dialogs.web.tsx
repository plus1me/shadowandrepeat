import { useEffect, useState } from 'react';
import { t } from './i18n';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { C } from './theme';

// Web: browsers (and embedded pages) can block window.alert/confirm, so dialogs are drawn
// inside the app by <DialogHost />, mounted once in App.tsx. Same call shape as the phone.

export type DialogButton = { text: string; style?: 'default' | 'cancel' | 'destructive'; onPress?: () => void };
type Dialog = { title: string; message?: string; buttons: DialogButton[] };

let show: ((d: Dialog) => void) | null = null;
const waiting: Dialog[] = [];

export const Alert = {
  alert(title: string, message?: string, buttons?: DialogButton[]) {
    const d = { title, message, buttons: buttons?.length ? buttons : [{ text: t('OK') }] };
    if (show) show(d);
    else waiting.push(d);
  },
};

export function DialogHost() {
  const [dialog, setDialog] = useState<Dialog | null>(null);

  useEffect(() => {
    show = setDialog;
    const first = waiting.shift();
    if (first) setDialog(first);
    return () => {
      show = null;
    };
  }, []);

  if (!dialog) return null;
  const pick = (b: DialogButton) => {
    setDialog(null);
    b.onPress?.();
  };
  const cancel = dialog.buttons.find((b) => b.style === 'cancel');

  return (
    <Modal visible transparent animationType="fade" onRequestClose={() => pick(cancel ?? { text: '' })}>
      <View style={st.backdrop}>
        <View style={st.box} accessibilityRole="alert">
          <Text style={st.title}>{dialog.title}</Text>
          {!!dialog.message && <Text style={st.message}>{dialog.message}</Text>}
          <View style={st.buttons}>
            {dialog.buttons.map((b) => (
              <Pressable
                key={b.text}
                accessibilityRole="button"
                onPress={() => pick(b)}
                style={[st.btn, b.style === 'cancel' ? st.btnCancel : b.style === 'destructive' ? st.btnDanger : st.btnMain]}
              >
                <Text style={[st.btnText, { color: b.style === 'cancel' ? C.ink : b.style === 'destructive' ? C.orange : C.onAccent }]}>
                  {b.text}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const st = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center', padding: 24 },
  box: { width: '100%', maxWidth: 380, backgroundColor: C.white, borderRadius: 18, borderWidth: 1, borderColor: C.line, padding: 20, gap: 10 },
  title: { fontSize: 18, fontWeight: '800', color: C.ink },
  message: { fontSize: 15, lineHeight: 21, color: C.muted },
  buttons: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end', gap: 8, marginTop: 8 },
  btn: { minHeight: 44, paddingHorizontal: 16, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  btnMain: { backgroundColor: C.blue },
  btnCancel: { backgroundColor: C.inset, borderWidth: 1, borderColor: C.inputLine },
  btnDanger: { backgroundColor: C.orangeTint, borderWidth: 1, borderColor: C.orange },
  btnText: { fontSize: 15, fontWeight: '700' },
});
