import { PlayIcon, RotateCcwIcon, WrenchIcon } from './Icons';
import type { HudSnapshot } from '../game/types';

interface PauseOverlayProps {
  onResume: () => void;
  onOpenWorkshop: () => void;
  onRestart: () => void;
}

export function PauseOverlay({
  onResume,
  onOpenWorkshop,
  onRestart,
}: PauseOverlayProps) {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#0D0C0B]/75 p-4 backdrop-blur-xs">
      <div className="w-full max-w-sm rounded-lg border border-[#F2EDE4]/14 bg-[#1B1918] p-7 text-center text-[#F2EDE4] shadow-2xl">
        <h2 className="font-display text-4xl font-bold text-[#F6F2EA]">
          Game Paused
        </h2>
        <p className="mt-2 text-sm text-[#AFA598]">
          The E2 locomotive is holding on the line.
        </p>

        <div className="mt-7 flex flex-col gap-3">
          <button
            type="button"
            onClick={onResume}
            className="inline-flex items-center justify-center gap-2 rounded-md bg-[#E89020] px-5 py-3 text-sm font-semibold text-[#161412] transition-colors hover:bg-[#F3A033] cursor-pointer"
          >
            <PlayIcon className="h-4 w-4" />
            <span>Resume</span>
          </button>

          <button
            type="button"
            onClick={onOpenWorkshop}
            className="inline-flex items-center justify-center gap-2 rounded-md border border-[#F2EDE4]/15 bg-[#242220] px-5 py-3 text-sm font-medium text-[#F2EDE4] transition-colors hover:border-[#E89020]/50 cursor-pointer"
          >
            <WrenchIcon className="h-4 w-4" />
            <span>Open Workshop</span>
          </button>

          <button
            type="button"
            onClick={onRestart}
            className="inline-flex items-center justify-center gap-2 rounded-md border border-[#F2EDE4]/10 bg-transparent px-5 py-2.5 text-sm font-medium text-[#BFB6A8] transition-colors hover:text-[#F2EDE4] cursor-pointer"
          >
            <RotateCcwIcon className="h-4 w-4" />
            <span>Restart Run</span>
          </button>
        </div>
      </div>
    </div>
  );
}

interface GameOverModalProps {
  hud: HudSnapshot;
  onPlayAgain: () => void;
}

export function GameOverModal({ hud, onPlayAgain }: GameOverModalProps) {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#0D0C0B]/82 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-lg border border-[#DC3B3B]/35 bg-[#1B1918] p-8 text-[#F2EDE4] shadow-2xl">
        <div className="text-sm font-medium text-[#E8837C]">
          Boiler Ruptured · End of the Line
        </div>
        <h2 className="mt-1 font-display text-5xl font-bold text-[#F6F2EA]">
          Locomotive Lost
        </h2>
        <p className="mt-2 text-sm text-[#AFA598]">
          Your E2 class engine fell at {hud.regionLabel} ({hud.trainPositionMeters} m) during Wave{' '}
          {hud.wave}.
        </p>

        <dl className="mt-6 grid grid-cols-2 gap-4 border-y border-[#F2EDE4]/10 py-5">
          <div>
            <dt className="text-xs text-[#AFA598]">Final Score</dt>
            <dd className="mt-0.5 font-mono text-2xl font-bold text-[#F5BE49] tabular-nums">
              {hud.score.toLocaleString()}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[#AFA598]">Best Score</dt>
            <dd className="mt-0.5 font-mono text-2xl font-bold text-[#F2EDE4] tabular-nums">
              {hud.highScore.toLocaleString()}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[#AFA598]">Zombies Eliminated</dt>
            <dd className="mt-0.5 font-mono text-lg font-semibold text-[#E5DFD5] tabular-nums">
              {hud.kills.toLocaleString()}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[#AFA598]">Distance Covered</dt>
            <dd className="mt-0.5 font-mono text-lg font-semibold text-[#E5DFD5] tabular-nums">
              {hud.distanceMeters.toLocaleString()} m
            </dd>
          </div>
        </dl>

        <div className="mt-6">
          <button
            type="button"
            onClick={onPlayAgain}
            className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-[#E89020] px-6 py-3.5 text-base font-semibold text-[#161412] transition-colors hover:bg-[#F3A033] whitespace-nowrap cursor-pointer"
          >
            <RotateCcwIcon className="h-4 w-4" />
            <span>Play Again</span>
          </button>
        </div>
      </div>
    </div>
  );
}
