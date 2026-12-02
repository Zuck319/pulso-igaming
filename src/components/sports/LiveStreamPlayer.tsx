import React, { useEffect, useRef, useState } from 'react';
import Hls from 'hls.js';
import { motion } from 'framer-motion';
import {
  Link2,
  Maximize2,
  Pause,
  Play,
  Radio,
  Settings2,
  Tv,
  Volume2,
  VolumeX,
  Wifi,
} from 'lucide-react';
import type { SportEvent } from '../../types';
import { cn, formatClock } from '../../utils/formatters';

interface LiveStreamPlayerProps {
  event: SportEvent;
}

const DEFAULT_PUBLIC_HLS_STREAM = 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8';

export const LiveStreamPlayer: React.FC<LiveStreamPlayerProps> = ({ event }) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [streamMode, setStreamMode] = useState<'hls' | 'stadium'>('hls');
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(true);
  const [quality, setQuality] = useState<'1080p60' | '720p' | 'Auto'>('Auto');
  const [customHlsUrl, setCustomHlsUrl] = useState(event.streamUrl || DEFAULT_PUBLIC_HLS_STREAM);
  const [showHlsInput, setShowHlsInput] = useState(false);
  const [hlsStatus, setHlsStatus] = useState<'loading' | 'live' | 'error'>('loading');

  // Attach real hls.js engine when in HLS video mode
  useEffect(() => {
    if (streamMode !== 'hls' || !customHlsUrl || !videoRef.current) return;
    const video = videoRef.current;
    let hls: Hls | null = null;
    setHlsStatus('loading');

    if (Hls.isSupported() && customHlsUrl.includes('.m3u8')) {
      hls = new Hls({
        enableWorker: true,
        lowLatencyMode: true,
      });
      hls.loadSource(customHlsUrl);
      hls.attachMedia(video);
      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        setHlsStatus('live');
        video.muted = isMuted;
        if (isPlaying) {
          video.play().catch(() => {});
        }
      });
      hls.on(Hls.Events.ERROR, (_evt, data) => {
        if (data.fatal) {
          setHlsStatus('error');
        }
      });
    } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
      video.src = customHlsUrl;
      video.muted = isMuted;
      setHlsStatus('live');
      if (isPlaying) video.play().catch(() => {});
    } else {
      video.src = customHlsUrl;
      video.muted = isMuted;
      setHlsStatus('live');
      if (isPlaying) video.play().catch(() => {});
    }

    return () => {
      if (hls) {
        hls.destroy();
      }
    };
  }, [streamMode, customHlsUrl]);

  // Sync play/pause & mute with native video element
  useEffect(() => {
    const video = videoRef.current;
    if (!video || streamMode !== 'hls') return;
    video.muted = isMuted;
    if (isPlaying) {
      video.play().catch(() => {});
    } else {
      video.pause();
    }
  }, [isPlaying, isMuted, streamMode]);

  return (
    <div
      ref={containerRef}
      className="relative overflow-hidden rounded-2xl border border-[#262C38] bg-[#0B0D11] aspect-[16/9] max-h-[380px] w-full select-none group"
    >
      {streamMode === 'hls' && customHlsUrl ? (
        <div className="relative h-full w-full bg-black">
          <video
            ref={videoRef}
            autoPlay
            muted={isMuted}
            playsInline
            loop
            className="h-full w-full object-cover"
          />
          {hlsStatus === 'loading' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#0B0D11]/80 text-xs text-[#9BA3B4] gap-2">
              <span className="h-6 w-6 rounded-full border-2 border-[#00E676] border-t-transparent animate-spin" />
              <span>Conectando señal HLS (.m3u8) en tiempo real...</span>
            </div>
          )}
          {hlsStatus === 'error' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#0B0D11]/90 p-4 text-center gap-2">
              <p className="text-xs font-bold text-[#FF4D5E]">No se pudo reproducir esta URL HLS</p>
              <button
                type="button"
                onClick={() => setStreamMode('stadium')}
                className="rounded-lg bg-[#00E676] px-3 py-1.5 text-xs font-extrabold text-[#08120C] cursor-pointer"
              >
                Cambiar a Visor Táctico Broadcast
              </button>
            </div>
          )}
        </div>
      ) : (
        /* Interactive High-Frame-Rate Stadium Broadcast View */
        <div className="relative h-full w-full overflow-hidden bg-gradient-to-br from-[#0D1E17] via-[#0B1218] to-[#0D1017]">
          <div
            className="absolute inset-0 opacity-35"
            style={{
              backgroundImage:
                'radial-gradient(circle at 20% 10%, rgba(0,230,118,0.28), transparent 45%), radial-gradient(circle at 80% 10%, rgba(56,189,248,0.22), transparent 45%)',
            }}
          />

          <svg
            viewBox="0 0 800 450"
            className="absolute inset-0 h-full w-full opacity-40"
            preserveAspectRatio="xMidYMid slice"
          >
            <defs>
              <linearGradient id="turfGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#0D3B26" stopOpacity="0.65" />
                <stop offset="100%" stopColor="#071E14" stopOpacity="0.95" />
              </linearGradient>
            </defs>
            <polygon points="120,110 680,110 780,420 20,420" fill="url(#turfGrad)" stroke="#00E676" strokeOpacity="0.35" strokeWidth="2" />
            <line x1="400" y1="110" x2="400" y2="420" stroke="#00E676" strokeOpacity="0.35" strokeWidth="2" />
            <ellipse cx="400" cy="255" rx="75" ry="38" fill="none" stroke="#00E676" strokeOpacity="0.35" strokeWidth="2" />
            <polygon points="100,190 190,190 175,320 65,320" fill="none" stroke="#00E676" strokeOpacity="0.3" strokeWidth="1.5" />
            <polygon points="700,190 610,190 625,320 735,320" fill="none" stroke="#00E676" strokeOpacity="0.3" strokeWidth="1.5" />
          </svg>

          {isPlaying && (
            <motion.div
              animate={{
                left: `${18 + event.tracker.ballX * 0.64}%`,
                top: `${32 + event.tracker.ballY * 0.44}%`,
              }}
              transition={{ type: 'spring', stiffness: 70, damping: 16 }}
              className="absolute -translate-x-1/2 -translate-y-1/2"
            >
              <div className="relative flex items-center justify-center">
                <span className="absolute h-14 w-14 rounded-full bg-[#00E676]/20 animate-ping" />
                <span className="h-4 w-4 rounded-full bg-white shadow-[0_0_20px_#00E676] ring-2 ring-[#00E676]" />
              </div>
            </motion.div>
          )}
        </div>
      )}

      {/* Broadcast Ticker Overlay */}
      <div className="absolute bottom-14 left-4 right-4 flex items-center justify-between pointer-events-none z-10">
        <div className="inline-flex items-center gap-2 rounded-xl bg-[#0F1115]/80 backdrop-blur-md border border-white/10 px-3 py-1.5">
          <Radio className="h-3.5 w-3.5 text-[#00E676] animate-pulse" />
          <span className="text-xs font-semibold text-white truncate max-w-[240px] sm:max-w-md">
            {event.tracker.eventText}
          </span>
        </div>
        <div className="hidden sm:flex items-center gap-1.5 rounded-xl bg-[#0F1115]/80 backdrop-blur-md border border-white/10 px-2.5 py-1 text-[10px] font-mono text-[#9BA3B4]">
          <Wifi className="h-3 w-3 text-[#00E676]" />
          {streamMode === 'hls' ? 'HLS.js Real · .m3u8' : 'Broadcast Táctico'}
        </div>
      </div>

      {/* Top Broadcast HUD: Scoreboard Bug + Mode Switch */}
      <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2 z-10">
        <div className="flex items-center gap-2 rounded-xl bg-[#0F1115]/85 backdrop-blur-md border border-white/10 px-2.5 py-1.5 shadow-lg">
          <span className="inline-flex items-center gap-1 rounded-md bg-[#FF4D5E] px-1.5 py-0.5 text-[10px] font-extrabold text-white">
            <span className="h-1.5 w-1.5 rounded-full bg-white live-dot" />
            LIVE
          </span>
          <div className="flex items-center gap-1.5 text-xs font-extrabold text-white font-mono">
            <span style={{ color: event.home.color }}>{event.home.shortName}</span>
            <span className="rounded bg-white/10 px-1.5 py-0.5 tabular-nums">
              {event.home.score} - {event.away.score}
            </span>
            <span style={{ color: event.away.color }}>{event.away.shortName}</span>
          </div>
          {event.isLive && (
            <span className="text-[11px] font-mono font-bold text-[#00E676] border-l border-white/15 pl-2 tabular-nums">
              {formatClock(event.minute, event.second, event.sportId)}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setStreamMode((m) => (m === 'hls' ? 'stadium' : 'hls'))}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-xl backdrop-blur-md border px-2.5 py-1.5 text-[11px] font-bold transition-colors cursor-pointer',
              streamMode === 'hls'
                ? 'bg-[#00E676]/20 border-[#00E676]/50 text-[#00E676]'
                : 'bg-[#0F1115]/85 border-white/10 text-[#CBD3E1]'
            )}
          >
            <Tv className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">
              {streamMode === 'hls' ? 'Video HLS Real' : 'Modo Estadio'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setShowHlsInput((s) => !s)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F1115]/85 backdrop-blur-md border border-white/10 px-2.5 py-1.5 text-[11px] font-semibold text-[#CBD3E1] hover:text-white hover:border-[#00E676]/40 transition-colors cursor-pointer"
            title="Cambiar URL HLS (.m3u8)"
          >
            <Link2 className="h-3.5 w-3.5 text-[#00E676]" />
            <span className="hidden sm:inline">URL .m3u8</span>
          </button>
        </div>
      </div>

      {/* Custom HLS URL Drawer */}
      {showHlsInput && (
        <div className="absolute top-14 right-3 z-20 w-80 rounded-xl border border-[#2F3645] bg-[#14171D]/95 backdrop-blur-xl p-3 shadow-2xl space-y-2">
          <p className="text-[11px] font-bold text-white">Fuente HLS (.m3u8) Activa</p>
          <input
            type="url"
            value={customHlsUrl}
            onChange={(e) => {
              setCustomHlsUrl(e.target.value);
              setStreamMode('hls');
            }}
            placeholder="https://stream.proveedor.com/live.m3u8"
            className="w-full rounded-lg border border-[#2A303D] bg-[#0F1115] px-2.5 py-1.5 text-xs text-white placeholder-[#565E70] focus:border-[#00E676] focus:outline-none"
          />
          <button
            type="button"
            onClick={() => {
              setCustomHlsUrl(DEFAULT_PUBLIC_HLS_STREAM);
              setStreamMode('hls');
            }}
            className="text-[10px] font-bold text-[#00E676] hover:underline cursor-pointer"
          >
            Restaurar stream público Mux HLS
          </button>
        </div>
      )}

      {/* Bottom Controls Bar */}
      <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/90 via-black/50 to-transparent px-3.5 py-2.5 flex items-center justify-between z-10">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsPlaying((p) => !p)}
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
          >
            {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={() => setIsMuted((m) => !m)}
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
          >
            {isMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4 text-[#00E676]" />}
          </button>
          <span className="text-[11px] font-semibold text-[#CBD3E1] hidden sm:inline">
            PULSO TV · {event.league}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() =>
              setQuality((q) => (q === '1080p60' ? '720p' : q === '720p' ? 'Auto' : '1080p60'))
            }
            className="inline-flex items-center gap-1 rounded-lg bg-white/10 hover:bg-white/20 px-2 py-1 text-[11px] font-mono font-bold text-white transition-colors cursor-pointer"
          >
            <Settings2 className="h-3 w-3 text-[#00E676]" />
            {quality}
          </button>
          <button
            type="button"
            onClick={() => {
              if (!document.fullscreenElement) {
                containerRef.current?.requestFullscreen?.().catch(() => {});
              } else {
                document.exitFullscreen?.().catch(() => {});
              }
            }}
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
            title="Pantalla completa"
          >
            <Maximize2 className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
