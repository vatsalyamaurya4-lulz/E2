import { useCallback, useEffect, useState } from 'react';
import titleArtUrl from '../assets/images/iron_e2_wasteland_title_1796636009766.jpg';
import {
  AlertTriangleIcon,
  CheckCircleIcon,
  CopyIcon,
  PlayIcon,
  RotateCcwIcon,
  SpinnerIcon,
  XCircleIcon,
} from './Icons';
import type { IronLineEngine } from '../game/engine';

export type LoadStatus = 'pending' | 'loading' | 'loaded' | 'warning' | 'failed';

export interface LoadFileEntry {
  id: string;
  filePath: string;
  label: string;
  critical: boolean;
  status: LoadStatus;
  durationMs: number | null;
  detail: string;
  errorStack?: string;
}

export interface LoadedGameBundle {
  EngineClass: typeof IronLineEngine;
  audioMutedSupported: boolean;
  entries: LoadFileEntry[];
}

interface LoadingScreenProps {
  onLoaded: (bundle: LoadedGameBundle) => void;
}

const TITLE_ART_URL = titleArtUrl;

const INITIAL_ENTRIES: LoadFileEntry[] = [
  {
    id: 'catalog',
    filePath: '/src/game/catalog.ts',
    label: 'Weapons & E2 Upgrade Catalog',
    critical: true,
    status: 'pending',
    durationMs: null,
    detail: 'Waiting to load',
  },
  {
    id: 'audio',
    filePath: '/src/game/audio.ts',
    label: 'Web Audio Synthesizer',
    critical: true,
    status: 'pending',
    durationMs: null,
    detail: 'Waiting to load',
  },
  {
    id: 'renderer',
    filePath: '/src/game/renderer.ts',
    label: '2D Top-Down Canvas Renderer',
    critical: true,
    status: 'pending',
    durationMs: null,
    detail: 'Waiting to load',
  },
  {
    id: 'engine',
    filePath: '/src/game/engine.ts',
    label: 'E2 Locomotive Simulation Engine',
    critical: true,
    status: 'pending',
    durationMs: null,
    detail: 'Waiting to load',
  },
  {
    id: 'titleArt',
    filePath: TITLE_ART_URL,
    label: 'Title Key Art Asset',
    critical: false,
    status: 'pending',
    durationMs: null,
    detail: 'Waiting to preload',
  },
  {
    id: 'fonts',
    filePath: 'document.fonts (Barlow Condensed, DM Sans, JetBrains Mono)',
    label: 'Typography Stylesheets',
    critical: false,
    status: 'pending',
    durationMs: null,
    detail: 'Waiting to verify',
  },
];

function preloadImage(url: string, timeoutMs = 6000): Promise<{ w: number; h: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    let settled = false;
    const timer = window.setTimeout(() => {
      if (!settled) {
        settled = true;
        reject(new Error(`Timed out after ${timeoutMs}ms while loading ${url}`));
      }
    }, timeoutMs);

    img.onload = () => {
      if (!settled) {
        settled = true;
        window.clearTimeout(timer);
        resolve({ w: img.naturalWidth, h: img.naturalHeight });
      }
    };
    img.onerror = () => {
      if (!settled) {
        settled = true;
        window.clearTimeout(timer);
        reject(new Error(`Browser failed to decode or fetch image at ${url}`));
      }
    };
    img.src = url;
  });
}

export function LoadingScreen({ onLoaded }: LoadingScreenProps) {
  const [entries, setEntries] = useState<LoadFileEntry[]>(INITIAL_ENTRIES);
  const [fatalError, setFatalError] = useState<string | null>(null);
  const [completedBundle, setCompletedBundle] = useState<LoadedGameBundle | null>(
    null
  );
  const [copied, setCopied] = useState(false);
  const [runId, setRunId] = useState(0);

  const updateEntry = useCallback(
    (id: string, patch: Partial<LoadFileEntry>) => {
      setEntries((prev) =>
        prev.map((item) => (item.id === id ? { ...item, ...patch } : item))
      );
    },
    []
  );

  useEffect(() => {
    let cancelled = false;
    const latestEntries: LoadFileEntry[] = INITIAL_ENTRIES.map((e) => ({ ...e }));

    const record = (id: string, patch: Partial<LoadFileEntry>) => {
      const idx = latestEntries.findIndex((e) => e.id === id);
      if (idx !== -1) {
        latestEntries[idx] = { ...latestEntries[idx], ...patch };
      }
      if (!cancelled) {
        updateEntry(id, patch);
      }
    };

    const runStep = async <T,>(
      id: string,
      critical: boolean,
      task: () => Promise<{ detail: string; value: T }>
    ): Promise<T | null> => {
      const t0 = performance.now();
      record(id, { status: 'loading', detail: 'Loading...' });
      try {
        const res = await task();
        const ms = Math.max(1, Math.round(performance.now() - t0));
        record(id, {
          status: 'loaded',
          durationMs: ms,
          detail: res.detail,
        });
        return res.value;
      } catch (err) {
        const ms = Math.max(1, Math.round(performance.now() - t0));
        const errorObj = err instanceof Error ? err : new Error(String(err));
        record(id, {
          status: critical ? 'failed' : 'warning',
          durationMs: ms,
          detail: errorObj.message,
          errorStack: errorObj.stack || errorObj.message,
        });
        if (critical) {
          throw errorObj;
        }
        return null;
      }
    };

    async function loadAll() {
      setEntries(INITIAL_ENTRIES.map((e) => ({ ...e })));
      setFatalError(null);
      setCompletedBundle(null);

      try {
        // 1. Catalog module
        await runStep('catalog', true, async () => {
          const mod = await import('../game/catalog');
          const weaponCount = mod.WEAPON_ORDER?.length ?? 0;
          const upgradeCount = mod.TRAIN_UPGRADE_ORDER?.length ?? 0;
          if (weaponCount === 0 || upgradeCount === 0) {
            throw new Error('Weapon or train upgrade definitions are empty.');
          }
          return {
            detail: `${weaponCount} weapons, ${upgradeCount} train armaments, ${mod.WAVE_COOLDOWN_SECONDS}s wave cooldown`,
            value: mod,
          };
        });
        if (cancelled) return;

        // 2. Audio module
        const audioMod = await runStep('audio', true, async () => {
          const mod = await import('../game/audio');
          if (!mod.soundEngine) {
            throw new Error('soundEngine export missing from /src/game/audio.ts');
          }
          const hasWebAudio =
            typeof window !== 'undefined' &&
            Boolean(
              window.AudioContext ||
                (window as unknown as { webkitAudioContext?: unknown })
                  .webkitAudioContext
            );
          return {
            detail: hasWebAudio
              ? 'Web Audio API available'
              : 'Web Audio unavailable (running silent fallback)',
            value: { hasWebAudio },
          };
        });
        if (cancelled) return;

        // 3. Renderer module + 2D Canvas smoke test
        await runStep('renderer', true, async () => {
          const mod = await import('../game/renderer');
          if (typeof mod.renderGameScene !== 'function') {
            throw new Error('renderGameScene export missing from /src/game/renderer.ts');
          }
          const testCanvas = document.createElement('canvas');
          testCanvas.width = 64;
          testCanvas.height = 64;
          const testCtx = testCanvas.getContext('2d');
          if (!testCtx) {
            throw new Error('Browser failed to initialize 2D Canvas rendering context.');
          }
          return {
            detail: 'Canvas 2D context verified',
            value: mod,
          };
        });
        if (cancelled) return;

        // 4. Core Simulation Engine + test initialization & frame check
        const engineClass = await runStep('engine', true, async () => {
          const mod = await import('../game/engine');
          if (typeof mod.IronLineEngine !== 'function') {
            throw new Error('IronLineEngine export missing from /src/game/engine.ts');
          }
          const probe = new mod.IronLineEngine();
          const snap = probe.getHudSnapshot();
          if (!snap || typeof snap.hp !== 'number') {
            throw new Error('Engine failed to produce initial HUD state snapshot.');
          }
          return {
            detail: `Engine verified (Wave ${snap.wave}, ${snap.waveTotalZombies} zombies, ${snap.maxHp} base HP)`,
            value: mod.IronLineEngine,
          };
        });
        if (cancelled || !engineClass) return;

        // 5. Title Key Art image preload (non-critical: has styled CSS fallback)
        await runStep('titleArt', false, async () => {
          const dims = await preloadImage(TITLE_ART_URL, 5000);
          return {
            detail: `Decoded ${dims.w} x ${dims.h} px`,
            value: dims,
          };
        });
        if (cancelled) return;

        // 6. Web Fonts readiness check (non-critical: falls back to system sans/mono)
        await runStep('fonts', false, async () => {
          if (document.fonts && document.fonts.ready) {
            await Promise.race([
              document.fonts.ready,
              new Promise((resolve) => window.setTimeout(resolve, 1800)),
            ]);
          }
          return {
            detail: 'Fonts ready',
            value: true,
          };
        });
        if (cancelled) return;

        const bundle: LoadedGameBundle = {
          EngineClass: engineClass,
          audioMutedSupported: Boolean(audioMod?.hasWebAudio),
          entries: latestEntries,
        };
        setCompletedBundle(bundle);

        const hasWarnings = latestEntries.some((e) => e.status === 'warning');
        if (!hasWarnings) {
          // Brief smooth handoff so the user can see 100% loaded before entering the title screen
          window.setTimeout(() => {
            if (!cancelled) {
              onLoaded(bundle);
            }
          }, 420);
        }
      } catch (err) {
        if (!cancelled) {
          const msg = err instanceof Error ? err.message : String(err);
          setFatalError(msg);
        }
      }
    }

    loadAll();

    return () => {
      cancelled = true;
    };
  }, [runId, onLoaded, updateEntry]);

  const finishedCount = entries.filter(
    (e) => e.status === 'loaded' || e.status === 'warning' || e.status === 'failed'
  ).length;
  const progressPct = Math.round((finishedCount / entries.length) * 100);
  const failedEntries = entries.filter(
    (e) => e.status === 'failed' || e.status === 'warning'
  );

  const handleCopyReport = () => {
    const bootErrors =
      (window as unknown as { __IRON_LINE_BOOT_ERRORS__?: string[] })
        .__IRON_LINE_BOOT_ERRORS__ || [];
    const lines = [
      'Iron Line E2 — Load & Diagnostics Report',
      `Timestamp: ${new Date().toISOString()}`,
      `Viewport: ${window.innerWidth}x${window.innerHeight} (DPR ${window.devicePixelRatio || 1})`,
      `UserAgent: ${navigator.userAgent}`,
      '',
      'Files:',
      ...entries.map(
        (e) =>
          `- [${e.status.toUpperCase()}] ${e.filePath} (${e.durationMs ?? 0}ms): ${e.detail}` +
          (e.errorStack ? `\n  Stack: ${e.errorStack}` : '')
      ),
    ];
    if (bootErrors.length > 0) {
      lines.push('', 'Pre-boot errors:', ...bootErrors);
    }
    navigator.clipboard
      ?.writeText(lines.join('\n'))
      .then(() => {
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2000);
      })
      .catch(() => {});
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#141312] p-4 md:p-8 text-[#F2EDE4]">
      <div className="w-full max-w-2xl rounded-lg border border-[#F2EDE4]/14 bg-[#1B1918] p-6 md:p-8 shadow-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-baseline justify-between gap-4">
          <div>
            <h1 className="font-display text-4xl font-bold tracking-tight text-[#F6F2EA]">
              Iron Line E2
            </h1>
            <p className="mt-1 text-sm text-[#AFA598]">
              {fatalError
                ? 'A required game file failed to load. Inspect the debug details below.'
                : completedBundle
                  ? 'All required files verified.'
                  : 'Loading locomotive modules and wasteland assets...'}
            </p>
          </div>
          <div className="font-mono text-2xl font-bold text-[#E89020] tabular-nums">
            {progressPct}%
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mt-5 h-2 w-full overflow-hidden rounded-sm bg-[#2A2724]">
          <div
            className={`h-full transition-all duration-200 ${
              fatalError ? 'bg-[#DC3B3B]' : 'bg-[#E89020]'
            }`}
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {/* Real Files Loading Table */}
        <div className="mt-6 divide-y divide-[#F2EDE4]/8 rounded-md border border-[#F2EDE4]/10 bg-[#151413]">
          {entries.map((item) => (
            <div
              key={item.id}
              className="flex items-start justify-between gap-4 px-4 py-3 text-sm"
            >
              <div className="flex items-start gap-3 min-w-0">
                <div className="mt-0.5 shrink-0">
                  {item.status === 'loading' && (
                    <SpinnerIcon className="h-4 w-4 animate-spin text-[#E89020]" />
                  )}
                  {item.status === 'loaded' && (
                    <CheckCircleIcon className="h-4 w-4 text-[#47B57E]" />
                  )}
                  {item.status === 'warning' && (
                    <AlertTriangleIcon className="h-4 w-4 text-[#E89020]" />
                  )}
                  {item.status === 'failed' && (
                    <XCircleIcon className="h-4 w-4 text-[#E5534B]" />
                  )}
                  {item.status === 'pending' && (
                    <div className="h-4 w-4 rounded-full border border-[#5C564E]" />
                  )}
                </div>

                <div className="min-w-0">
                  <div className="flex flex-wrap items-baseline gap-x-2">
                    <span className="font-medium text-[#F2EDE4]">
                      {item.label}
                    </span>
                    <span className="font-mono text-xs text-[#8E867B] truncate">
                      {item.filePath}
                    </span>
                  </div>
                  <div
                    className={`mt-0.5 text-xs ${
                      item.status === 'failed'
                        ? 'text-[#F28B82]'
                        : item.status === 'warning'
                          ? 'text-[#F2C14E]'
                          : 'text-[#9F9689]'
                    }`}
                  >
                    {item.detail}
                  </div>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-3 font-mono text-xs tabular-nums">
                <span
                  className={
                    item.status === 'failed'
                      ? 'font-semibold text-[#F28B82]'
                      : item.status === 'warning'
                        ? 'font-semibold text-[#F2C14E]'
                        : item.status === 'loaded'
                          ? 'text-[#6BE694]'
                          : item.status === 'loading'
                            ? 'text-[#E89020]'
                            : 'text-[#6E675E]'
                  }
                >
                  {item.status === 'pending'
                    ? 'Queued'
                    : item.status === 'loading'
                      ? 'Loading'
                      : item.status === 'loaded'
                        ? 'Loaded'
                        : item.status === 'warning'
                          ? 'Warning'
                          : 'Failed'}
                </span>
                <span className="w-14 text-right text-[#8E867B]">
                  {item.durationMs !== null ? `${item.durationMs} ms` : '—'}
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* Debug Stack Trace Panel if any failure or warning occurred */}
        {failedEntries.length > 0 && (
          <div className="mt-5 rounded-md border border-[#DC3B3B]/35 bg-[#191312] p-4">
            <div className="text-xs font-semibold text-[#F2A49E]">
              Debug Diagnostics
            </div>
            <pre className="mt-2 max-h-40 overflow-auto font-mono text-xs leading-relaxed text-[#E2D6C8] whitespace-pre-wrap break-words">
              {failedEntries
                .map(
                  (e) =>
                    `${e.filePath} (${e.status.toUpperCase()}):\n${e.errorStack || e.detail}`
                )
                .join('\n\n')}
            </pre>
          </div>
        )}

        {/* Action Controls */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            {(fatalError || failedEntries.length > 0) && (
              <>
                <button
                  type="button"
                  onClick={() => setRunId((n) => n + 1)}
                  className="inline-flex items-center gap-2 rounded-md bg-[#E89020] px-4 py-2.5 text-sm font-semibold text-[#161412] transition-colors hover:bg-[#F3A033] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <RotateCcwIcon className="h-4 w-4" />
                  <span>Retry Loading</span>
                </button>
                <button
                  type="button"
                  onClick={handleCopyReport}
                  className="inline-flex items-center gap-2 rounded-md border border-[#F2EDE4]/15 bg-[#242220] px-4 py-2.5 text-sm font-medium text-[#E5DFD5] transition-colors hover:border-[#E89020]/50 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <CopyIcon className="h-4 w-4" />
                  <span>{copied ? 'Copied Report' : 'Copy Debug Report'}</span>
                </button>
              </>
            )}
          </div>

          {completedBundle && (
            <button
              type="button"
              onClick={() => onLoaded(completedBundle)}
              className="inline-flex items-center gap-2 rounded-md bg-[#356E76] px-5 py-2.5 text-sm font-semibold text-[#F4F8F8] transition-colors hover:bg-[#41848E] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <PlayIcon className="h-4 w-4" />
              <span>Continue to Game</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
