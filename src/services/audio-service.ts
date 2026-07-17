import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';

import type { AudioService } from '@/domain/repositories';

export class ExpoAudioService implements AudioService {
  private readonly player = createAudioPlayer(null);
  private currentUri: string | null = null;

  async configure() {
    await setAudioModeAsync({
      playsInSilentMode: true,
      shouldPlayInBackground: false,
      interruptionMode: 'doNotMix',
    });
  }

  async play(uri: string | null) {
    if (!uri) throw new Error('この単語の音声は準備中です。');
    this.player.pause();
    if (this.currentUri !== uri) {
      this.player.replace({ uri });
      this.currentUri = uri;
    }
    await this.player.seekTo(0);
    this.player.play();
  }

  stop() {
    this.player.pause();
  }

  dispose() {
    this.player.remove();
  }
}
