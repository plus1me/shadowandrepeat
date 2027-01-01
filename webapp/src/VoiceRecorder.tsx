import { Ionicons } from '@expo/vector-icons';
import { RecordingPresets, useAudioRecorder, useAudioRecorderState } from 'expo-audio';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Alert } from './dialogs';
import { configurePlayback, keepRecording, playRecording, prepareForRecording, sayText } from './audio';
import { C } from './theme';

/**
 * Record / replay / delete one clip. `value` is the stored file name.
 * Calls `onChange` with a new file name after a recording, or undefined after delete.
 */
export function VoiceRecorder({
  label, hint, value, fileStem, fallbackText, disabled, onRecordingChange, onChange,
}: {
  label?: string;
  hint: string;
  value?: string;
  fileStem: string;
  /** Spoken by the system voice so the user can compare. */
  fallbackText: string;
  disabled?: boolean;
  onRecordingChange?: (recording: boolean) => void;
  onChange: (name: string | undefined) => void;
}) {
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const state = useAudioRecorderState(recorder, 200);
  const [busy, setBusy] = useState(false);
  const recording = state.isRecording;

  const start = async () => {
    try {
      setBusy(true);
      const ok = await prepareForRecording();
      if (!ok) {
        Alert.alert('Microphone access needed', 'Allow microphone access in Settings to record your voice.');
        return;
      }
      await recorder.prepareToRecordAsync();
      recorder.record();
      onRecordingChange?.(true);
    } catch {
      Alert.alert('Could not start recording', 'Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const stop = async () => {
    try {
      setBusy(true);
      await recorder.stop();
      onRecordingChange?.(false);
      await configurePlayback();
      if (!recorder.uri) return;
      // A fresh name every time, so the player never serves an old clip from cache.
      const name = await keepRecording(recorder.uri, `${fileStem}-${Date.now()}.m4a`);
      onChange(name);
    } catch {
      Alert.alert('Could not save the recording', 'Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const seconds = Math.floor((state.durationMillis ?? 0) / 1000);

  return (
    <View style={st.box}>
      {label && <Text style={st.label}>{label}</Text>}
      <Text style={st.hint}>{hint}</Text>

      <View style={st.row}>
        {recording ? (
          <Pressable accessibilityRole="button" accessibilityLabel="Stop recording" onPress={stop} style={[st.recBtn, st.stopBtn]}>
            <View style={st.stopSquare} />
            <Text style={[st.recText, { color: C.ink }]}>Stop · 0:{String(seconds).padStart(2, '0')}</Text>
          </Pressable>
        ) : (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={value ? 'Record sentence again' : 'Record sentence'}
            onPress={start}
            disabled={disabled || busy}
            style={[st.recBtn, (disabled || busy) && { opacity: 0.4 }]}
          >
            <Ionicons name="mic" size={18} color={C.onAccent} />
            <Text style={st.recText}>{value ? 'Record again' : 'Record sentence'}</Text>
          </Pressable>
        )}

        {!recording && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={value ? 'Play your recording' : 'Hear the system voice'}
            onPress={() => (value ? playRecording(value) : sayText(fallbackText))}
            disabled={!value && !fallbackText.trim()}
            style={[st.iconBtn, !value && !fallbackText.trim() && { opacity: 0.4 }]}
          >
            <Ionicons name="play" size={18} color={C.ink} />
          </Pressable>
        )}
        {value && !recording && (
          <Pressable accessibilityRole="button" accessibilityLabel="Delete your recording" onPress={() => onChange(undefined)} style={st.iconBtn}>
            <Ionicons name="trash-outline" size={19} color={C.orange} />
          </Pressable>
        )}
      </View>
      <Text style={st.status}>
        {recording ? 'Recording…' : value ? 'Your recording · plays in reviews and the routine' : 'No recording yet · the system voice is used'}
      </Text>
    </View>
  );
}

const st = StyleSheet.create({
  box: { gap: 12 },
  label: { fontSize: 15, fontWeight: '700', color: C.ink },
  hint: { fontSize: 15, lineHeight: 21, color: C.ink },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  recBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 46,
    paddingHorizontal: 16, borderRadius: 12, backgroundColor: C.blue,
  },
  stopBtn: { backgroundColor: C.orangeTint, borderWidth: 1.5, borderColor: C.orange },
  stopSquare: { width: 12, height: 12, borderRadius: 2, backgroundColor: C.orange },
  recText: { fontSize: 15, fontWeight: '800', color: C.onAccent },
  iconBtn: {
    width: 46, height: 46, borderRadius: 12, alignItems: 'center', justifyContent: 'center',
    backgroundColor: C.inset, borderWidth: 1, borderColor: C.inputLine,
  },
  status: { fontSize: 12, color: C.muted },
});
