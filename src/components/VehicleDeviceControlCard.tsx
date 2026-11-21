/**
 * Vehicle / Car Device Control Card Component
 * Layer 09: Deployment & Hardware Interop
 *
 * Provides real-time telematics, hardware diagnostics, and remote vehicle controls:
 * - Battery & Range telemetry (SoC, kWh, Range estimation)
 * - Cabin Climate control (21°C dual-zone pre-conditioning)
 * - Door lock & security controls (Sentry mode, alarm status)
 * - OBD-II / CAN-Bus health diagnostics & ECU status
 * - In-vehicle companion application deployment
 *
 * Implements subtle cyan/ambient glow and slight lift-up scale animation on hover.
 */

import React, { useState } from 'react';
import {
  Car,
  BatteryCharging,
  Lock,
  Unlock,
  Thermometer,
  Gauge,
  Zap,
  Radio,
  ShieldCheck,
  Volume2,
  Lightbulb,
  CheckCircle2,
  RefreshCw,
  Cpu,
  Smartphone,
  ChevronRight,
  Sparkles,
} from 'lucide-react';

interface VehicleDeviceControlCardProps {
  onDeployToVehicle?: () => void;
  isDeploying?: boolean;
}

export const VehicleDeviceControlCard: React.FC<VehicleDeviceControlCardProps> = ({
  onDeployToVehicle,
  isDeploying = false,
}) => {
  const [isLocked, setIsLocked] = useState(true);
  const [isClimateOn, setIsClimateOn] = useState(true);
  const [targetTemp, setTargetTemp] = useState(21);
  const [isFlashingLights, setIsFlashingLights] = useState(false);
  const [isHonking, setIsHonking] = useState(false);
  const [isScanningDiagnostics, setIsScanningDiagnostics] = useState(false);
  const [diagnosticReport, setDiagnosticReport] = useState<string | null>(null);
  const [feedbackToast, setFeedbackToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setFeedbackToast(msg);
    setTimeout(() => setFeedbackToast(null), 3000);
  };

  const handleToggleLock = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsLocked((prev) => {
      const next = !prev;
      showToast(next ? 'Vehicle doors locked & secured' : 'Vehicle doors unlocked');
      return next;
    });
  };

  const handleToggleClimate = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsClimateOn((prev) => {
      const next = !prev;
      showToast(next ? `Climate precondition active (${targetTemp}°C)` : 'Climate system powered off');
      return next;
    });
  };

  const handleFlashLights = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsFlashingLights(true);
    showToast('Exterior headlights & signature LEDs flashed');
    setTimeout(() => setIsFlashingLights(false), 2000);
  };

  const handleHonkChirp = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsHonking(true);
    showToast('Acoustic locator chirp triggered');
    setTimeout(() => setIsHonking(false), 1500);
  };

  const handleRunDiagnostics = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsScanningDiagnostics(true);
    showToast('Initiating CAN-Bus & OBD-II ECU telemetry probe...');
    setTimeout(() => {
      setIsScanningDiagnostics(false);
      setDiagnosticReport('All 18 ECUs Nominal • Powertrain BMS 99.8% • CAN Bus 500kbps Verified • 0 Fault Codes');
      showToast('CAN-Bus Diagnostics: 0 Fault Codes Detected');
    }, 1200);
  };

  return (
    <div
      id="vehicle-car-device-control-card"
      className="group relative bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-2xl p-5 sm:p-6 shadow-sm transition-all duration-300 ease-out transform cursor-pointer hover:-translate-y-1.5 hover:scale-[1.02] hover:shadow-[0_0_32px_rgba(6,182,212,0.32)] hover:border-cyan-400 dark:hover:border-cyan-400 hover:ring-2 hover:ring-cyan-400/25"
    >
      {/* Ambient glowing backdrop pulse on hover */}
      <div className="absolute inset-0 -z-10 rounded-2xl bg-gradient-to-br from-cyan-500/0 via-cyan-500/0 to-cyan-500/0 group-hover:from-cyan-500/5 group-hover:via-blue-500/5 group-hover:to-cyan-400/10 transition-all duration-500 rounded-2xl pointer-events-none" />

      {/* Header Info */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-stone-300 dark:border-stone-800">
        <div className="flex items-center space-x-3">
          <div className={`p-2.5 rounded-xl transition-colors ${
            isFlashingLights
              ? 'bg-amber-400 text-stone-900 shadow-md ring-4 ring-amber-300/40'
              : 'bg-cyan-500/15 dark:bg-cyan-950/60 text-cyan-700 dark:text-cyan-400 border border-cyan-600/30 dark:border-cyan-800 group-hover:bg-cyan-500 group-hover:text-white transition-all'
          }`}>
            <Car className="w-5 h-5 transition-transform group-hover:scale-110" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100 tracking-tight">
                Vehicle / Car Device Control
              </h3>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-cyan-500/15 dark:bg-cyan-900/40 text-cyan-800 dark:text-cyan-300 font-semibold border border-cyan-600/30 dark:border-cyan-800">
                AAOS 14 • ECU
              </span>
            </div>
            <p className="text-xs text-stone-600 dark:text-stone-400 mt-0.5 font-medium">
              Connected Vehicle & In-Vehicle Telematics Hub • CAN-Bus 2.0B
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <span className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-full text-[10px] font-mono font-medium bg-emerald-500/15 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-600/30 dark:border-emerald-800 shadow-2xs">
            <Radio className="w-3 h-3 text-emerald-500 animate-pulse" />
            <span>ONLINE • 5G UWB</span>
          </span>
          <span className="text-[10px] font-mono px-2 py-1 rounded bg-stone-300/80 dark:bg-[#181818] text-stone-700 dark:text-stone-400 border border-stone-400/50 dark:border-stone-700">
            canbus://192.168.10.42
          </span>
        </div>
      </div>

      {/* Telemetry Dashboard Metrics Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 my-4">
        {/* Battery & Range */}
        <div className="p-3 rounded-xl bg-stone-300/60 dark:bg-[#181818] border border-stone-400/60 dark:border-stone-700/80 space-y-1.5">
          <div className="flex items-center justify-between text-stone-600 dark:text-stone-400">
            <span className="text-[11px] font-medium flex items-center gap-1">
              <BatteryCharging className="w-3.5 h-3.5 text-emerald-500" />
              <span>Battery</span>
            </span>
            <span className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400 font-semibold">Charging</span>
          </div>
          <div className="flex items-baseline space-x-1.5">
            <span className="text-lg font-bold text-stone-900 dark:text-stone-100 font-mono">94%</span>
            <span className="text-[10px] text-stone-600 dark:text-stone-400">82 kWh</span>
          </div>
          <div className="w-full bg-stone-200 dark:bg-stone-700 h-1.5 rounded-full overflow-hidden">
            <div className="bg-emerald-500 h-full rounded-full w-[94%]" />
          </div>
          <div className="text-[10px] text-stone-500 dark:text-stone-400 flex justify-between font-mono">
            <span>Range:</span>
            <span className="font-semibold text-stone-800 dark:text-stone-200">312 mi</span>
          </div>
        </div>

        {/* Cabin Climate */}
        <div className="p-3 rounded-xl bg-stone-300/60 dark:bg-[#181818] border border-stone-400/60 dark:border-stone-700/80 space-y-1.5">
          <div className="flex items-center justify-between text-stone-600 dark:text-stone-400">
            <span className="text-[11px] font-medium flex items-center gap-1">
              <Thermometer className="w-3.5 h-3.5 text-cyan-500" />
              <span>Climate</span>
            </span>
            <span className={`text-[10px] font-mono font-semibold ${isClimateOn ? 'text-cyan-700 dark:text-cyan-400' : 'text-stone-500'}`}>
              {isClimateOn ? 'ACTIVE' : 'OFF'}
            </span>
          </div>
          <div className="flex items-baseline space-x-1.5">
            <span className="text-lg font-bold text-stone-900 dark:text-stone-100 font-mono">{targetTemp}°C</span>
            <span className="text-[10px] text-stone-600 dark:text-stone-400">{Math.round((targetTemp * 9) / 5 + 32)}°F</span>
          </div>
          <div className="flex items-center gap-1.5 pt-0.5">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setTargetTemp((t) => Math.max(16, t - 1));
              }}
              className="w-5 h-5 rounded bg-stone-200 dark:bg-stone-700 text-stone-700 dark:text-stone-200 text-xs font-bold flex items-center justify-center hover:bg-stone-300 dark:hover:bg-stone-600"
              title="Lower Cabin Temperature"
            >
              -
            </button>
            <span className="text-[10px] text-stone-600 dark:text-stone-400 font-mono">Dual-Zone</span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setTargetTemp((t) => Math.min(28, t + 1));
              }}
              className="w-5 h-5 rounded bg-stone-200 dark:bg-stone-700 text-stone-700 dark:text-stone-200 text-xs font-bold flex items-center justify-center hover:bg-stone-300 dark:hover:bg-stone-600"
              title="Raise Cabin Temperature"
            >
              +
            </button>
          </div>
        </div>

        {/* Security & Locks */}
        <div className="p-3 rounded-xl bg-stone-300/60 dark:bg-[#181818] border border-stone-400/60 dark:border-stone-700/80 space-y-1.5">
          <div className="flex items-center justify-between text-stone-600 dark:text-stone-400">
            <span className="text-[11px] font-medium flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-blue-500" />
              <span>Security</span>
            </span>
            <span className="text-[10px] font-mono text-blue-600 dark:text-blue-400 font-semibold">SENTRY</span>
          </div>
          <div className="flex items-center space-x-1.5">
            {isLocked ? (
              <Lock className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            ) : (
              <Unlock className="w-4 h-4 text-amber-500" />
            )}
            <span className={`text-sm font-bold font-mono ${isLocked ? 'text-emerald-700 dark:text-emerald-300' : 'text-amber-600 dark:text-amber-400'}`}>
              {isLocked ? 'LOCKED' : 'UNLOCKED'}
            </span>
          </div>
          <p className="text-[10px] text-stone-600 dark:text-stone-400 font-mono">
            All 4 Doors & Trunk
          </p>
        </div>

        {/* Vehicle Speed & Tires */}
        <div className="p-3 rounded-xl bg-stone-300/60 dark:bg-[#181818] border border-stone-400/60 dark:border-stone-700/80 space-y-1.5">
          <div className="flex items-center justify-between text-stone-600 dark:text-stone-400">
            <span className="text-[11px] font-medium flex items-center gap-1">
              <Gauge className="w-3.5 h-3.5 text-purple-500" />
              <span>Drive State</span>
            </span>
            <span className="text-[10px] font-mono text-purple-600 dark:text-purple-400 font-semibold">PARK (P)</span>
          </div>
          <div className="flex items-baseline space-x-1">
            <span className="text-lg font-bold text-stone-900 dark:text-stone-100 font-mono">0</span>
            <span className="text-[10px] text-stone-600 dark:text-stone-400">mph</span>
          </div>
          <p className="text-[10px] text-stone-600 dark:text-stone-400 font-mono">
            Tires: 36 PSI (Nominal)
          </p>
        </div>
      </div>

      {/* Interactive Controls Strip */}
      <div className="pt-3 border-t border-stone-300 dark:border-stone-800 space-y-3">
        <div className="text-xs font-semibold uppercase tracking-wider text-stone-600 dark:text-stone-400 flex items-center justify-between">
          <span>Active Remote Commands & Hardware Controls</span>
          <span className="text-[10px] font-mono lowercase text-stone-400">telematics latency: 24ms</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {/* Lock / Unlock Toggle */}
          <button
            type="button"
            onClick={handleToggleLock}
            className={`flex items-center justify-center space-x-1.5 py-2 px-3 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
              isLocked
                ? 'bg-emerald-500/15 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border-emerald-600/30 dark:border-emerald-800 hover:bg-emerald-500/25'
                : 'bg-amber-500/15 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border-amber-600/30 dark:border-amber-800 hover:bg-amber-500/25'
            }`}
          >
            {isLocked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
            <span>{isLocked ? 'Unlock Doors' : 'Lock Doors'}</span>
          </button>

          {/* Climate Toggle */}
          <button
            type="button"
            onClick={handleToggleClimate}
            className={`flex items-center justify-center space-x-1.5 py-2 px-3 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
              isClimateOn
                ? 'bg-cyan-500/15 dark:bg-cyan-950/40 text-cyan-800 dark:text-cyan-300 border-cyan-600/30 dark:border-cyan-800 hover:bg-cyan-500/25'
                : 'bg-stone-300/70 dark:bg-[#181818] text-stone-800 dark:text-stone-300 border-stone-400/60 dark:border-stone-700 hover:bg-stone-300'
            }`}
          >
            <Thermometer className="w-3.5 h-3.5" />
            <span>{isClimateOn ? 'Turn Climate Off' : 'Pre-condition'}</span>
          </button>

          {/* Flash Headlights */}
          <button
            type="button"
            onClick={handleFlashLights}
            className={`flex items-center justify-center space-x-1.5 py-2 px-3 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
              isFlashingLights
                ? 'bg-amber-400 text-stone-900 border-amber-500 shadow-sm'
                : 'bg-stone-300/70 dark:bg-[#181818] text-stone-800 dark:text-stone-300 border-stone-400/60 dark:border-stone-700 hover:bg-stone-300 dark:hover:bg-stone-800'
            }`}
          >
            <Lightbulb className="w-3.5 h-3.5 text-amber-500" />
            <span>{isFlashingLights ? 'Flashing...' : 'Flash Lights'}</span>
          </button>

          {/* Acoustic Chirp */}
          <button
            type="button"
            onClick={handleHonkChirp}
            className={`flex items-center justify-center space-x-1.5 py-2 px-3 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
              isHonking
                ? 'bg-indigo-600 text-white border-indigo-700 shadow-sm'
                : 'bg-stone-300/70 dark:bg-[#181818] text-stone-800 dark:text-stone-300 border-stone-400/60 dark:border-stone-700 hover:bg-stone-300 dark:hover:bg-stone-800'
            }`}
          >
            <Volume2 className="w-3.5 h-3.5 text-indigo-500" />
            <span>{isHonking ? 'Chirping...' : 'Chirp Horn'}</span>
          </button>
        </div>

        {/* Secondary Action Row: Diagnostics & Deployment */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-2 pt-1">
          <button
            type="button"
            onClick={handleRunDiagnostics}
            disabled={isScanningDiagnostics}
            className="w-full sm:w-auto flex items-center justify-center space-x-1.5 py-2 px-3 rounded-lg bg-stone-300/75 dark:bg-[#181818] hover:bg-stone-300 dark:hover:bg-stone-800 text-stone-800 dark:text-stone-300 text-xs font-semibold border border-stone-400/60 dark:border-stone-700 transition cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isScanningDiagnostics ? 'animate-spin text-cyan-500' : 'text-stone-600 dark:text-stone-400'}`} />
            <span>{isScanningDiagnostics ? 'Scanning CAN-Bus...' : 'Run OBD-II Diagnostics'}</span>
          </button>

          {onDeployToVehicle && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onDeployToVehicle();
              }}
              disabled={isDeploying}
              className="w-full sm:w-auto flex items-center justify-center space-x-1.5 py-2 px-4 rounded-lg bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white text-xs font-semibold shadow-xs hover:shadow transition-all cursor-pointer"
            >
              <Zap className="w-3.5 h-3.5" />
              <span>{isDeploying ? 'Deploying to Vehicle...' : 'Deploy M2 to Vehicle Display'}</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Diagnostic Report Preview */}
        {diagnosticReport && (
          <div className="p-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-[11px] text-emerald-800 dark:text-emerald-300 flex items-center justify-between font-mono animate-in fade-in">
            <div className="flex items-center space-x-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{diagnosticReport}</span>
            </div>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setDiagnosticReport(null);
              }}
              className="text-stone-400 hover:text-stone-600 underline ml-2 text-[10px]"
            >
              dismiss
            </button>
          </div>
        )}

        {/* Live Feedback Toast */}
        {feedbackToast && (
          <div className="p-2 rounded-lg bg-stone-900 text-white text-xs font-medium flex items-center space-x-2 shadow-lg animate-in fade-in slide-in-from-bottom-2">
            <Sparkles className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
            <span>{feedbackToast}</span>
          </div>
        )}
      </div>
    </div>
  );
};
