/**
 * J.A.R.V.I.S. HUD Holographic System Overlay
 * 
 * Provides Stark Industries J.A.R.V.I.S. cybernetic HUD aesthetics across the entire body of the app:
 * - Concentric rotating Arc Reactor telemetry rings with compass ticks & radar sweeps
 * - Holographic tactical viewport corner brackets with live system telemetry
 * - Interactive / animated acoustic neural voice waveform
 * - Subtly animated cybernetic grid & precision scanlines
 * - Non-intrusive pointer-events-none layer preserving full interactivity of all UI buttons and inputs
 */

import React, { useState, useEffect } from 'react';

interface JarvisHUDOverlayProps {
  systemHealthy?: boolean;
  activeEnginesCount?: number;
}

const JarvisHUDOverlayComponent: React.FC<JarvisHUDOverlayProps> = ({
  systemHealthy = true,
  activeEnginesCount = 22,
}) => {
  const [showGrid] = useState(true);
  const [showScanlines] = useState(true);
  const [showArcReactor] = useState(true);
  const [showCornerTelemetry] = useState(true);
  const [audioLevel, setAudioLevel] = useState<number[]>([40, 65, 25, 80, 55, 90, 45, 70, 30, 85, 60, 40]);
  const [timeStr, setTimeStr] = useState<string>('');
  const arcPower = 100;

  // Live clock and simulated neural audio bus (throttled to 1000ms to preserve main thread performance)
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setTimeStr(now.toTimeString().split(' ')[0]);
    };
    updateTime();
    const timer = setInterval(updateTime, 1000);

    const waveTimer = setInterval(() => {
      setAudioLevel((prev) =>
        prev.map(() => Math.floor(20 + Math.random() * 75))
      );
    }, 1200);

    return () => {
      clearInterval(timer);
      clearInterval(waveTimer);
    };
  }, []);

  return (
    <div
      id="jarvis-system-hud-root"
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-0 overflow-hidden select-none"
    >
      {/* 1. Holographic Cybernetic Ambient Background Grid */}
      {showGrid && (
        <div
          className="absolute inset-0 opacity-[0.045] dark:opacity-[0.065] transition-opacity duration-500"
          style={{
            backgroundImage: `
              linear-gradient(to right, rgba(0, 240, 255, 0.4) 1px, transparent 1px),
              linear-gradient(to bottom, rgba(0, 240, 255, 0.4) 1px, transparent 1px)
            `,
            backgroundSize: '48px 48px',
          }}
        />
      )}

      {/* 2. CRT Holographic Scanline Overlay */}
      {showScanlines && (
        <div
          className="absolute inset-0 opacity-[0.035] pointer-events-none"
          style={{
            backgroundImage: 'repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(0, 240, 255, 0.3) 3px)',
          }}
        />
      )}

      {/* 3. Subtle Viewport Edge Holographic Cyan Vignette & Border Glow */}
      <div className="absolute inset-0 shadow-[inset_0_0_80px_rgba(0,240,255,0.07)] pointer-events-none" />

      {/* 4. Stark Arc Reactor Concentric HUD Telemetry Rings */}
      {showArcReactor && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-25 dark:opacity-30">
          <div className="relative w-[540px] h-[540px] md:w-[720px] md:h-[720px] max-w-full max-h-full">
            {/* Outer Rotating Degree Ring */}
            <svg
              className="absolute inset-0 w-full h-full animate-[spin_60s_linear_infinite]"
              viewBox="0 0 400 400"
            >
              <circle
                cx="200"
                cy="200"
                r="190"
                fill="none"
                stroke="rgba(0, 240, 255, 0.2)"
                strokeWidth="1.5"
                strokeDasharray="6 8"
              />
              <circle
                cx="200"
                cy="200"
                r="175"
                fill="none"
                stroke="rgba(0, 240, 255, 0.15)"
                strokeWidth="1"
              />
              {/* Compass Cardinal Marks */}
              <line x1="200" y1="5" x2="200" y2="25" stroke="rgba(0, 240, 255, 0.7)" strokeWidth="2" />
              <line x1="200" y1="375" x2="200" y2="395" stroke="rgba(0, 240, 255, 0.7)" strokeWidth="2" />
              <line x1="5" y1="200" x2="25" y2="200" stroke="rgba(0, 240, 255, 0.7)" strokeWidth="2" />
              <line x1="375" y1="200" x2="395" y2="200" stroke="rgba(0, 240, 255, 0.7)" strokeWidth="2" />
            </svg>

            {/* Counter-Rotating Segmented Telemetry Ring */}
            <svg
              className="absolute inset-0 w-full h-full animate-[spin_40s_linear_infinite_reverse]"
              viewBox="0 0 400 400"
            >
              <circle
                cx="200"
                cy="200"
                r="140"
                fill="none"
                stroke="rgba(0, 240, 255, 0.25)"
                strokeWidth="2"
                strokeDasharray="28 14 6 14"
              />
              <circle
                cx="200"
                cy="200"
                r="120"
                fill="none"
                stroke="rgba(14, 165, 233, 0.2)"
                strokeWidth="1"
                strokeDasharray="4 4"
              />
            </svg>

            {/* Inner Core Pulsing Arc Emitter */}
            <div className="absolute inset-0 m-auto w-36 h-36 md:w-48 md:h-48 rounded-full border border-cyan-400/30 flex items-center justify-center">
              <div className="w-24 h-24 md:w-32 md:h-32 rounded-full border border-dashed border-cyan-300/40 animate-[spin_20s_linear_infinite] flex items-center justify-center">
                <div className="w-12 h-12 md:w-16 md:h-16 rounded-full bg-cyan-400/10 border border-cyan-300/60 shadow-[0_0_25px_rgba(0,240,255,0.4)] animate-pulse" />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 5. Tactical HUD Viewport Corner Brackets & Coordinates */}
      {showCornerTelemetry && (
        <>
          {/* Top-Left Tactical Bracket */}
          <div className="absolute top-2 left-2 sm:top-4 sm:left-4 font-mono text-[9px] sm:text-[10px] text-cyan-400/80 tracking-widest flex flex-col space-y-0.5">
            <div className="flex items-center gap-1 text-cyan-300 font-bold">
              <span className="text-xs">⌜</span>
              <span>SYS: J.A.R.V.I.S. // MARK-85</span>
            </div>
            <div className="text-[8px] sm:text-[9px] text-cyan-500/70 pl-2">
              QUANTUM CORE: ACTIVE [22 ENGINES]
            </div>
            <div className="text-[8px] sm:text-[9px] text-cyan-500/60 pl-2">
              GRID: 40.7128° N · 74.0060° W
            </div>
          </div>

          {/* Top-Right Tactical Bracket */}
          <div className="absolute top-2 right-2 sm:top-4 sm:right-4 font-mono text-[9px] sm:text-[10px] text-cyan-400/80 tracking-widest text-right flex flex-col space-y-0.5">
            <div className="flex items-center justify-end gap-1 text-cyan-300 font-bold">
              <span>ARC: {arcPower}% NOMINAL</span>
              <span className="text-xs">⌝</span>
            </div>
            <div className="text-[8px] sm:text-[9px] text-cyan-500/70 pr-2">
              TIME: {timeStr || 'ONLINE'}
            </div>
            <div className="text-[8px] sm:text-[9px] text-cyan-500/60 pr-2">
              SECURITY: LEVEL 5 ARMORED
            </div>
          </div>

          {/* Bottom-Left Tactical Bracket */}
          <div className="absolute bottom-2 left-2 sm:bottom-4 sm:left-4 font-mono text-[9px] sm:text-[10px] text-cyan-400/80 tracking-widest hidden sm:flex flex-col space-y-0.5">
            <div className="text-[8px] sm:text-[9px] text-cyan-500/60 pl-2">
              NEURAL BUS LATENCY: 0.18ms
            </div>
            <div className="text-[8px] sm:text-[9px] text-cyan-500/70 pl-2">
              DIAGNOSTIC: {systemHealthy ? '100% OPERATIONAL' : 'DEGRADED'}
            </div>
            <div className="flex items-center gap-1 text-cyan-300 font-bold">
              <span className="text-xs">⌞</span>
              <span>STARK NEURAL SYNTHESIS</span>
            </div>
          </div>

          {/* Bottom-Right Tactical Bracket */}
          <div className="absolute bottom-2 right-2 sm:bottom-4 sm:right-4 font-mono text-[9px] sm:text-[10px] text-cyan-400/80 tracking-widest text-right hidden sm:flex flex-col space-y-0.5">
            <div className="text-[8px] sm:text-[9px] text-cyan-500/60 pr-2">
              AUDIO BUS: REALTIME FREQUENCY
            </div>
            <div className="text-[8px] sm:text-[9px] text-cyan-500/70 pr-2">
              ENCRYPT: SHA-256 ISOLATED
            </div>
            <div className="flex items-center justify-end gap-1 text-cyan-300 font-bold">
              <span>HUD PROTOCOL: LIVE</span>
              <span className="text-xs">⌟</span>
            </div>
          </div>
        </>
      )}

      {/* 6. Floating Stark Audio / Neural Bus Frequency Visualizer (Top Center / Subtle) */}
      <div className="absolute top-1.5 left-1/2 -translate-x-1/2 hidden md:flex items-center space-x-1 px-2.5 py-0.5 rounded-full bg-cyan-950/40 border border-cyan-500/30 backdrop-blur-xs font-mono text-[9px] text-cyan-300 pointer-events-none shadow-[0_0_12px_rgba(0,240,255,0.2)]">
        <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-ping mr-1" />
        <span className="font-semibold tracking-wider text-[8.5px] uppercase">JARVIS SPECTRUM:</span>
        <div className="flex items-center gap-0.5 h-3 px-1">
          {audioLevel.map((height, i) => (
            <div
              key={i}
              className="w-0.5 bg-gradient-to-t from-cyan-600 to-cyan-300 rounded-full transition-all duration-150"
              style={{ height: `${Math.max(15, height * 0.15)}px` }}
            />
          ))}
        </div>
      </div>
    </div>
  );
};

export const JarvisHUDOverlay = React.memo(JarvisHUDOverlayComponent);
