import { useState } from 'react';
import { LOCOMOTIVES } from '../game/catalog';
import type { HudSnapshot } from '../game/types';
import {
  CheckIcon,
  HomeIcon,
  PlayIcon,
  RotateCcwIcon,
  SaveIcon,
  TrainIcon,
  WrenchIcon,
} from './Icons';

interface PauseOverlayProps {
  hud: HudSnapshot;
  onResume: () => void;
  onOpenWorkshop: () => void;
  onSaveSlot: (slotId: string, label: string) => void;
  onReturnToTitle: () => void;
  onRestart: () => void;
  onExitExploration?: () => void;
}

export function PauseOverlay({
  hud,
  onResume,
  onOpenWorkshop,
  onSaveSlot,
  onReturnToTitle,
  onRestart,
  onExitExploration,
}: PauseOverlayProps) {
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const activeLoco = LOCOMOTIVES[hud.locomotiveId];

  const handleSave = (slotId: string, slotName: string) => {
    const label = `${slotName} · ${activeLoco.shortName} Day ${hud.day} W${hud.wave}`;
    onSaveSlot(slotId, label);
    setSavedNotice(`Saved to ${slotName}!`);
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#0D0C0B]/78 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-lg border border-[#F2EDE4]/14 bg-[#1B1918] p-7 text-center text-[#F2EDE4] shadow-2xl">
        <h2 className="font-display text-4xl font-bold text-[#F6F2EA]">
          Game Paused
        </h2>
        <p className="mt-1.5 text-sm text-[#AFA598]">
          {activeLoco.name} holding at {hud.regionLabel} (Day {hud.day} · Wave{' '}
          {hud.wave}).
        </p>

        {/* Save Slots Row */}
        <div className="mt-5 rounded-md border border-[#F2EDE4]/10 bg-[#151412] p-3.5 text-left">
          <div className="flex items-center justify-between text-xs font-semibold text-[#D6CEC2]">
            <span className="inline-flex items-center gap-1.5">
              <SaveIcon className="h-3.5 w-3.5 text-[#F5BE49]" />
              <span>Save Progress</span>
            </span>
            {savedNotice && (
              <span className="inline-flex items-center gap-1 text-[#6BE694]">
                <CheckIcon className="h-3.5 w-3.5" />
                {savedNotice}
              </span>
            )}
          </div>
          <div className="mt-2.5 grid grid-cols-3 gap-2">
            {(['slot_1', 'slot_2', 'slot_3'] as const).map((slotId, idx) => (
              <button
                key={slotId}
                type="button"
                onClick={() => handleSave(slotId, `Slot ${idx + 1}`)}
                className="rounded border border-[#F2EDE4]/15 bg-[#242220] px-2.5 py-2 text-xs font-semibold text-[#E5DFD5] transition-colors hover:border-[#E89020]/60 hover:text-[#F5BE49] whitespace-nowrap cursor-pointer"
              >
                Slot {idx + 1}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="inline-flex items-center justify-center gap-2 rounded-md bg-[#E89020] px-5 py-3 text-sm font-semibold text-[#161412] transition-colors hover:bg-[#F3A033] cursor-pointer"
          >
            <PlayIcon className="h-4 w-4" />
            <span>Resume</span>
          </button>

          {hud.playMode !== 'TRAIN' && onExitExploration && (
            <button
              type="button"
              onClick={onExitExploration}
              className="inline-flex items-center justify-center gap-2 rounded-md border border-[#E89020]/45 bg-[#252018] px-5 py-2.5 text-sm font-semibold text-[#F5BE49] transition-colors hover:border-[#E89020] cursor-pointer"
            >
              <TrainIcon className="h-4 w-4" />
              <span>
                {hud.playMode === 'OCEAN_LINE'
                  ? 'Return to Pinecrest Depot'
                  : 'Return to Locomotive'}
              </span>
            </button>
          )}

          {(hud.playMode === 'TRAIN' || hud.playMode === 'OCEAN_LINE') && (
            <button
              type="button"
              onClick={onOpenWorkshop}
              className="inline-flex items-center justify-center gap-2 rounded-md border border-[#F2EDE4]/15 bg-[#242220] px-5 py-2.5 text-sm font-medium text-[#F2EDE4] transition-colors hover:border-[#E89020]/50 cursor-pointer"
            >
              <WrenchIcon className="h-4 w-4" />
              <span>Open Workshop</span>
            </button>
          )}

          <button
            type="button"
            onClick={onReturnToTitle}
            className="inline-flex items-center justify-center gap-2 rounded-md border border-[#F2EDE4]/15 bg-[#201E1C] px-5 py-2.5 text-sm font-medium text-[#E5DFD5] transition-colors hover:border-[#E89020]/50 cursor-pointer"
          >
            <HomeIcon className="h-4 w-4" />
            <span>Save &amp; Return to Title</span>
          </button>

          <button
            type="button"
            onClick={onRestart}
            className="inline-flex items-center justify-center gap-2 rounded-md border border-[#F2EDE4]/10 bg-transparent px-5 py-2 text-xs font-medium text-[#BFB6A8] transition-colors hover:text-[#F2EDE4] cursor-pointer"
          >
            <RotateCcwIcon className="h-3.5 w-3.5" />
            <span>Restart New Run</span>
          </button>
        </div>
      </div>
    </div>
  );
}

interface GameOverModalProps {
  hud: HudSnapshot;
  onPlayAgain: () => void;
  onReturnToTitle: () => void;
}

export function GameOverModal({
  hud,
  onPlayAgain,
  onReturnToTitle,
}: GameOverModalProps) {
  const activeLoco = LOCOMOTIVES[hud.locomotiveId];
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
          Your {activeLoco.name} fell at {hud.regionLabel} (
          {hud.trainPositionMeters.toLocaleString()} m) on Day {hud.day} during
          Wave {hud.wave}.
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
            <dt className="text-xs text-[#AFA598]">Freight Deliveries</dt>
            <dd className="mt-0.5 font-mono text-lg font-semibold text-[#E5DFD5] tabular-nums">
              {hud.deliveriesCompleted.toLocaleString()}
            </dd>
          </div>
        </dl>

        <div className="mt-6 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onPlayAgain}
            className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-[#E89020] px-6 py-3.5 text-base font-semibold text-[#161412] transition-colors hover:bg-[#F3A033] whitespace-nowrap cursor-pointer"
          >
            <RotateCcwIcon className="h-4 w-4" />
            <span>Start New Run</span>
          </button>
          <button
            type="button"
            onClick={onReturnToTitle}
            className="inline-flex w-full items-center justify-center gap-2 rounded-md border border-[#F2EDE4]/15 bg-[#242220] px-5 py-2.5 text-sm font-medium text-[#E5DFD5] transition-colors hover:border-[#E89020]/50 whitespace-nowrap cursor-pointer"
          >
            <HomeIcon className="h-4 w-4" />
            <span>Title Screen / Load Save</span>
          </button>
        </div>
      </div>
    </div>
  );
}

interface VictoryModalProps {
  hud: HudSnapshot;
  onContinue: () => void;
  onNewGame: () => void;
  onReturnToTitle: () => void;
}

export function VictoryModal({
  hud,
  onContinue,
  onNewGame,
  onReturnToTitle,
}: VictoryModalProps) {
  const activeLoco = LOCOMOTIVES[hud.locomotiveId];
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#09120E]/85 p-4 backdrop-blur-xs">
      <div className="w-full max-w-lg rounded-lg border border-[#6BE694]/45 bg-[#151D19] p-8 text-[#F2EDE4] shadow-2xl">
        <div className="text-sm font-semibold text-[#6BE694]">
          HopeTown Cured · 30,000 m Northern Ocean Line Complete
        </div>
        <h2 className="mt-1 font-display text-5xl font-bold text-[#F6F2EA]">
          Victory — Cure Delivered
        </h2>
        <p className="mt-2.5 text-sm leading-relaxed text-[#C4D3C8]">
          Your {activeLoco.name} bridged 30,000 meters of open ocean from
          Pinecrest to Horizon Bio-Sanctuary, built the return loop back to the
          mainland, and delivered the Zombie Virus Cure to HopeTown Sanctuary.
        </p>

        <dl className="mt-6 grid grid-cols-2 gap-4 border-y border-[#F2EDE4]/12 py-5 sm:grid-cols-3">
          <div>
            <dt className="text-xs text-[#9AB0A2]">Final Score</dt>
            <dd className="mt-0.5 font-mono text-2xl font-bold text-[#F5BE49] tabular-nums">
              {hud.score.toLocaleString()}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[#9AB0A2]">Best Score</dt>
            <dd className="mt-0.5 font-mono text-2xl font-bold text-[#F2EDE4] tabular-nums">
              {hud.highScore.toLocaleString()}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[#9AB0A2]">Days Survived</dt>
            <dd className="mt-0.5 font-mono text-2xl font-bold text-[#6BE694] tabular-nums">
              Day {hud.day}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[#9AB0A2]">Zombies Eliminated</dt>
            <dd className="mt-0.5 font-mono text-lg font-semibold text-[#E5DFD5] tabular-nums">
              {hud.kills.toLocaleString()}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[#9AB0A2]">Ocean Track</dt>
            <dd className="mt-0.5 font-mono text-lg font-semibold text-[#8CE6FF] tabular-nums">
              30,000 m + Loop
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[#9AB0A2]">Deliveries</dt>
            <dd className="mt-0.5 font-mono text-lg font-semibold text-[#E5DFD5] tabular-nums">
              {hud.deliveriesCompleted.toLocaleString()}
            </dd>
          </div>
        </dl>

        <div className="mt-6 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <button
            type="button"
            onClick={onContinue}
            className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-[#3FC479] px-6 py-3.5 text-base font-semibold text-[#0E1913] transition-colors hover:bg-[#52D98D] whitespace-nowrap cursor-pointer"
          >
            <PlayIcon className="h-4 w-4" />
            <span>Continue</span>
          </button>
          <button
            type="button"
            onClick={onNewGame}
            className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-[#E89020] px-6 py-3.5 text-base font-semibold text-[#161412] transition-colors hover:bg-[#F3A033] whitespace-nowrap cursor-pointer"
          >
            <RotateCcwIcon className="h-4 w-4" />
            <span>New Game</span>
          </button>
        </div>

        <button
          type="button"
          onClick={onReturnToTitle}
          className="mt-2.5 inline-flex w-full items-center justify-center gap-2 rounded-md border border-[#F2EDE4]/14 bg-[#1D2621] px-5 py-2.5 text-xs font-medium text-[#D6E2D9] transition-colors hover:border-[#6BE694]/50 whitespace-nowrap cursor-pointer"
        >
          <HomeIcon className="h-3.5 w-3.5" />
          <span>Title Screen / Load Save</span>
        </button>
      </div>
    </div>
  );
}

