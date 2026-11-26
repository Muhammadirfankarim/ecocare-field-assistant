// src/components/HyCareOpeningIntro.tsx
'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';
import Image from 'next/image';
import {
  ArrowRight,
  CheckCircle2,
  ShieldCheck,
  Sparkles,
  UserCheck,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { triggerHaptic } from '@/lib/nativeBridge';
import { hycareAudio, HyCareAudioState } from '@/lib/hycareAudioEngine';

export type IntroPhase =
  | 'GATE'
  | 'IGNITE'
  | 'LOGO_REVEAL'
  | 'TITLE_REVEAL'
  | 'READY'
  | 'AUTHENTICATING'
  | 'EXITING'
  | 'DONE';

export interface HyCareOpeningIntroProps {
  /** Fired right as the warp exit transition begins so the Home view can fade in smoothly underneath. */
  onEnterStart?: () => void;
  /** Fired once the exit animation finishes so the overlay unmounts cleanly. */
  onComplete: () => void;
}

interface StarParticle {
  x: number;
  y: number;
  z: number;
  pz: number;
  radius: number;
  color: string;
  streakAlpha: number;
}

const PARTICLE_PALETTE = [
  '16, 185, 129', // Emerald 500
  '20, 184, 166', // Teal 500
  '34, 211, 238', // Cyan 400
  '110, 231, 183', // Emerald 300
  '251, 191, 36', // Amber 400 accent
];

const EQ_BAR_HEIGHTS = [
  32, 58, 44, 78, 92, 60, 85, 48, 96, 68, 52, 88, 72, 42, 64, 90, 50, 74, 38, 56,
];

/**
 * Cinema-grade 2D/3D opening sequence for HyCare ("Selamat Datang di HyCare")
 * combining Netflix-style spectral light sweeps & forward warp zoom with
 * Dolby Atmos-inspired 3D concentric spatial waves and particle depth,
 * ending with an interactive Sales Login portal CTA.
 */
export default function HyCareOpeningIntro({
  onEnterStart,
  onComplete,
}: HyCareOpeningIntroProps) {
  const [phase, setPhase] = useState<IntroPhase>('GATE');
  const [tilt, setTilt] = useState<{ rx: number; ry: number }>({ rx: 0, ry: 0 });
  const [reducedMotion, setReducedMotion] = useState<boolean>(false);
  const [audioState, setAudioState] = useState<HyCareAudioState>(() =>
    hycareAudio.getState()
  );

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const phaseRef = useRef<IntroPhase>('GATE');
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  const registerTimer = useCallback((fn: () => void, delayMs: number): number => {
    const id = window.setTimeout(fn, delayMs);
    timersRef.current.push(id);
    return id;
  }, []);

  const clearAllTimers = useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  }, []);

  // Body scroll lock, audio subscription & preloading while resting at Tap-to-Enter Gate
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (motionQuery.matches) {
      setReducedMotion(true);
    }

    const unsubscribe = hycareAudio.subscribe(setAudioState);
    hycareAudio.preloadAll();

    return () => {
      unsubscribe();
      document.body.style.overflow = prevOverflow;
      clearAllTimers();
    };
  }, [clearAllTimers]);

  // 3D spatial depth particle & energy streak field (<canvas>)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (motionQuery.matches) return;

    let animFrameId = 0;
    let width = 0;
    let height = 0;
    let dpr = 1;
    const maxDepth = 1100;

    const createParticle = (initialZ?: number): StarParticle => {
      const spreadX = (Math.random() - 0.5) * 2200;
      const spreadY = (Math.random() - 0.5) * 1600;
      const z = initialZ ?? Math.random() * maxDepth + 40;
      const color =
        PARTICLE_PALETTE[Math.floor(Math.random() * PARTICLE_PALETTE.length)];
      return {
        x: spreadX,
        y: spreadY,
        z,
        pz: z,
        radius: 0.9 + Math.random() * 1.9,
        color,
        streakAlpha: 0.45 + Math.random() * 0.5,
      };
    };

    const particleCount = window.innerWidth < 768 ? 70 : 120;
    const particles: StarParticle[] = Array.from({ length: particleCount }, () =>
      createParticle()
    );

    const handleResize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    handleResize();
    window.addEventListener('resize', handleResize);

    let lastTime = performance.now();

    const renderFrame = (now: number) => {
      const dt = Math.min((now - lastTime) / 16.667, 3);
      lastTime = now;

      const currentPhase = phaseRef.current;
      let speed = 5.5;
      if (currentPhase === 'GATE') speed = 1.6;
      else if (currentPhase === 'IGNITE') speed = 9.5;
      else if (currentPhase === 'LOGO_REVEAL') speed = 7.5;
      else if (currentPhase === 'AUTHENTICATING') speed = 11.5;
      else if (currentPhase === 'EXITING' || currentPhase === 'DONE') speed = 38.0;

      ctx.clearRect(0, 0, width, height);

      const cx = width / 2;
      const cy = height / 2;
      const focalLength = Math.max(width, height) * 0.65;

      // Subtle central ambient nebula halo
      const haloRadius = Math.max(width, height) * 0.48;
      const haloGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, haloRadius);
      haloGrad.addColorStop(0, 'rgba(16, 185, 129, 0.14)');
      haloGrad.addColorStop(0.45, 'rgba(13, 148, 136, 0.06)');
      haloGrad.addColorStop(1, 'rgba(2, 12, 8, 0)');
      ctx.fillStyle = haloGrad;
      ctx.fillRect(0, 0, width, height);

      for (let i = 0; i < particles.length; i += 1) {
        const p = particles[i];
        p.pz = p.z;
        p.z -= speed * dt;

        if (p.z <= 12) {
          particles[i] = createParticle(maxDepth);
          continue;
        }

        const sx = (p.x / p.z) * focalLength + cx;
        const sy = (p.y / p.z) * focalLength + cy;
        const px = (p.x / p.pz) * focalLength + cx;
        const py = (p.y / p.pz) * focalLength + cy;

        if (sx < -60 || sx > width + 60 || sy < -60 || sy > height + 60) {
          continue;
        }

        const depthRatio = 1 - p.z / maxDepth;
        const size = Math.max(0.6, p.radius * (0.4 + depthRatio * 1.9));
        const alpha = Math.min(1, depthRatio * p.streakAlpha * 1.15);

        // Draw spectral speed streak (Netflix velocity + warp effect)
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(sx, sy);
        ctx.strokeStyle = `rgba(${p.color}, ${alpha * 0.72})`;
        ctx.lineWidth = size;
        ctx.lineCap = 'round';
        ctx.stroke();

        // Crisp glowing node tip
        ctx.beginPath();
        ctx.arc(sx, sy, size * 0.85, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${p.color}, ${alpha})`;
        ctx.fill();
      }

      animFrameId = window.requestAnimationFrame(renderFrame);
    };

    animFrameId = window.requestAnimationFrame(renderFrame);

    return () => {
      window.removeEventListener('resize', handleResize);
      window.cancelAnimationFrame(animFrameId);
    };
  }, []);

  const handleEnterExperience = useCallback(() => {
    if (phaseRef.current !== 'GATE') return;
    phaseRef.current = 'IGNITE';

    clearAllTimers();
    triggerHaptic('medium').catch(() => undefined);
    hycareAudio.startExperienceFromGate();

    if (reducedMotion) {
      phaseRef.current = 'READY';
      setPhase('READY');
      return;
    }

    setPhase('IGNITE');

    registerTimer(() => {
      setPhase((curr) => (curr === 'IGNITE' ? 'LOGO_REVEAL' : curr));
      triggerHaptic('medium').catch(() => undefined);
    }, 550);

    registerTimer(() => {
      setPhase((curr) =>
        curr === 'IGNITE' || curr === 'LOGO_REVEAL' ? 'TITLE_REVEAL' : curr
      );
    }, 1500);

    registerTimer(() => {
      setPhase((curr) =>
        curr === 'IGNITE' || curr === 'LOGO_REVEAL' || curr === 'TITLE_REVEAL'
          ? 'READY'
          : curr
      );
      triggerHaptic('light').catch(() => undefined);
    }, 2750);
  }, [clearAllTimers, reducedMotion, registerTimer]);

  const handleSkipIntro = useCallback(() => {
    if (
      phaseRef.current === 'IGNITE' ||
      phaseRef.current === 'LOGO_REVEAL' ||
      phaseRef.current === 'TITLE_REVEAL'
    ) {
      clearAllTimers();
      setPhase('READY');
      triggerHaptic('light').catch(() => undefined);
    }
  }, [clearAllTimers]);

  const handleSalesLogin = useCallback(() => {
    if (phaseRef.current !== 'READY') return;
    phaseRef.current = 'AUTHENTICATING';

    clearAllTimers();
    triggerHaptic('success').catch(() => undefined);
    void hycareAudio.playLoginSequence();
    setPhase('AUTHENTICATING');

    registerTimer(() => {
      setPhase('EXITING');
      onEnterStart?.();
    }, 520);

    registerTimer(() => {
      setPhase('DONE');
      onComplete();
    }, 1220);
  }, [clearAllTimers, onComplete, onEnterStart, registerTimer]);

  // Keyboard support for Enter/Space during GATE and Enter when READY
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (phaseRef.current === 'GATE' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        handleEnterExperience();
      } else if (phaseRef.current === 'READY' && e.key === 'Enter') {
        e.preventDefault();
        handleSalesLogin();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleEnterExperience, handleSalesLogin]);

  // Subtle 3D parallax pointer tracking on desktop when interactive
  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (reducedMotion || phase !== 'READY') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    const clampedRy = Math.max(-6, Math.min(6, nx * 12));
    const clampedRx = Math.max(-6, Math.min(6, -ny * 12));
    setTilt({ rx: clampedRx, ry: clampedRy });
  };

  const handleMouseLeave = () => {
    setTilt({ rx: 0, ry: 0 });
  };

  const isGate = phase === 'GATE';
  const showLogo = phase !== 'GATE' && phase !== 'IGNITE';
  const showTitle =
    phase === 'TITLE_REVEAL' ||
    phase === 'READY' ||
    phase === 'AUTHENTICATING' ||
    phase === 'EXITING';
  const showCta = phase === 'READY';
  const showAuthPopup = phase === 'AUTHENTICATING' || phase === 'EXITING';
  const isExiting = phase === 'EXITING' || phase === 'DONE';
  const canSkip =
    phase === 'IGNITE' || phase === 'LOGO_REVEAL' || phase === 'TITLE_REVEAL';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Pembukaan Selamat Datang di HyCare"
      onClick={(e) => {
        if (phaseRef.current === 'GATE') {
          const target = e.target as HTMLElement | null;
          if (!target?.closest('[data-hycare-audio-btn="true"]')) {
            handleEnterExperience();
          }
        }
      }}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={`fixed inset-0 z-[100] h-[100dvh] w-full overflow-hidden safe-pt safe-pb flex flex-col items-center justify-center bg-[#020c08] select-none ${
        isGate ? 'cursor-pointer' : ''
      } ${isExiting ? 'hycare-anim-warp-exit pointer-events-none' : ''}`}
    >
      {/* 1. Cinema Backdrop Gradient */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_#072f21_0%,_#031810_48%,_#010805_100%)]"
      />

      {/* 2. 3D Canvas Warp / Spatial Particle Stream */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="absolute inset-0 h-full w-full pointer-events-none"
      />

      {/* 3. Netflix-inspired Spectral Light Ribbons sweeping vertically (explode on Enter) */}
      {!isGate && (
        <div
          aria-hidden="true"
          className="absolute inset-0 flex items-center justify-center gap-4 sm:gap-8 pointer-events-none overflow-hidden"
        >
          <span
            className="h-[85vh] w-1.5 sm:w-2.5 rounded-full bg-gradient-to-b from-transparent via-emerald-400/70 to-transparent blur-[2px] hycare-anim-beam"
            style={{ animationDelay: '0ms' }}
          />
          <span
            className="h-[95vh] w-2 sm:w-4 rounded-full bg-gradient-to-b from-transparent via-teal-300/80 to-transparent blur-[3px] hycare-anim-beam"
            style={{ animationDelay: '160ms' }}
          />
          <span
            className="h-[78vh] w-1 sm:w-2 rounded-full bg-gradient-to-b from-transparent via-cyan-300/65 to-transparent blur-[2px] hycare-anim-beam"
            style={{ animationDelay: '300ms' }}
          />
          <span
            className="h-[90vh] w-2 sm:w-3 rounded-full bg-gradient-to-b from-transparent via-emerald-500/75 to-transparent blur-[3px] hycare-anim-beam"
            style={{ animationDelay: '440ms' }}
          />
          <span
            className="h-[72vh] w-1 sm:w-2 rounded-full bg-gradient-to-b from-transparent via-amber-300/45 to-transparent blur-[2px] hycare-anim-beam"
            style={{ animationDelay: '580ms' }}
          />
        </div>
      )}

      {/* 4. Dolby Atmos-inspired 3D Concentric Tilted Acoustic Sonar Rings */}
      <div
        aria-hidden="true"
        className="absolute inset-0 flex items-center justify-center pointer-events-none hycare-stage-3d"
      >
        <div
          className="absolute w-72 h-72 sm:w-[440px] sm:h-[440px] rounded-full border border-emerald-400/35 shadow-[0_0_45px_rgba(16,185,129,0.28)] hycare-anim-ring"
          style={{ animationDelay: '0s' }}
        />
        <div
          className="absolute w-72 h-72 sm:w-[440px] sm:h-[440px] rounded-full border border-teal-300/30 shadow-[0_0_40px_rgba(20,184,166,0.22)] hycare-anim-ring"
          style={{ animationDelay: '0.9s' }}
        />
        <div
          className="absolute w-72 h-72 sm:w-[440px] sm:h-[440px] rounded-full border border-cyan-300/25 shadow-[0_0_35px_rgba(34,211,238,0.18)] hycare-anim-ring"
          style={{ animationDelay: '1.8s' }}
        />
      </div>

      {/* Top-left Audio & Voiceover Status Pill */}
      <button
        type="button"
        data-hycare-audio-btn="true"
        onClick={(e) => {
          e.stopPropagation();
          void hycareAudio.toggleMute();
        }}
        aria-label={
          audioState.isMuted
            ? 'Aktifkan Audio HyCare'
            : 'Matikan Audio HyCare'
        }
        className={`absolute top-5 left-4 sm:left-5 z-30 inline-flex items-center gap-2 rounded-full border backdrop-blur-md px-3.5 py-1.5 text-xs font-semibold transition-all max-w-[calc(100%-9.5rem)] ${
          audioState.isMuted
            ? 'bg-slate-900/60 hover:bg-slate-800/75 border-white/15 text-slate-300'
            : 'bg-white/10 hover:bg-white/20 border-emerald-300/35 text-emerald-100'
        }`}
      >
        {audioState.isMuted ? (
          <VolumeX className="h-3.5 w-3.5 text-slate-300 shrink-0" />
        ) : (
          <Volume2 className="h-3.5 w-3.5 text-emerald-300 shrink-0" />
        )}
        <span className="truncate">
          {audioState.isMuted
            ? 'Suara Mati'
            : audioState.isVoiceoverActive && audioState.activeVoiceoverLabel
            ? `VO: ${audioState.activeVoiceoverLabel}`
            : 'Musik HyCare'}
        </span>
        {!audioState.isMuted && (
          <span
            aria-hidden="true"
            className={`h-2 w-2 rounded-full shrink-0 ${
              audioState.isVoiceoverActive
                ? 'bg-cyan-300 animate-ping'
                : audioState.isPlayingBgm
                ? 'bg-emerald-400'
                : 'bg-emerald-400/50'
            }`}
          />
        )}
      </button>

      {/* Skip Intro Button (visible while timeline is playing) */}
      {canSkip && (
        <button
          type="button"
          onClick={handleSkipIntro}
          className="absolute top-5 right-5 z-30 inline-flex items-center gap-1.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 backdrop-blur-md px-3.5 py-1.5 text-xs font-semibold text-emerald-100 transition-all"
        >
          <span>Lewati Intro</span>
          <SkipForward className="h-3.5 w-3.5" />
        </button>
      )}

      {/* 5. Main 3D Stage Content */}
      <div
        className="relative z-20 w-full max-w-2xl px-6 flex flex-col items-center text-center hycare-stage-3d transition-transform duration-300 ease-out"
        style={{
          transform:
            phase === 'READY' && !reducedMotion
              ? `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`
              : undefined,
        }}
      >
        {isGate ? (
          <div className="flex flex-col items-center hycare-anim-popup">
            {/* Breathing Circular Crystal Medallion */}
            <div className="relative mb-6 flex items-center justify-center">
              <div
                aria-hidden="true"
                className="absolute -inset-3 rounded-full bg-[conic-gradient(from_0deg,_rgba(16,185,129,0.75),_rgba(34,211,238,0.2),_rgba(251,191,36,0.45),_rgba(20,184,166,0.8),_rgba(16,185,129,0.75))] blur-lg opacity-70 hycare-anim-rim-spin"
              />
              <div className="relative h-24 w-24 sm:h-28 sm:w-28 rounded-full bg-gradient-to-br from-white via-emerald-50 to-teal-100 p-4 shadow-[0_0_55px_rgba(16,185,129,0.42)] border border-white/80 flex items-center justify-center">
                <Image
                  src="/hycare-icon.png"
                  alt="Logo HyCare EcoCare"
                  width={80}
                  height={80}
                  className="object-contain drop-shadow-sm"
                  priority
                />
              </div>
            </div>

            {/* Eyebrow */}
            <p className="text-[11px] sm:text-xs font-extrabold tracking-[0.36em] uppercase text-emerald-300/90 mb-6">
              PT ECOCARE INDO PASIFIK TBK
            </p>

            {/* Glowing Centered Tap-to-Enter Portal Button */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleEnterExperience();
              }}
              autoFocus
              className="group relative rounded-2xl p-[1.5px] bg-gradient-to-r from-emerald-400 via-cyan-300 to-teal-400 hycare-anim-cta-glow transition-transform duration-200 hover:scale-[1.04] active:scale-[0.97] focus:outline-none focus:ring-2 focus:ring-cyan-300/70"
            >
              <div className="relative rounded-[14.5px] bg-gradient-to-r from-emerald-950/95 via-emerald-900/95 to-teal-950/95 px-7 py-4 flex items-center gap-4 overflow-hidden">
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-700 bg-gradient-to-r from-transparent via-white/15 to-transparent skew-x-12"
                />
                <div className="relative z-10 h-11 w-11 rounded-xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-emerald-300 shrink-0 group-hover:bg-emerald-400 group-hover:text-emerald-950 transition-colors">
                  <Volume2 className="h-5 w-5" />
                </div>
                <div className="relative z-10 text-left">
                  <span className="block text-base sm:text-lg font-extrabold text-white tracking-wide leading-tight">
                    Tap to Enter
                  </span>
                  <span className="block text-xs font-semibold text-emerald-200/90 mt-0.5 flex items-center gap-1">
                    <Sparkles className="h-3 w-3 text-cyan-300" />
                    <span>Mulai Pengalaman HyCare</span>
                  </span>
                </div>
                <div className="relative z-10 h-9 w-9 rounded-full bg-emerald-400/20 border border-emerald-300/40 flex items-center justify-center text-emerald-200 group-hover:translate-x-1 group-hover:bg-emerald-300 group-hover:text-emerald-950 transition-all shrink-0">
                  <ArrowRight className="h-4 w-4" />
                </div>
              </div>
            </button>

            <p className="mt-4 text-[11px] sm:text-xs font-medium text-emerald-200/65">
              Klik di mana saja atau tekan Enter untuk memulai dengan audio
            </p>
          </div>
        ) : (
          <>
            {/* Phase >= LOGO_REVEAL: 3D Crystal Medallion Emblem */}
        <div
          className={`relative mb-7 transition-all duration-700 ${
            showLogo ? 'opacity-100' : 'opacity-0 scale-50'
          }`}
        >
          {showLogo && (
            <div className="relative flex items-center justify-center hycare-anim-logo-3d">
              {/* Outer spinning conic rim light */}
              <div
                aria-hidden="true"
                className="absolute -inset-2.5 rounded-[2rem] bg-[conic-gradient(from_0deg,_rgba(16,185,129,0.85),_rgba(34,211,238,0.25),_rgba(251,191,36,0.55),_rgba(20,184,166,0.9),_rgba(16,185,129,0.85))] blur-md opacity-75 hycare-anim-rim-spin"
              />
              {/* Emblem Glass Crystal Frame */}
              <div className="relative h-24 w-24 sm:h-28 sm:w-28 rounded-[1.75rem] bg-gradient-to-br from-white via-emerald-50 to-teal-100 p-3.5 shadow-[0_20px_60px_rgba(16,185,129,0.45)] border border-white/80 overflow-hidden flex items-center justify-center">
                <Image
                  src="/hycare-icon.png"
                  alt="Logo HyCare EcoCare"
                  width={88}
                  height={88}
                  className="object-contain relative z-10 drop-shadow-sm"
                  priority
                />
                {/* Specular diagonal lens flare sweep */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 w-10 bg-gradient-to-r from-transparent via-white/85 to-transparent hycare-anim-flare"
                  style={{ animationDelay: '350ms' }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Phase >= TITLE_REVEAL: Cinema Typography Reveal */}
        <div className="min-h-[150px] sm:min-h-[175px] flex flex-col items-center justify-center">
          {showTitle && (
            <>
              {/* Eyebrow with flanking luminous dividers */}
              <div className="flex items-center justify-center gap-3 mb-2.5 w-full max-w-md">
                <span className="h-[1px] flex-1 bg-gradient-to-r from-transparent to-emerald-400/70" />
                <p className="text-[11px] sm:text-xs font-extrabold uppercase text-emerald-300 hycare-anim-tracking">
                  SELAMAT DATANG DI
                </p>
                <span className="h-[1px] flex-1 bg-gradient-to-l from-transparent to-emerald-400/70" />
              </div>

              {/* 3D Metallic Shimmering Hero Wordmark */}
              <div className="relative hycare-anim-hero-3d">
                <h1 className="text-5xl sm:text-7xl font-black tracking-tight bg-gradient-to-r from-white via-emerald-200 via-50% to-teal-300 bg-clip-text text-transparent drop-shadow-[0_10px_35px_rgba(16,185,129,0.45)] hycare-shimmer-wordmark">
                  HyCare
                </h1>
              </div>

              {/* Corporate Subtitle & Spatial Tagline */}
              <p className="mt-2.5 text-sm sm:text-base font-bold tracking-wide text-emerald-100/95">
                PT EcoCare Indo Pasifik Tbk
              </p>
              <p className="mt-1 text-xs sm:text-sm font-medium text-teal-200/75 flex items-center justify-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                <span>Smart Building Hygiene &amp; Field Intelligence</span>
              </p>
            </>
          )}
        </div>

        {/* Phase === READY or AUTHENTICATING/EXITING: Interactive Sales Portal Area */}
        <div className="mt-8 min-h-[116px] w-full flex flex-col items-center justify-center">
          {showCta && (
            <div className="w-full max-w-sm flex flex-col items-center gap-3 hycare-anim-popup">
              <button
                type="button"
                data-hycare-login-btn="true"
                onClick={handleSalesLogin}
                autoFocus
                className="group relative w-full sm:w-auto min-w-[290px] sm:min-w-[330px] rounded-2xl p-[1.5px] bg-gradient-to-r from-emerald-400 via-cyan-300 to-teal-400 hycare-anim-cta-glow transition-transform duration-200 hover:scale-[1.03] active:scale-[0.98] focus:outline-none focus:ring-2 focus:ring-cyan-300/70"
              >
                <div className="relative rounded-[14.5px] bg-gradient-to-r from-emerald-950/95 via-emerald-900/95 to-teal-950/95 px-6 py-4 flex items-center justify-between gap-4 overflow-hidden">
                  {/* Hover sheen */}
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-700 bg-gradient-to-r from-transparent via-white/15 to-transparent skew-x-12"
                  />

                  <div className="flex items-center gap-3.5 text-left relative z-10">
                    <div className="h-11 w-11 rounded-xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-emerald-300 shrink-0 group-hover:bg-emerald-400 group-hover:text-emerald-950 transition-colors">
                      <UserCheck className="h-5 w-5" />
                    </div>
                    <div>
                      <span className="block text-base sm:text-lg font-extrabold text-white tracking-wide leading-tight">
                        Click Here
                      </span>
                      <span className="block text-xs font-semibold text-emerald-200/90 mt-0.5">
                        Login sebagai Sales
                      </span>
                    </div>
                  </div>

                  <div className="relative z-10 h-9 w-9 rounded-full bg-emerald-400/20 border border-emerald-300/40 flex items-center justify-center text-emerald-200 group-hover:translate-x-1 group-hover:bg-emerald-300 group-hover:text-emerald-950 transition-all shrink-0">
                    <ArrowRight className="h-4 w-4" />
                  </div>
                </div>
              </button>

              <p className="text-[11px] font-medium text-emerald-200/65 flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-400/80" />
                <span>Akses Portal Survei Lapangan &amp; Rekomendasi AI</span>
              </p>
            </div>
          )}

          {/* Pop-up transition badge upon Sales Login click */}
          {showAuthPopup && (
            <div className="w-full max-w-sm rounded-2xl bg-emerald-950/90 border border-emerald-400/60 backdrop-blur-xl px-5 py-4 shadow-[0_0_50px_rgba(16,185,129,0.45)] hycare-anim-popup">
              <div className="flex items-center gap-3 text-left">
                <div className="h-10 w-10 rounded-full bg-emerald-500/25 border border-emerald-300/60 flex items-center justify-center text-emerald-300 shrink-0">
                  <CheckCircle2 className="h-5 w-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs sm:text-sm font-extrabold text-white">
                    Login sebagai Sales Berhasil
                  </p>
                  <p className="text-[11px] text-emerald-200/85 mt-0.5">
                    Memasuki Menu Utama HyCare...
                  </p>
                </div>
              </div>
              <div className="mt-3 h-1 w-full rounded-full bg-emerald-900 overflow-hidden">
                <div className="h-full w-full bg-gradient-to-r from-emerald-400 via-cyan-300 to-teal-300 origin-left animate-pulse" />
              </div>
            </div>
          )}
        </div>
          </>
        )}
      </div>

      {/* 6. Ambient Dolby Atmos Spatial Sound-Wave Visualizer */}
      <div
        aria-hidden="true"
        className={`absolute bottom-5 left-0 right-0 z-10 flex flex-col items-center gap-2 pointer-events-none transition-opacity duration-700 ${
          showTitle ? 'opacity-70' : 'opacity-0'
        }`}
      >
        <div className="flex items-end justify-center gap-1.5 h-7">
          {EQ_BAR_HEIGHTS.map((heightPct, idx) => (
            <span
              key={idx}
              className="w-1 rounded-full bg-gradient-to-t from-emerald-600/50 via-emerald-400/80 to-cyan-300 hycare-anim-eq"
              style={{
                height: `${heightPct}%`,
                animationDelay: `${(idx * 90) % 900}ms`,
              }}
            />
          ))}
        </div>
        <span className="text-[10px] font-mono tracking-[0.3em] uppercase text-emerald-300/55">
          HYCARE SPATIAL EXPERIENCE
        </span>
      </div>
    </div>
  );
}
