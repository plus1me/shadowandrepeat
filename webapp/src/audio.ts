import {
  AudioPlayer, createAudioPlayer, requestRecordingPermissionsAsync, setAudioModeAsync,
} from 'expo-audio';
import * as Speech from 'expo-speech';
import { fullForm, Word } from './scheduler';

// Where recordings are kept depends on the platform: files on the phone
// (recordingStore.ts), the browser's own database on the web (recordingStore.web.ts).
import { recordingExists, recordingUri } from './recordingStore';
export { deleteRecording, initRecordings, keepRecording, recordingExists, recordingUri } from './recordingStore';
export { listRecordings, readRecording, writeRecording } from './recordingStore';

// MARK: Playback
//
// Everything plays through one queue, so a new sound always cancels the previous one
// and "word, then example sentence" can play back-to-back.

type Clip = { kind: 'rec'; name: string } | { kind: 'tts'; text: string };

let player: AudioPlayer | null = null;
let sequence = 0;
/** True while the system voice is speaking, so we only send "stop" when there is something to stop. */
let speaking = false;
/** Checks whether a recording has ended (the web player doesn't always send a "finished" event). */
let endPoll: ReturnType<typeof setInterval> | undefined;

function clearEndPoll() {
  if (endPoll) clearInterval(endPoll);
  endPoll = undefined;
}

/**
 * Plays one clip and calls onEnd exactly once when it finishes.
 * - Recordings get a fresh player each time: re-using a player that has just reached
 *   its end can leave the next clip silent on iOS.
 * - A safety timer moves on if the "finished" event never arrives, so the list never stalls.
 */
function playClip(clip: Clip, onEnd: () => void) {
  let finished = false;
  let guard: ReturnType<typeof setTimeout> | undefined;
  const finish = () => {
    if (finished) return;
    finished = true;
    if (guard) clearTimeout(guard);
    clearEndPoll();
    onEnd();
  };

  if (clip.kind === 'rec') {
    player?.remove();
    const p = createAudioPlayer(recordingUri(clip.name));
    player = p;
    p.addListener('playbackStatusUpdate', (status) => {
      if (status.didJustFinish) finish();
    });
    p.play();
    clearEndPoll();
    endPoll = setInterval(() => {
      try {
        if (p.currentStatus?.didJustFinish) finish();
      } catch {
        clearEndPoll();
      }
    }, 250);
    guard = setTimeout(finish, 30_000);
  } else {
    speaking = true;
    Speech.speak(clip.text, {
      language: 'de-DE',
      rate: 0.85,
      onDone: () => {
        speaking = false;
        finish();
      },
      onError: () => {
        speaking = false;
        finish();
      },
      onStopped: () => {
        speaking = false;
      },
    });
    // Roughly how long the sentence takes, plus headroom.
    guard = setTimeout(finish, 6_000 + clip.text.length * 150);
  }
}

/** Stops whatever is playing and cancels any queued clips. */
export function stopPlayback() {
  sequence += 1;
  clearEndPoll();
  player?.pause();
  if (speaking) {
    speaking = false;
    Speech.stop();
  }
}

/** Plays clips back-to-back; calls onDone after the last one, unless something else started playing. */
function playSequence(clips: Clip[], onDone?: () => void, endPause = 0) {
  stopPlayback();
  const mine = sequence;
  const step = (i: number) => {
    if (mine !== sequence) return;
    if (i >= clips.length) {
      if (onDone) setTimeout(() => mine === sequence && onDone(), endPause);
      return;
    }
    playClip(clips[i], () => {
      if (mine !== sequence) return;
      setTimeout(() => step(i + 1), i + 1 < clips.length ? 700 : 0);
    });
  };
  // A short beat after "stop", so the audio system is ready before the next clip starts.
  setTimeout(() => step(0), 150);
}

// Only the example sentence can have your own recording; the word itself uses the system voice.
const wordClip = (w: Word): Clip => ({ kind: 'tts', text: fullForm(w) });

const exampleClip = (w: Word): Clip | null => {
  if (w.exampleAudio && recordingExists(w.exampleAudio)) return { kind: 'rec', name: w.exampleAudio };
  return w.example.trim() ? { kind: 'tts', text: w.example } : null;
};

export function playRecording(name: string) {
  playSequence([{ kind: 'rec', name }]);
}

/** The word in the German system voice. */
export function sayWord(w: Word) {
  playSequence([wordClip(w)]);
}

export function sayExample(w: Word) {
  const clip = exampleClip(w);
  if (clip) playSequence([clip]);
}

/** The example sentence (your recording if you made one); the word itself if there's no sentence. */
export function saySentence(w: Word) {
  playSequence([exampleClip(w) ?? wordClip(w)]);
}

/**
 * Listen list: plays the sentence `times` times (your recording if you made one),
 * then calls onDone after a short pause so the next word can start by itself.
 */
export function listenTo(w: Word, times: number, onDone: () => void) {
  const clip = exampleClip(w) ?? wordClip(w);
  playSequence(Array.from({ length: Math.max(1, times) }, () => clip), onDone, 1500);
}

/** True when the sentence will play your own recording. */
export const hasOwnSentence = (w: Word) => !!w.exampleAudio && recordingExists(w.exampleAudio);

export function sayText(text: string) {
  playSequence([{ kind: 'tts', text }]);
}

// MARK: Audio session

export async function configurePlayback() {
  try {
    await setAudioModeAsync({ playsInSilentMode: true, allowsRecording: false });
  } catch {
    // Not fatal: playback still works with the default session.
  }
}

export async function prepareForRecording(): Promise<boolean> {
  const { granted } = await requestRecordingPermissionsAsync();
  if (!granted) return false;
  await setAudioModeAsync({ playsInSilentMode: true, allowsRecording: true });
  return true;
}
