// Sesli okuma (metinden konuşmaya) — TUS ARENA
// expo-speech: Android/iOS'ta cihazın yerleşik TTS motorunu, web'de Web Speech API'yi kullanır.
import * as Speech from 'expo-speech';

let speaking = false;

export const speakQuestionAudio = (
  text: string,
  onStart?: () => void,
  onEnd?: () => void
): boolean => {
  try {
    Speech.stop();
    const finish = () => {
      speaking = false;
      if (onEnd) onEnd();
    };
    // Android TTS motorunun metin uzunluk sınırı var; aşılırsa okuma hiç başlamaz.
    const max = Speech.maxSpeechInputLength || 4000;
    const safeText = text.length > max ? text.slice(0, max - 1) : text;
    Speech.speak(safeText, {
      language: 'tr-TR',
      rate: 1.0,
      pitch: 1.0,
      onStart: () => {
        speaking = true;
        if (onStart) onStart();
      },
      onDone: finish,
      onStopped: finish,
      onError: finish,
    });
    return true;
  } catch {
    speaking = false;
    return false;
  }
};

export const stopQuestionAudio = () => {
  speaking = false;
  Speech.stop().catch(() => {});
};

export const isAudioSpeaking = (): boolean => speaking;
