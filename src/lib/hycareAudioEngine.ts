// src/lib/hycareAudioEngine.ts
/**
 * HyCare Persistent HTML5 Audio & Voiceover Engine
 *
 * Uses pre-rendered WAV assets via direct HTMLAudioElement playback (avoiding
 * Chromium's aggressive Web Audio suspension on fresh page load) with smooth
 * 60fps requestAnimationFrame volume ducking and automatic Web Speech Tier-2 fallback.
 */

export interface HyCareAudioState {
  isInitialized: boolean;
  isPlayingBgm: boolean;
  isMuted: boolean;
  isAutoplayBlocked: boolean;
  isVoiceoverActive: boolean;
  activeVoiceoverLabel: string | null;
}

type AudioListener = (state: HyCareAudioState) => void;
type VoiceoverKey = 'WELCOME' | 'LOGIN';

const AUDIO_URLS = {
  BGM: '/audio/hycare-ambient-bgm.wav',
  WELCOME: '/audio/welcome-to-hycare.wav',
  LOGIN: '/audio/lets-get-into-work.wav',
  CHIME: '/audio/login-chime.wav',
} as const;

const VOICEOVER_META: Record<
  VoiceoverKey,
  { fallbackText: string; label: string; rate: number; pitch: number }
> = {
  WELCOME: {
    fallbackText: 'Welcome to High Care.',
    label: 'Welcome to HyCare',
    rate: 0.95,
    pitch: 1.04,
  },
  LOGIN: {
    fallbackText: "Let's get into work.",
    label: "Let's get into work",
    rate: 0.98,
    pitch: 1.05,
  },
};

const BGM_NORMAL_VOL = 0.42;
const BGM_DUCKED_VOL = 0.06;
const CHIME_VOL = 0.45;
const WELCOME_WATCHDOG_MS = 2600;
const LOGIN_WATCHDOG_MS = 2600;
const SPEECH_START_TIMEOUT_MS = 650;
const SPEECH_WATCHDOG_MS = 4000;

class HyCareAudioEngine {
  private bgmAudio: HTMLAudioElement | null = null;
  private welcomeAudio: HTMLAudioElement | null = null;
  private loginAudio: HTMLAudioElement | null = null;
  private chimeAudio: HTMLAudioElement | null = null;

  private rampRafId: number | null = null;
  private voSeq = 0;
  private watchdogTimerId: number | null = null;
  private releaseTimerId: number | null = null;
  private speechStartTimerId: number | null = null;
  private activeUtterance: SpeechSynthesisUtterance | null = null;

  private openingAttempted = false;
  private openingVoInFlight = false;
  private hasPlayedOpeningVo = false;
  private hasSupersededOpeningVo = false;

  private listeners = new Set<AudioListener>();
  private state: HyCareAudioState = {
    isInitialized: false,
    isPlayingBgm: false,
    isMuted: false,
    isAutoplayBlocked: false,
    isVoiceoverActive: false,
    activeVoiceoverLabel: null,
  };

  public getState(): HyCareAudioState {
    return { ...this.state };
  }

  public subscribe(listener: AudioListener): () => void {
    this.listeners.add(listener);
    listener(this.getState());
    return () => {
      this.listeners.delete(listener);
    };
  }

  private setState(partial: Partial<HyCareAudioState>): void {
    this.state = { ...this.state, ...partial };
    const snapshot = this.getState();
    for (const listener of this.listeners) {
      try {
        listener(snapshot);
      } catch (err) {
        console.warn('[HyCareAudio] Listener error:', err);
      }
    }
  }

  private isBrowser(): boolean {
    return typeof window !== 'undefined' && typeof Audio !== 'undefined';
  }

  private ensureAudioElements(): boolean {
    if (!this.isBrowser()) return false;
    if (this.bgmAudio && this.welcomeAudio && this.loginAudio && this.chimeAudio) {
      return true;
    }

    try {
      const bgm = new Audio(AUDIO_URLS.BGM);
      bgm.loop = true;
      bgm.preload = 'auto';
      bgm.volume = this.state.isMuted
        ? 0
        : this.state.isVoiceoverActive
        ? BGM_DUCKED_VOL
        : BGM_NORMAL_VOL;
      bgm.onplay = () => this.setState({ isPlayingBgm: true });
      bgm.onpause = () => this.setState({ isPlayingBgm: false });

      const welcome = new Audio(AUDIO_URLS.WELCOME);
      welcome.preload = 'auto';
      welcome.volume = 1.0;

      const login = new Audio(AUDIO_URLS.LOGIN);
      login.preload = 'auto';
      login.volume = 1.0;

      const chime = new Audio(AUDIO_URLS.CHIME);
      chime.preload = 'auto';
      chime.volume = CHIME_VOL;

      this.bgmAudio = bgm;
      this.welcomeAudio = welcome;
      this.loginAudio = login;
      this.chimeAudio = chime;

      bgm.load();
      welcome.load();
      login.load();
      chime.load();

      this.setState({ isInitialized: true });
      return true;
    } catch (err) {
      console.warn('[HyCareAudio] Failed to initialize audio elements:', err);
      return false;
    }
  }

  private clampVol(value: number): number {
    return Math.max(0, Math.min(1, value));
  }

  private cancelVolumeRamp(): void {
    if (this.rampRafId !== null && this.isBrowser()) {
      window.cancelAnimationFrame(this.rampRafId);
      this.rampRafId = null;
    }
  }

  /**
   * Smooth 60fps cubic ease-out volume interpolation on bgmAudio.
   */
  private rampBgmVolume(targetVol: number, durationMs: number): void {
    if (!this.isBrowser() || !this.bgmAudio) return;

    this.cancelVolumeRamp();
    const audio = this.bgmAudio;
    const clampedTarget = this.clampVol(targetVol);
    const startVol = audio.volume;

    if (durationMs <= 0 || Math.abs(clampedTarget - startVol) < 0.002) {
      audio.volume = clampedTarget;
      return;
    }

    const startTime = performance.now();

    const step = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / durationMs);
      // Smooth ease-out curve
      const eased = 1 - Math.pow(1 - t, 3);
      audio.volume = this.clampVol(startVol + (clampedTarget - startVol) * eased);

      if (t < 1) {
        this.rampRafId = window.requestAnimationFrame(step);
      } else {
        this.rampRafId = null;
      }
    };

    this.rampRafId = window.requestAnimationFrame(step);
  }

  private duckBgm(durationMs = 150): void {
    if (this.state.isMuted) return;
    this.rampBgmVolume(BGM_DUCKED_VOL, durationMs);
  }

  private unduckBgm(durationMs = 750): void {
    if (this.state.isMuted) return;
    this.rampBgmVolume(BGM_NORMAL_VOL, durationMs);
  }

  private clearVoTimers(): void {
    if (!this.isBrowser()) return;
    if (this.watchdogTimerId !== null) {
      window.clearTimeout(this.watchdogTimerId);
      this.watchdogTimerId = null;
    }
    if (this.releaseTimerId !== null) {
      window.clearTimeout(this.releaseTimerId);
      this.releaseTimerId = null;
    }
    if (this.speechStartTimerId !== null) {
      window.clearTimeout(this.speechStartTimerId);
      this.speechStartTimerId = null;
    }
  }

  private stopVoiceElements(): void {
    for (const el of [this.welcomeAudio, this.loginAudio]) {
      if (!el) continue;
      el.onended = null;
      el.onerror = null;
      try {
        el.pause();
        el.currentTime = 0;
      } catch {
        // Ignore seek errors before metadata loads
      }
    }
    this.activeUtterance = null;
  }

  private async ensureBgmPlaying(): Promise<boolean> {
    if (!this.ensureAudioElements() || !this.bgmAudio || this.state.isMuted) {
      return false;
    }
    if (!this.bgmAudio.paused) {
      return true;
    }
    try {
      this.bgmAudio.volume = this.state.isVoiceoverActive
        ? BGM_DUCKED_VOL
        : BGM_NORMAL_VOL;
      await this.bgmAudio.play();
      this.setState({ isPlayingBgm: true, isAutoplayBlocked: false });
      return true;
    } catch {
      return false;
    }
  }

  private selectEnglishVoice(): SpeechSynthesisVoice | null {
    if (!this.isBrowser() || !('speechSynthesis' in window)) return null;
    const voices = window.speechSynthesis.getVoices();
    if (!voices || voices.length === 0) return null;

    const preferredPatterns = [
      /Microsoft Aria Online/i,
      /Microsoft Jenny Online/i,
      /Microsoft Guy Online/i,
      /Google US English/i,
      /Google UK English/i,
      /Samantha/i,
      /Daniel/i,
      /Microsoft Zira/i,
      /Microsoft David/i,
    ];

    for (const regex of preferredPatterns) {
      const match = voices.find((v) => regex.test(v.name));
      if (match) return match;
    }

    return voices.find((v) => /^en[-_]/i.test(v.lang)) || voices[0] || null;
  }

  /**
   * Tier-2 Fallback using Web Speech API (NEVER calls speechSynthesis.cancel() first
   * to avoid Chromium silent cancellation race on initial load).
   */
  private trySpeechSynthesisFallback(
    key: VoiceoverKey,
    seq: number,
    isOpening: boolean,
    onFinish: () => void
  ): Promise<boolean> {
    if (!this.isBrowser() || !('speechSynthesis' in window) || this.state.isMuted) {
      return Promise.resolve(false);
    }

    return new Promise<boolean>((resolve) => {
      let started = false;
      const meta = VOICEOVER_META[key];

      const settleFailed = () => {
        if (started) return;
        if (this.speechStartTimerId !== null) {
          window.clearTimeout(this.speechStartTimerId);
          this.speechStartTimerId = null;
        }
        resolve(false);
      };

      try {
        const utterance = new SpeechSynthesisUtterance(meta.fallbackText);
        const voice = this.selectEnglishVoice();
        if (voice) {
          utterance.voice = voice;
          utterance.lang = voice.lang || 'en-US';
        } else {
          utterance.lang = 'en-US';
        }
        utterance.rate = meta.rate;
        utterance.pitch = meta.pitch;
        utterance.volume = 1.0;

        utterance.onstart = () => {
          if (seq !== this.voSeq) {
            settleFailed();
            return;
          }
          started = true;
          if (this.speechStartTimerId !== null) {
            window.clearTimeout(this.speechStartTimerId);
            this.speechStartTimerId = null;
          }
          if (isOpening) {
            this.hasPlayedOpeningVo = true;
          }
          this.setState({
            isAutoplayBlocked: false,
            isVoiceoverActive: true,
            activeVoiceoverLabel: meta.label,
          });
          this.watchdogTimerId = window.setTimeout(onFinish, SPEECH_WATCHDOG_MS);
          resolve(true);
        };

        utterance.onend = () => {
          if (started) onFinish();
          else settleFailed();
        };

        utterance.onerror = () => {
          if (started) onFinish();
          else settleFailed();
        };

        this.activeUtterance = utterance;
        window.speechSynthesis.speak(utterance);

        // If onstart hasn't fired within 650ms, treat as autoplay-blocked
        this.speechStartTimerId = window.setTimeout(
          settleFailed,
          SPEECH_START_TIMEOUT_MS
        );
      } catch {
        settleFailed();
      }
    });
  }

  /**
   * 2-Tier Voiceover Playback:
   * Tier 1: Direct HTMLAudioElement (/audio/welcome-to-hycare.wav or /audio/lets-get-into-work.wav)
   * Tier 2: Immediate Web Speech API fallback (no cancel() before speak)
   */
  private async playVoiceover(
    key: VoiceoverKey,
    isOpening = false
  ): Promise<boolean> {
    if (!this.isBrowser() || this.state.isMuted) return false;
    if (!this.ensureAudioElements()) return false;
    if (isOpening && this.hasSupersededOpeningVo) return false;

    this.voSeq += 1;
    const seq = this.voSeq;
    this.clearVoTimers();
    this.stopVoiceElements();

    const meta = VOICEOVER_META[key];
    const audioEl = key === 'WELCOME' ? this.welcomeAudio : this.loginAudio;
    const watchdogMs =
      key === 'WELCOME' ? WELCOME_WATCHDOG_MS : LOGIN_WATCHDOG_MS;

    const finishVoiceover = () => {
      if (seq !== this.voSeq) return;
      this.clearVoTimers();
      if (audioEl) {
        audioEl.onended = null;
        audioEl.onerror = null;
      }
      this.activeUtterance = null;
      this.setState({
        isVoiceoverActive: false,
        activeVoiceoverLabel: null,
      });

      this.releaseTimerId = window.setTimeout(() => {
        if (seq !== this.voSeq) return;
        this.unduckBgm(750);
      }, 120);
    };

    this.duckBgm(150);
    this.setState({
      isVoiceoverActive: true,
      activeVoiceoverLabel: meta.label,
    });

    // Tier 1: Direct HTML5 <audio> playback
    if (audioEl) {
      try {
        audioEl.currentTime = 0;
        audioEl.onended = finishVoiceover;
        audioEl.onerror = finishVoiceover;

        await audioEl.play();
        if (seq !== this.voSeq || (isOpening && this.hasSupersededOpeningVo)) {
          try {
            audioEl.pause();
            audioEl.currentTime = 0;
          } catch {
            // Ignore
          }
          return false;
        }

        if (isOpening) {
          this.hasPlayedOpeningVo = true;
        }
        this.setState({ isAutoplayBlocked: false });
        this.watchdogTimerId = window.setTimeout(finishVoiceover, watchdogMs);
        return true;
      } catch {
        audioEl.onended = null;
        audioEl.onerror = null;
      }
    }

    // Tier 2: Web Speech fallback (without prior cancel)
    const fallbackStarted = await this.trySpeechSynthesisFallback(
      key,
      seq,
      isOpening,
      finishVoiceover
    );
    if (fallbackStarted) {
      return true;
    }

    // Neither Tier 1 nor Tier 2 could play (browser blocked autoplay prior to user gesture)
    if (seq === this.voSeq) {
      this.clearVoTimers();
      this.setState({
        isVoiceoverActive: false,
        activeVoiceoverLabel: null,
        isAutoplayBlocked: true,
      });
      this.unduckBgm(350);
    }
    return false;
  }

  private async triggerOpeningVoiceover(): Promise<boolean> {
    if (
      this.openingVoInFlight ||
      this.hasPlayedOpeningVo ||
      this.hasSupersededOpeningVo ||
      this.state.isMuted
    ) {
      return false;
    }

    this.openingVoInFlight = true;
    try {
      return await this.playVoiceover('WELCOME', true);
    } finally {
      this.openingVoInFlight = false;
    }
  }

  /**
   * Preloads all WAV assets during the GATE stage so Tap-to-Enter playback is instantaneous.
   */
  public preloadAll(): void {
    if (!this.isBrowser()) return;
    this.ensureAudioElements();
  }

  /**
   * Called synchronously inside the "Tap to Enter" user gesture handler.
   * Zero awaits prior to .play() so Edge, Chrome, Safari & mobile WebViews
   * always honor the user activation token for both BGM and "Welcome to HyCare".
   */
  public startExperienceFromGate(): void {
    if (!this.isBrowser()) return;
    this.ensureAudioElements();
    this.hasSupersededOpeningVo = false;

    if (this.state.isMuted) return;

    this.voSeq += 1;
    const seq = this.voSeq;
    this.clearVoTimers();
    this.cancelVolumeRamp();
    this.stopVoiceElements();

    // Start ambient BGM synchronously at ducked gain while VO speaks
    if (this.bgmAudio) {
      try {
        this.bgmAudio.volume = BGM_DUCKED_VOL;
        void this.bgmAudio
          .play()
          .then(() => {
            this.setState({ isPlayingBgm: true, isAutoplayBlocked: false });
          })
          .catch(() => undefined);
      } catch {
        // Ignore
      }
    }

    const meta = VOICEOVER_META.WELCOME;
    const finishVoiceover = () => {
      if (seq !== this.voSeq) return;
      this.clearVoTimers();
      if (this.welcomeAudio) {
        this.welcomeAudio.onended = null;
        this.welcomeAudio.onerror = null;
      }
      this.activeUtterance = null;
      this.setState({
        isVoiceoverActive: false,
        activeVoiceoverLabel: null,
      });

      this.releaseTimerId = window.setTimeout(() => {
        if (seq !== this.voSeq) return;
        this.unduckBgm(750);
      }, 120);
    };

    if (this.welcomeAudio) {
      try {
        this.welcomeAudio.currentTime = 0;
        this.welcomeAudio.onended = finishVoiceover;
        this.welcomeAudio.onerror = () => {
          void this.trySpeechSynthesisFallback(
            'WELCOME',
            seq,
            true,
            finishVoiceover
          ).then((ok) => {
            if (!ok) finishVoiceover();
          });
        };

        this.hasPlayedOpeningVo = true;
        this.setState({
          isAutoplayBlocked: false,
          isVoiceoverActive: true,
          activeVoiceoverLabel: meta.label,
        });
        this.watchdogTimerId = window.setTimeout(
          finishVoiceover,
          WELCOME_WATCHDOG_MS
        );

        const playPromise = this.welcomeAudio.play();
        void playPromise.catch(() => {
          if (seq !== this.voSeq) return;
          void this.trySpeechSynthesisFallback(
            'WELCOME',
            seq,
            true,
            finishVoiceover
          ).then((ok) => {
            if (!ok) finishVoiceover();
          });
        });
        return;
      } catch {
        // Fall through to speechSynthesis fallback
      }
    }

    void this.trySpeechSynthesisFallback(
      'WELCOME',
      seq,
      true,
      finishVoiceover
    ).then((ok) => {
      if (!ok) finishVoiceover();
    });
  }

  /**
   * Called immediately on mount when HyCareOpeningIntro renders without gate.
   * Launches BGM + "Welcome to HyCare" straight away via direct HTMLAudioElement.
   */
  public async tryStartOpeningAudio(): Promise<void> {
    if (!this.isBrowser()) return;
    this.ensureAudioElements();

    if (this.openingAttempted) return;
    this.openingAttempted = true;

    if (this.state.isMuted) return;

    const bgmPromise = this.ensureBgmPlaying();
    const voSuccess = await this.triggerOpeningVoiceover();
    const bgmSuccess = await bgmPromise;

    if (!voSuccess && !this.hasPlayedOpeningVo && !this.hasSupersededOpeningVo) {
      this.setState({ isAutoplayBlocked: true });
    } else if (bgmSuccess) {
      this.setState({ isAutoplayBlocked: false });
    }
  }

  /**
   * Silent background unlock when browser policy strictly prevented unmuted autoplay.
   */
  public async unlockFromUserGesture(): Promise<void> {
    if (!this.isBrowser() || this.state.isMuted) return;
    this.ensureAudioElements();

    const bgmPromise = this.ensureBgmPlaying();
    await this.triggerOpeningVoiceover();
    await bgmPromise;
  }

  /**
   * Called synchronously on "Click Here — Login sebagai Sales".
   * Plays login chime + "Let's get into work" with dynamic ducking persisting into Home.
   */
  public async playLoginSequence(): Promise<void> {
    if (!this.isBrowser()) return;
    this.hasSupersededOpeningVo = true;

    if ('speechSynthesis' in window) {
      try {
        if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
          window.speechSynthesis.cancel();
        }
      } catch {
        // Ignore
      }
    }

    this.setState({ isAutoplayBlocked: false });
    if (this.state.isMuted) return;

    this.ensureAudioElements();

    // Start BGM & chime synchronously inside the click gesture
    if (this.bgmAudio && this.bgmAudio.paused) {
      try {
        this.bgmAudio.volume = BGM_DUCKED_VOL;
        void this.bgmAudio
          .play()
          .then(() => this.setState({ isPlayingBgm: true }))
          .catch(() => undefined);
      } catch {
        // Ignore
      }
    }

    if (this.chimeAudio) {
      try {
        this.chimeAudio.currentTime = 0;
        this.chimeAudio.volume = CHIME_VOL;
        void this.chimeAudio.play().catch(() => undefined);
      } catch {
        // Ignore
      }
    }

    await this.playVoiceover('LOGIN', false);
  }

  /**
   * Toggles mute/unmute cleanly from both Intro and Home header controls.
   */
  public async toggleMute(): Promise<void> {
    if (!this.isBrowser()) return;
    this.ensureAudioElements();

    const nextMuted = !this.state.isMuted;

    if (nextMuted) {
      this.voSeq += 1;
      this.clearVoTimers();
      this.cancelVolumeRamp();
      this.stopVoiceElements();
      if ('speechSynthesis' in window) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // Ignore
        }
      }

      if (this.bgmAudio) {
        this.bgmAudio.volume = 0;
        this.bgmAudio.pause();
      }
      if (this.chimeAudio) {
        try {
          this.chimeAudio.pause();
          this.chimeAudio.currentTime = 0;
        } catch {
          // Ignore
        }
      }

      this.setState({
        isMuted: true,
        isPlayingBgm: false,
        isVoiceoverActive: false,
        activeVoiceoverLabel: null,
      });
      return;
    }

    this.setState({ isMuted: false });
    const started = await this.ensureBgmPlaying();
    if (started) {
      this.rampBgmVolume(BGM_NORMAL_VOL, 350);
    }
  }

  public dispose(): void {
    this.voSeq += 1;
    this.clearVoTimers();
    this.cancelVolumeRamp();
    this.stopVoiceElements();
    if (this.bgmAudio) {
      this.bgmAudio.pause();
      this.bgmAudio = null;
    }
    this.welcomeAudio = null;
    this.loginAudio = null;
    this.chimeAudio = null;
  }
}

export const hycareAudio = new HyCareAudioEngine();
