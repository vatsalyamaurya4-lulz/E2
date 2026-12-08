import { useState } from 'react';
import titleArtUrl from '../assets/images/iron_e2_wasteland_title_1796636009766.jpg';
import { PlayIcon, VolumeOffIcon, VolumeOnIcon } from './Icons';

interface TitleScreenProps {
  highScore: number;
  muted: boolean;
  onToggleMute: () => void;
  onStart: () => void;
}

const TITLE_ART_SRC = titleArtUrl;

export function TitleScreen({
  highScore,
  muted,
  onToggleMute,
  onStart,
}: TitleScreenProps) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div className="fixed inset-0 z-30 flex items-center bg-[#141312] text-[#F2EDE4]">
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
        <div className="absolute inset-0 bg-gradient-to-r from-[#131211]/95 via-[#131211]/75 to-[#131211]/25" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#131211]/90 via-transparent to-[#131211]/55" />
      </div>

      {/* Top right audio toggle */}
      <div className="absolute top-6 right-8 z-20">
        <button
          type="button"
          onClick={onToggleMute}
          className="inline-flex items-center gap-2 rounded-md border border-[#F2EDE4]/15 bg-[#1B1918]/85 px-4 py-2 text-sm font-medium text-[#E5DFD5] transition-colors hover:border-[#E89020]/50 hover:text-[#F2EDE4] whitespace-nowrap shrink-0 cursor-pointer"
          aria-label={muted ? 'Unmute audio' : 'Mute audio'}
        >
          {muted ? <VolumeOffIcon className="h-4 w-4" /> : <VolumeOnIcon className="h-4 w-4" />}
          <span>{muted ? 'Sound Off' : 'Sound On'}</span>
        </button>
      </div>

      {/* Left-aligned focal content column */}
      <div className="relative z-10 mx-auto w-full max-w-6xl px-8 md:px-12">
        <div className="max-w-xl">
          <div className="mb-3 flex items-center gap-2.5 text-sm font-medium text-[#D6CBB8]">
            <span>LB&amp;SCR E2 Class 0-6-0T</span>
            <span aria-hidden="true" className="text-[#E89020]">
              ·
            </span>
            <span>Top-Down Wasteland Survival</span>
          </div>

          <h1
            className="font-display text-6xl font-bold tracking-tight text-[#F6F2EA] sm:text-7xl"
            style={{ textWrap: 'balance', lineHeight: 0.98 }}
          >
            Iron Line E2
          </h1>

          <p className="mt-5 text-base leading-relaxed text-[#CFC6B8]">
            Command a weathered E2 tank locomotive across the ruined iron tracks.
            Hold off zombie waves, recruit wasteland NPCs during intermissions to
            unlock the railway map and raid supply warehouses for brass coins,
            and bolt heavy weapons and armor directly onto your engine.
          </p>

          {/* Primary CTA */}
          <div className="mt-8 flex flex-wrap items-center gap-6">
            <button
              type="button"
              onClick={onStart}
              className="inline-flex items-center gap-2.5 rounded-md bg-[#E89020] px-7 py-3.5 text-base font-semibold text-[#161412] transition-transform duration-150 hover:bg-[#F3A033] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E89020] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <PlayIcon className="h-5 w-5" />
              <span>Start Game</span>
            </button>

            {highScore > 0 && (
              <div className="text-sm text-[#BFB6A7]">
                <span>Best Score</span>
                <span className="ml-2 font-mono text-base font-bold text-[#F2C14E] tabular-nums">
                  {highScore.toLocaleString()}
                </span>
              </div>
            )}
          </div>

          {/* Clean unboxed controls breakdown */}
          <div className="mt-10 border-t border-[#F2EDE4]/12 pt-6">
            <h2 className="text-sm font-semibold text-[#E8DFD2]">Controls</h2>
            <dl className="mt-3 grid grid-cols-2 gap-x-8 gap-y-2.5 text-sm">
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
                <dt className="text-[#AEA496]">Steam Blast</dt>
                <dd className="font-mono text-xs font-semibold text-[#F2EDE4]">
                  Space
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <dt className="text-[#AEA496]">Map / Interact</dt>
                <dd className="font-mono text-xs font-semibold text-[#F2EDE4]">
                  M / E
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <dt className="text-[#AEA496]">Workshop / Weapons</dt>
                <dd className="font-mono text-xs font-semibold text-[#F2EDE4]">
                  B / Keys 1 – 5
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <dt className="text-[#AEA496]">Reload / Pause</dt>
                <dd className="font-mono text-xs font-semibold text-[#F2EDE4]">
                  R / Esc
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </div>
    </div>
  );
}
