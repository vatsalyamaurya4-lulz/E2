import { type ChangeEvent, useRef, useState } from 'react';
import titleArtUrl from '../assets/images/iron_e2_wasteland_title_1796636009766.jpg';
import { LOCOMOTIVES } from '../game/catalog';
import { parseImportedSaveJson } from '../game/saves';
import type { SaveGameData, SaveSlotSummary } from '../game/types';
import {
  PlayIcon,
  SaveIcon,
  TrainIcon,
  TrashIcon,
  VolumeOffIcon,
  VolumeOnIcon,
} from './Icons';

interface TitleScreenProps {
  highScore: number;
  muted: boolean;
  saveSlots: SaveSlotSummary[];
  onToggleMute: () => void;
  onStartNew: () => void;
  onLoadSave: (data: SaveGameData) => void;
  onDeleteSave: (slotId: string) => void;
  onImportSave: (data: SaveGameData) => void;
}

const TITLE_ART_SRC = titleArtUrl;

function formatSaveTimestamp(iso: string): string {
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

export function TitleScreen({
  highScore,
  muted,
  saveSlots,
  onToggleMute,
  onStartNew,
  onLoadSave,
  onDeleteSave,
  onImportSave,
}: TitleScreenProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const [showSaves, setShowSaves] = useState(false);
  const [importStatus, setImportStatus] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const latestSave = saveSlots.length > 0 ? saveSlots[0] : null;

  const handleExportSave = (slot: SaveSlotSummary) => {
    try {
      const json = JSON.stringify(slot.data, null, 2);
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `iron-line-save-day${slot.day}-w${slot.wave}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch {
      // ignore download errors
    }
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const raw = typeof reader.result === 'string' ? reader.result : '';
      const parsed = parseImportedSaveJson(raw);
      if (!parsed) {
        setImportStatus('Invalid save file format.');
        return;
      }
      setImportStatus('Save imported and loaded!');
      onImportSave(parsed);
    };
    reader.readAsText(file);
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center overflow-y-auto bg-[#141312] text-[#F2EDE4]">
      {/* Key Art Backdrop with CSS Fallback */}
      <div className="absolute inset-0 overflow-hidden">
        {!imgFailed ? (
          <img
            src={TITLE_ART_SRC}
            alt="Armored E2 class steam tank locomotive plowing through wasteland zombies"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover object-center opacity-85"
          />
        ) : (
          <div className="h-full w-full bg-gradient-to-br from-[#23211E] via-[#1C2A2D] to-[#141312]" />
        )}
        {/* Measured scrim for >= 4.5:1 text contrast */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#131211]/95 via-[#131211]/78 to-[#131211]/40" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#131211]/92 via-transparent to-[#131211]/55" />
      </div>

      {/* Top right audio toggle */}
      <div className="absolute top-6 right-8 z-20">
        <button
          type="button"
          onClick={onToggleMute}
          className="inline-flex items-center gap-2 rounded-md border border-[#F2EDE4]/15 bg-[#1B1918]/85 px-4 py-2 text-sm font-medium text-[#E5DFD5] transition-colors hover:border-[#E89020]/50 hover:text-[#F2EDE4] whitespace-nowrap shrink-0 cursor-pointer"
          aria-label={muted ? 'Unmute audio' : 'Mute audio'}
        >
          {muted ? (
            <VolumeOffIcon className="h-4 w-4" />
          ) : (
            <VolumeOnIcon className="h-4 w-4" />
          )}
          <span>{muted ? 'Sound Off' : 'Sound On'}</span>
        </button>
      </div>

      {/* Main Layout: Left Hero + Optional Right Save/Load Drawer */}
      <div className="relative z-10 mx-auto grid w-full max-w-6xl grid-cols-1 items-center gap-8 px-8 py-12 lg:grid-cols-12 md:px-12">
        <div className="lg:col-span-7">
          <div className="mb-3 flex flex-wrap items-center gap-2.5 text-sm font-medium text-[#D6CBB8]">
            <span>LB&amp;SCR E2 · E1 · Caledonian 812 · Pannier Tank</span>
            <span aria-hidden="true" className="text-[#E89020]">
              ·
            </span>
            <span>Countryside Railway Survival</span>
          </div>

          <h1
            className="font-display text-6xl font-bold tracking-tight text-[#F6F2EA] sm:text-7xl"
            style={{ textWrap: 'balance', lineHeight: 0.98 }}
          >
            Iron Line E2
          </h1>

          <p className="mt-5 max-w-xl text-base leading-relaxed text-[#CFC6B8]">
            Steam across a sunlit 14,400 m green valley trunk loop spanning five
            sparkling river bridges, six walkable trading towns, HopeTown, and
            the Grand Iron Trainyard. Explore towns on foot to meet locals and
            piece together six torn papers, fight alongside Krag in 30-zombie
            warehouse raids, and upgrade into late-game locomotives.
          </p>

          {/* Primary CTAs */}
          <div className="mt-8 flex flex-wrap items-center gap-3.5">
            {latestSave ? (
              <>
                <button
                  type="button"
                  onClick={() => onLoadSave(latestSave.data)}
                  className="inline-flex items-center gap-2.5 rounded-md bg-[#E89020] px-6 py-3.5 text-base font-semibold text-[#161412] transition-transform duration-150 hover:bg-[#F3A033] active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <PlayIcon className="h-5 w-5" />
                  <span>
                    Continue ({LOCOMOTIVES[latestSave.locomotiveId].shortName} ·
                    Day {latestSave.day})
                  </span>
                </button>
                <button
                  type="button"
                  onClick={onStartNew}
                  className="inline-flex items-center gap-2 rounded-md border border-[#F2EDE4]/20 bg-[#1F1D1B]/90 px-5 py-3.5 text-sm font-semibold text-[#F2EDE4] transition-colors hover:border-[#E89020]/60 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>New Run</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={onStartNew}
                className="inline-flex items-center gap-2.5 rounded-md bg-[#E89020] px-7 py-3.5 text-base font-semibold text-[#161412] transition-transform duration-150 hover:bg-[#F3A033] active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <PlayIcon className="h-5 w-5" />
                <span>Start Game</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowSaves((v) => !v)}
              className={`inline-flex items-center gap-2 rounded-md border px-4 py-3.5 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                showSaves
                  ? 'border-[#E89020]/65 bg-[#2A2218] text-[#F5BE49]'
                  : 'border-[#F2EDE4]/18 bg-[#1B1918]/85 text-[#E5DFD5] hover:border-[#E89020]/50'
              }`}
            >
              <SaveIcon className="h-4 w-4" />
              <span>
                Load / Saves{saveSlots.length > 0 ? ` (${saveSlots.length})` : ''}
              </span>
            </button>

            {highScore > 0 && (
              <div className="ml-1 text-sm text-[#BFB6A7]">
                <span>Best</span>
                <span className="ml-2 font-mono text-base font-bold text-[#F2C14E] tabular-nums">
                  {highScore.toLocaleString()}
                </span>
              </div>
            )}
          </div>

          {/* Clean unboxed controls breakdown */}
          <div className="mt-9 max-w-xl border-t border-[#F2EDE4]/12 pt-5">
            <h2 className="text-sm font-semibold text-[#E8DFD2]">Controls</h2>
            <dl className="mt-3 grid grid-cols-2 gap-x-8 gap-y-2 text-sm">
              <div className="flex items-baseline justify-between gap-3">
                <dt className="text-[#AEA496]">Drive &amp; Reverse</dt>
                <dd className="font-mono text-xs font-semibold text-[#F2EDE4]">
                  D / A or W / S
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <dt className="text-[#AEA496]">Aim &amp; Shoot</dt>
                <dd className="font-mono text-xs font-semibold text-[#F2EDE4]">
                  Mouse + Click
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <dt className="text-[#AEA496]">Steam Blast / Headlights</dt>
                <dd className="font-mono text-xs font-semibold text-[#F2EDE4]">
                  Space / L
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <dt className="text-[#AEA496]">Map / Notes / Interact</dt>
                <dd className="font-mono text-xs font-semibold text-[#F2EDE4]">
                  M / N / E
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <dt className="text-[#AEA496]">Workshop / Weapons</dt>
                <dd className="font-mono text-xs font-semibold text-[#F2EDE4]">
                  B / Keys 1 – 5
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <dt className="text-[#AEA496]">Reload / Save &amp; Pause</dt>
                <dd className="font-mono text-xs font-semibold text-[#F2EDE4]">
                  R / Esc
                </dd>
              </div>
            </dl>
          </div>
        </div>

        {/* Right Column: Save / Load Manager Panel (shown automatically when toggled or when user clicks Load/Saves) */}
        {(showSaves || saveSlots.length > 0) && (
          <div className="lg:col-span-5">
            <div className="rounded-lg border border-[#F2EDE4]/14 bg-[#181615]/92 p-5 shadow-2xl backdrop-blur-sm">
              <div className="flex items-center justify-between gap-3 border-b border-[#F2EDE4]/10 pb-3.5">
                <div className="flex items-center gap-2">
                  <SaveIcon className="h-4 w-4 text-[#F5BE49]" />
                  <h2 className="font-display text-2xl font-bold text-[#F6F2EA]">
                    Saved Runs
                  </h2>
                </div>

                <div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="application/json,.json"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="rounded border border-[#F2EDE4]/18 bg-[#242220] px-3 py-1.5 text-xs font-semibold text-[#E5DFD5] transition-colors hover:border-[#E89020]/55 whitespace-nowrap cursor-pointer"
                  >
                    Import .json
                  </button>
                </div>
              </div>

              {importStatus && (
                <div className="mt-3 rounded border border-[#E89020]/35 bg-[#262018] px-3 py-2 text-xs text-[#F5BE49]">
                  {importStatus}
                </div>
              )}

              {saveSlots.length === 0 ? (
                <div className="py-6 text-center text-sm text-[#AFA598]">
                  No saved runs found yet. Your progress autosaves after every
                  wave clear, delivery, or train purchase—or press{' '}
                  <strong className="text-[#E5DFD5]">Esc</strong> in-game to
                  save manually.
                </div>
              ) : (
                <div className="mt-3.5 max-h-[340px] space-y-2.5 overflow-y-auto pr-1">
                  {saveSlots.map((slot) => {
                    const loco = LOCOMOTIVES[slot.locomotiveId] ?? LOCOMOTIVES.e2;
                    return (
                      <div
                        key={slot.slotId}
                        className="rounded-md border border-[#F2EDE4]/10 bg-[#211F1D] p-3.5 transition-colors hover:border-[#E89020]/40"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="truncate text-sm font-semibold text-[#F6F2EA]">
                              {slot.label}
                            </div>
                            <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-[11px] text-[#BFB6A8] tabular-nums">
                              <span className="inline-flex items-center gap-1 text-[#9AC6FF]">
                                <TrainIcon className="h-3 w-3" />
                                {loco.shortName}
                              </span>
                              <span>·</span>
                              <span>Day {slot.day}</span>
                              <span>·</span>
                              <span>Wave {slot.wave}</span>
                              <span>·</span>
                              <span className="text-[#F5BE49]">
                                {slot.coins.toLocaleString()} Coins
                              </span>
                            </div>
                          </div>
                          <span className="font-mono text-[10px] text-[#8E867B] shrink-0">
                            {formatSaveTimestamp(slot.savedAt)}
                          </span>
                        </div>

                        <div className="mt-3 flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onLoadSave(slot.data)}
                            className="flex-1 rounded bg-[#E89020] px-3 py-1.5 text-xs font-semibold text-[#161412] transition-colors hover:bg-[#F3A033] whitespace-nowrap cursor-pointer"
                          >
                            Load Run
                          </button>
                          <button
                            type="button"
                            onClick={() => handleExportSave(slot)}
                            className="rounded border border-[#F2EDE4]/15 bg-[#2A2724] px-2.5 py-1.5 text-xs font-medium text-[#D6CEC2] transition-colors hover:border-[#E89020]/50 whitespace-nowrap cursor-pointer"
                            title="Export save file as JSON"
                          >
                            Export
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteSave(slot.slotId)}
                            className="inline-flex h-7 w-7 items-center justify-center rounded border border-[#F2EDE4]/12 bg-[#262321] text-[#A99F91] transition-colors hover:border-[#DC3B3B]/50 hover:text-[#F28B82] cursor-pointer"
                            aria-label={`Delete ${slot.label}`}
                            title="Delete save"
                          >
                            <TrashIcon className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
