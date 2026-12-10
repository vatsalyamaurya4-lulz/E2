import {
  CheckIcon,
  CompassIcon,
  FileTextIcon,
  FlameIcon,
  HeartIcon,
  LampIcon,
  LockIcon,
  MapIcon,
  MoonIcon,
  PauseIcon,
  ShieldIcon,
  SunIcon,
  TrainIcon,
  TruckIcon,
  UserIcon,
  VolumeOffIcon,
  VolumeOnIcon,
  WrenchIcon,
} from './Icons';
import {
  getMaxTrainUpgradeLevel,
  getTrainUpgradeCost,
  getWeaponUpgradeCost,
  LOCATIONS,
  LOCOMOTIVES,
  MAX_WEAPON_LEVEL,
  signedRingDeltaMeters,
  TRADING_TOWN_IDS,
  TRAIN_UPGRADE_ORDER,
  WEAPON_ORDER,
  WEAPONS,
} from '../game/catalog';
import {
  AXE_TIERS,
  PICKAXE_TIERS,
  RESOURCE_META,
  RESOURCE_ORDER,
} from '../game/crafting';
import type {
  ExploreToolMode,
  HudSnapshot,
  WeaponId,
} from '../game/types';

interface GameHudProps {
  hud: HudSnapshot;
  muted: boolean;
  onToggleMute: () => void;
  onToggleLights: () => void;
  onOpenWorkshop: () => void;
  onOpenFoundry: () => void;
  onOpenMap: () => void;
  onOpenNotes: () => void;
  onOpenInteract: () => void;
  onTogglePause: () => void;
  onSelectWeapon: (id: WeaponId) => void;
  onSelectToolMode: (mode: ExploreToolMode) => void;
  onTriggerSteam: () => void;
  onSkipCooldown: () => void;
  onExitExploration: () => void;
  onCloseDialogue: () => void;
  onTriggerDialogueAction: () => void;
  onLayOceanTrack: (count?: number) => void;
  onClaimOceanCure: () => void;
  onBuildReturnLoop: (count?: number) => void;
  onReturnToPinecrest: () => void;
}

function formatCooldown(seconds: number): string {
  const clamped = Math.max(0, Math.ceil(seconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function GameHud({
  hud,
  muted,
  onToggleMute,
  onToggleLights,
  onOpenWorkshop,
  onOpenFoundry,
  onOpenMap,
  onOpenNotes,
  onOpenInteract,
  onTogglePause,
  onSelectWeapon,
  onSelectToolMode,
  onTriggerSteam,
  onSkipCooldown,
  onExitExploration,
  onCloseDialogue,
  onTriggerDialogueAction,
  onLayOceanTrack,
  onClaimOceanCure,
  onBuildReturnLoop,
  onReturnToPinecrest,
}: GameHudProps) {
  const paperCount = hud.collectedPaperTowns.length;
  const paperTotal = TRADING_TOWN_IDS.length;
  const isNightPhase = hud.dayPhase === 'NIGHT' || hud.dayPhase === 'DUSK';
  const timeColorClass =
    hud.dayPhase === 'NIGHT'
      ? 'text-[#9AC6FF]'
      : hud.dayPhase === 'DUSK'
        ? 'text-[#C5AEF7]'
        : hud.dayPhase === 'GOLDEN'
          ? 'text-[#FFA64D]'
          : hud.dayPhase === 'DAWN'
            ? 'text-[#F7B98A]'
            : 'text-[#F5D67B]';

  // =========================================================================
  // TOWN EXPLORATION HUD
  // =========================================================================
  if (hud.playMode === 'TOWN_EXPLORE') {
    const townId = hud.exploreLocationId;
    const townDef = townId ? LOCATIONS[townId] : null;
    const hasTownPaper = townId ? hud.collectedPaperTowns.includes(townId) : false;

    return (
      <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-4 md:p-5">
        {/* TOP BAR */}
        <div className="flex flex-col gap-3">
          <div className="flex items-start justify-between gap-4">
            {/* Top-Left: Town Name + Torn Paper Status + Coins */}
            <div className="pointer-events-auto flex flex-col gap-2 rounded-md border border-[#F2EDE4]/14 bg-[#181615]/90 px-4 py-3 backdrop-blur-sm min-w-[260px]">
              <div className="flex items-center justify-between gap-3">
                <span className="font-display text-xl font-bold text-[#F6F2EA]">
                  {hud.exploreLocationName || 'Town Square'}
                </span>
                <span className="font-mono text-xs font-bold text-[#F5BE49] tabular-nums">
                  {hud.coins.toLocaleString()} Coins
                </span>
              </div>
              <div className="flex items-center justify-between gap-3 border-t border-[#F2EDE4]/10 pt-2 text-xs">
                <span className="text-[#AFA598]">Town Paper Piece</span>
                <span
                  className={`font-semibold ${
                    hasTownPaper ? 'text-[#6BE694]' : 'text-[#F5BE49]'
                  }`}
                >
                  {hasTownPaper
                    ? `Found ("${townDef?.paperFragment ?? ''}")`
                    : 'Hidden in Town'}
                </span>
              </div>
            </div>

            {/* Top-Center: Walk / Interact Guide + Live Time of Day */}
            <div className="pointer-events-auto flex flex-col items-center gap-2">
              <div className="flex flex-wrap items-center justify-center gap-3 rounded-md border border-[#6BE694]/35 bg-[#181615]/90 px-4 py-2 text-xs text-[#E5DFD5] backdrop-blur-sm">
                <span className="font-semibold text-[#6BE694]">
                  Town Exploration
                </span>
                <span aria-hidden="true" className="text-[#6E675E]">
                  ·
                </span>
                <span className={`inline-flex items-center gap-1 font-mono font-semibold tabular-nums ${timeColorClass}`}>
                  {isNightPhase ? (
                    <MoonIcon className="h-3.5 w-3.5" />
                  ) : (
                    <SunIcon className="h-3.5 w-3.5" />
                  )}
                  <span>
                    {hud.clockText} {hud.timeOfDayLabel}
                  </span>
                </span>
                <span aria-hidden="true" className="text-[#6E675E]">
                  ·
                </span>
                <span>WASD Walk · E Talk / Pick Up</span>
              </div>

              {hud.explorePrompt && !hud.activeDialogue && (
                <div className="rounded-md border border-[#F5BE49]/50 bg-[#1B1813]/92 px-4 py-1.5 text-xs font-semibold text-[#F6E4B8] backdrop-blur-sm">
                  {hud.explorePrompt}
                </div>
              )}
            </div>

            {/* Top-Right: Lantern, Notes, Return to Train, Mute, Pause */}
            <div className="pointer-events-auto flex items-center gap-2">
              <button
                type="button"
                onClick={onToggleLights}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  hud.trainLightsOn
                    ? 'border border-[#F5BE49]/60 bg-[#2C2416]/94 text-[#FFE08A]'
                    : 'border border-[#F2EDE4]/15 bg-[#181615]/88 text-[#CFC6B8] hover:border-[#E89020]/50'
                }`}
                title="Toggle Railway Lantern (L)"
              >
                <LampIcon className="h-4 w-4" />
                <span>{hud.trainLightsOn ? 'Lantern On' : 'Lantern Off'}</span>
              </button>

              <button
                type="button"
                onClick={onOpenNotes}
                className={`inline-flex items-center gap-2 rounded-md px-3.5 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  hud.paperComplete
                    ? 'bg-[#6BE694] text-[#101C14] hover:bg-[#82F0A6]'
                    : 'border border-[#F5BE49]/40 bg-[#1F1C16]/92 text-[#F5BE49] hover:border-[#F5BE49]'
                }`}
              >
                <FileTextIcon className="h-4 w-4" />
                <span>
                  Notes ({paperCount}/{paperTotal})
                </span>
              </button>

              <button
                type="button"
                onClick={onExitExploration}
                className="inline-flex items-center gap-2 rounded-md bg-[#E89020] px-4 py-2.5 text-sm font-semibold text-[#161412] transition-colors hover:bg-[#F3A033] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <TrainIcon className="h-4 w-4" />
                <span>Return to Train</span>
              </button>

              <button
                type="button"
                onClick={onToggleMute}
                className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-[#F2EDE4]/15 bg-[#181615]/88 text-[#E5DFD5] transition-colors hover:border-[#E89020]/50 cursor-pointer"
                aria-label={muted ? 'Unmute sound' : 'Mute sound'}
              >
                {muted ? (
                  <VolumeOffIcon className="h-4 w-4" />
                ) : (
                  <VolumeOnIcon className="h-4 w-4" />
                )}
              </button>

              <button
                type="button"
                onClick={onTogglePause}
                className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-[#F2EDE4]/15 bg-[#181615]/88 text-[#E5DFD5] transition-colors hover:border-[#E89020]/50 cursor-pointer"
                aria-label="Pause game"
              >
                <PauseIcon className="h-4 w-4" />
              </button>
            </div>
          </div>

          {hud.bannerMessage && (
            <div className="mx-auto rounded-md border border-[#F5BE49]/45 bg-[#181615]/94 px-5 py-2 text-center text-sm font-semibold text-[#F6E4C4] backdrop-blur-sm">
              {hud.bannerMessage}
            </div>
          )}
        </div>

        {/* BOTTOM BAR: Active NPC Dialogue Box or Compact Controls */}
        <div className="flex flex-col items-center">
          {hud.activeDialogue ? (
            <div className="pointer-events-auto w-full max-w-2xl rounded-lg border border-[#F5BE49]/45 bg-[#191715]/96 p-5 text-[#F2EDE4] shadow-2xl backdrop-blur-md">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <UserIcon className="h-4 w-4 text-[#F5BE49]" />
                  <span className="font-display text-xl font-bold text-[#F6F2EA]">
                    {hud.activeDialogue.npcName}
                  </span>
                  <span className="text-xs text-[#AFA598]">
                    · {hud.activeDialogue.npcRole}
                  </span>
                </div>
                <span className="font-mono text-xs text-[#8E867B]">
                  Press E or Esc to close
                </span>
              </div>

              <p className="mt-2.5 text-sm leading-relaxed text-[#E5DFD5]">
                &ldquo;{hud.activeDialogue.text}&rdquo;
              </p>

              <div className="mt-4 flex flex-wrap items-center justify-end gap-2.5">
                {hud.activeDialogue.actionKind &&
                  hud.activeDialogue.actionKind !== 'none' &&
                  hud.activeDialogue.actionLabel && (
                    <button
                      type="button"
                      onClick={onTriggerDialogueAction}
                      className="inline-flex items-center gap-2 rounded-md bg-[#6BE694] px-4 py-2 text-xs font-bold text-[#101C14] transition-colors hover:bg-[#82F0A6] whitespace-nowrap cursor-pointer"
                    >
                      <CheckIcon className="h-3.5 w-3.5" />
                      <span>{hud.activeDialogue.actionLabel}</span>
                    </button>
                  )}
                <button
                  type="button"
                  onClick={onCloseDialogue}
                  className="rounded-md border border-[#F2EDE4]/18 bg-[#252220] px-4 py-2 text-xs font-semibold text-[#E5DFD5] transition-colors hover:border-[#E89020]/50 whitespace-nowrap cursor-pointer"
                >
                  Continue Walking
                </button>
              </div>
            </div>
          ) : (
            <div className="rounded-md border border-[#F2EDE4]/10 bg-[#181615]/82 px-4 py-2 text-xs text-[#CFC6B8] backdrop-blur-sm">
              Walk south to the Station Gate or click Return to Train to board
              your locomotive · Press N for Notes
            </div>
          )}
        </div>
      </div>
    );
  }

  // =========================================================================
  // WAREHOUSE RAID EXPLORATION HUD (Walk & Fight with Invincible Krag Bot)
  // =========================================================================
  if (hud.playMode === 'RAID_EXPLORE') {
    const pHpRatio =
      hud.playerMaxHp > 0
        ? Math.max(0, Math.min(1, hud.playerHp / hud.playerMaxHp))
        : 0;
    const pHpColor =
      pHpRatio > 0.55
        ? 'bg-[#3C9A6E]'
        : pHpRatio > 0.28
          ? 'bg-[#E89020]'
          : 'bg-[#DC3B3B]';
    const raidPct =
      hud.raidTargetKills > 0
        ? Math.min(100, (hud.raidKills / hud.raidTargetKills) * 100)
        : 0;

    return (
      <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-4 md:p-5">
        {/* TOP BAR */}
        <div className="flex flex-col gap-3">
          <div className="flex items-start justify-between gap-4">
            {/* Top-Left: Player Personal HP + Invincible Krag Status */}
            <div className="pointer-events-auto flex flex-col gap-2 rounded-md border border-[#F2EDE4]/14 bg-[#181615]/92 px-4 py-3 backdrop-blur-sm min-w-[266px]">
              <div className="flex items-center justify-between gap-4 text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#F2EDE4]">
                  <HeartIcon className="h-3.5 w-3.5 text-[#F06868]" />
                  <span>Your Health</span>
                </span>
                <span className="font-mono font-bold text-[#F2EDE4] tabular-nums">
                  {hud.playerHp} / {hud.playerMaxHp}
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-sm bg-[#2B2825]">
                <div
                  className={`h-full transition-all duration-150 ${pHpColor}`}
                  style={{ width: `${pHpRatio * 100}%` }}
                />
              </div>
              <div className="flex items-center justify-between gap-3 border-t border-[#F2EDE4]/10 pt-2 text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#F5BE49]">
                  <ShieldIcon className="h-3.5 w-3.5" />
                  <span>Krag: Invincible Ally</span>
                </span>
                <span className="font-mono text-[#CFC6B8] tabular-nums">
                  {hud.coins.toLocaleString()} Coins
                </span>
              </div>
            </div>

            {/* Top-Center: Raid Target Progress (Kill 30 Zombies) */}
            <div className="pointer-events-auto flex flex-col items-center gap-2">
              <div className="w-84 rounded-md border border-[#E89020]/45 bg-[#181615]/92 px-4 py-2.5 backdrop-blur-sm">
                <div className="flex items-center justify-between gap-3 text-xs">
                  <span className="font-display text-base font-bold text-[#F6F2EA]">
                    {hud.exploreLocationName || 'Warehouse Raid'}
                  </span>
                  <span className={`inline-flex items-center gap-1 font-mono text-[11px] font-semibold tabular-nums ${timeColorClass}`}>
                    {isNightPhase ? (
                      <MoonIcon className="h-3 w-3" />
                    ) : (
                      <SunIcon className="h-3 w-3" />
                    )}
                    <span>{hud.clockText}</span>
                  </span>
                  <span className="font-mono text-sm font-bold text-[#F5BE49] tabular-nums">
                    {hud.raidKills} / {hud.raidTargetKills}
                  </span>
                </div>
                <div className="mt-1.5 h-2 w-full overflow-hidden rounded-sm bg-[#2B2825]">
                  <div
                    className="h-full bg-[#E89020] transition-all duration-150"
                    style={{ width: `${raidPct}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Top-Right: Flashlight, Retreat to Train, Mute, Pause */}
            <div className="pointer-events-auto flex items-center gap-2">
              <button
                type="button"
                onClick={onToggleLights}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  hud.trainLightsOn
                    ? 'border border-[#F5BE49]/60 bg-[#2C2416]/94 text-[#FFE08A]'
                    : 'border border-[#F2EDE4]/15 bg-[#181615]/88 text-[#CFC6B8] hover:border-[#E89020]/50'
                }`}
                title="Toggle Tactical Flashlight (L)"
              >
                <LampIcon className="h-4 w-4" />
                <span>{hud.trainLightsOn ? 'Light On' : 'Light Off'}</span>
              </button>

              <button
                type="button"
                onClick={onExitExploration}
                className="inline-flex items-center gap-2 rounded-md border border-[#F2EDE4]/18 bg-[#1B1918]/92 px-4 py-2.5 text-sm font-semibold text-[#F2EDE4] transition-colors hover:border-[#E89020]/60 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <TrainIcon className="h-4 w-4 text-[#E89020]" />
                <span>
                  {hud.raidOutcome === 'VICTORY'
                    ? 'Return to Train'
                    : 'Retreat to Train'}
                </span>
              </button>

              <button
                type="button"
                onClick={onToggleMute}
                className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-[#F2EDE4]/15 bg-[#181615]/88 text-[#E5DFD5] transition-colors hover:border-[#E89020]/50 cursor-pointer"
                aria-label={muted ? 'Unmute sound' : 'Mute sound'}
              >
                {muted ? (
                  <VolumeOffIcon className="h-4 w-4" />
                ) : (
                  <VolumeOnIcon className="h-4 w-4" />
                )}
              </button>

              <button
                type="button"
                onClick={onTogglePause}
                className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-[#F2EDE4]/15 bg-[#181615]/88 text-[#E5DFD5] transition-colors hover:border-[#E89020]/50 cursor-pointer"
                aria-label="Pause game"
              >
                <PauseIcon className="h-4 w-4" />
              </button>
            </div>
          </div>

          {hud.bannerMessage && (
            <div className="mx-auto rounded-md border border-[#E89020]/45 bg-[#181615]/92 px-5 py-2 text-center text-sm font-semibold text-[#F6E4C4] backdrop-blur-sm">
              {hud.bannerMessage}
            </div>
          )}
        </div>

        {/* CENTER RESULT MODAL FOR RAID VICTORY OR DEFEAT */}
        {(hud.raidOutcome === 'VICTORY' || hud.raidOutcome === 'DEFEAT') && (
          <div className="pointer-events-auto mx-auto w-full max-w-md rounded-lg border border-[#F2EDE4]/18 bg-[#1A1816]/96 p-7 text-center text-[#F2EDE4] shadow-2xl backdrop-blur-md">
            <div
              className={`text-xs font-semibold uppercase tracking-wider ${
                hud.raidOutcome === 'VICTORY'
                  ? 'text-[#6BE694]'
                  : 'text-[#F28B82]'
              }`}
            >
              {hud.raidOutcome === 'VICTORY'
                ? 'Warehouse Cleared'
                : 'Emergency Extraction'}
            </div>
            <h2 className="mt-1 font-display text-4xl font-bold text-[#F6F2EA]">
              {hud.raidOutcome === 'VICTORY' ? 'Raid Victory!' : 'Wounded — Retreated'}
            </h2>

            {hud.raidOutcome === 'VICTORY' ? (
              <>
                <div className="mt-3 font-mono text-3xl font-bold text-[#F5BE49] tabular-nums">
                  +{hud.raidCoinsReward.toLocaleString()} Coins
                </div>
                <p className="mt-2 text-sm leading-relaxed text-[#CFC6B8]">
                  You and Krag eliminated all {hud.raidTargetKills} zombies inside{' '}
                  {hud.exploreLocationName} and hauled the bullion crates straight
                  back to your locomotive.
                </p>
              </>
            ) : (
              <p className="mt-3 text-sm leading-relaxed text-[#CFC6B8]">
                Your health dropped to zero, so Krag held off the horde and
                pulled you safely back to the locomotive. Your train and coins
                are intact—regroup and try the raid again!
              </p>
            )}

            <button
              type="button"
              onClick={onExitExploration}
              className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-md bg-[#E89020] px-5 py-3 text-sm font-bold text-[#161412] transition-colors hover:bg-[#F3A033] whitespace-nowrap cursor-pointer"
            >
              <TrainIcon className="h-4 w-4" />
              <span>Return to Locomotive</span>
            </button>
          </div>
        )}

        {/* BOTTOM BAR: Weapon Hotbar + Ammo + On-Foot Controls */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="hidden lg:block rounded-md border border-[#F2EDE4]/10 bg-[#181615]/84 px-3.5 py-2 text-xs text-[#CFC6B8]">
            WASD Move · Mouse Aim &amp; Shoot · R Reload · Stay near Krag for cover
          </div>

          <div className="pointer-events-auto mx-auto flex items-center gap-2 rounded-md border border-[#F2EDE4]/10 bg-[#181615]/90 px-3 py-2 backdrop-blur-sm">
            <div className="flex items-center gap-1">
              {WEAPON_ORDER.map((id) => {
                const def = WEAPONS[id];
                const state = hud.weapons[id];
                const isActive = hud.activeWeapon === id;
                return (
                  <button
                    key={id}
                    type="button"
                    disabled={!state.unlocked}
                    onClick={() => onSelectWeapon(id)}
                    className={`flex items-center gap-1.5 rounded px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      isActive
                        ? 'bg-[#E89020] text-[#161412] font-semibold'
                        : state.unlocked
                          ? 'bg-[#262422] text-[#E5DFD5] hover:bg-[#33302D] cursor-pointer'
                          : 'bg-[#1D1B1A] text-[#666057] cursor-not-allowed'
                    }`}
                  >
                    <span className="font-mono opacity-75">{def.hotkey}</span>
                    <span>{def.shortName}</span>
                    {state.unlocked && (
                      <span className="font-mono text-[11px] opacity-75">
                        L{state.level}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="mx-1 h-7 w-px bg-[#F2EDE4]/10" />

            <div className="min-w-[88px] px-1 text-right">
              <div className="text-xs text-[#AFA598]">
                {hud.reloading
                  ? 'Reloading'
                  : WEAPONS[hud.activeWeapon].shortName}
              </div>
              <div className="font-mono text-base font-bold text-[#F2EDE4] tabular-nums">
                {hud.reloading ? (
                  <span className="text-[#E89020]">
                    {Math.round(hud.reloadProgress * 100)}%
                  </span>
                ) : (
                  <>
                    {hud.ammo}
                    <span className="text-xs font-normal text-[#8E867B]">
                      /{hud.maxAmmo}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="hidden xl:block rounded-md border border-[#F2EDE4]/10 bg-[#181615]/84 px-3.5 py-2 text-xs text-[#6BE694]">
            Walk over green Medkits for +35 HP
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // MILLBROOK FOREST EXPEDITION HUD (Chop, Mine & Fight with Invincible Crew)
  // =========================================================================
  if (hud.playMode === 'FOREST_EXPLORE') {
    const pHpRatio =
      hud.playerMaxHp > 0
        ? Math.max(0, Math.min(1, hud.playerHp / hud.playerMaxHp))
        : 0;
    const pHpColor =
      pHpRatio > 0.55
        ? 'bg-[#3C9A6E]'
        : pHpRatio > 0.28
          ? 'bg-[#E89020]'
          : 'bg-[#DC3B3B]';
    const axeDef =
      hud.tools.axeLevel > 0 ? AXE_TIERS[hud.tools.axeLevel - 1] : null;
    const pickDef =
      hud.tools.pickaxeLevel > 0
        ? PICKAXE_TIERS[hud.tools.pickaxeLevel - 1]
        : null;

    return (
      <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-4 md:p-5">
        {/* TOP BAR */}
        <div className="flex flex-col gap-3">
          <div className="flex items-start justify-between gap-4">
            {/* Top-Left: Player HP + Invincible Crew Squad */}
            <div className="pointer-events-auto flex flex-col gap-2 rounded-md border border-[#F2EDE4]/14 bg-[#181615]/92 px-4 py-3 backdrop-blur-sm min-w-[274px]">
              <div className="flex items-center justify-between gap-4 text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#F2EDE4]">
                  <HeartIcon className="h-3.5 w-3.5 text-[#F06868]" />
                  <span>Your Health</span>
                </span>
                <span className="font-mono font-bold text-[#F2EDE4] tabular-nums">
                  {hud.playerHp} / {hud.playerMaxHp}
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-sm bg-[#2B2825]">
                <div
                  className={`h-full transition-all duration-150 ${pHpColor}`}
                  style={{ width: `${pHpRatio * 100}%` }}
                />
              </div>
              <div className="flex items-center justify-between gap-3 border-t border-[#F2EDE4]/10 pt-2 text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#6BE694]">
                  <ShieldIcon className="h-3.5 w-3.5" />
                  <span>
                    {hud.forestAlliesNames.length > 0
                      ? `Crew (${hud.forestAlliesNames.length}): ${hud.forestAlliesNames.join(', ')}`
                      : 'Solo (Recruit Train NPCs!)'}
                  </span>
                </span>
              </div>
            </div>

            {/* Top-Center: Forest Status + Live Raw Resources Strip */}
            <div className="pointer-events-auto flex flex-col items-center gap-2">
              <div className="flex flex-wrap items-center justify-center gap-3 rounded-md border border-[#6BE694]/40 bg-[#181615]/92 px-4 py-2 text-xs text-[#E5DFD5] backdrop-blur-sm">
                <span className="font-display text-base font-bold text-[#F6F2EA]">
                  Millbrook Forest
                </span>
                <span aria-hidden="true" className="text-[#6E675E]">
                  ·
                </span>
                <span className={`inline-flex items-center gap-1 font-mono font-semibold tabular-nums ${timeColorClass}`}>
                  {isNightPhase ? (
                    <MoonIcon className="h-3.5 w-3.5" />
                  ) : (
                    <SunIcon className="h-3.5 w-3.5" />
                  )}
                  <span>{hud.clockText}</span>
                </span>
                <span aria-hidden="true" className="text-[#6E675E]">
                  ·
                </span>
                <span className="font-mono font-semibold text-[#D49B57] tabular-nums">
                  Wood {hud.resources.wood}
                </span>
                <span aria-hidden="true" className="text-[#6E675E]">
                  ·
                </span>
                <span className="font-mono font-semibold text-[#B8C0C6] tabular-nums">
                  Stone {hud.resources.stone}
                </span>
                <span aria-hidden="true" className="text-[#6E675E]">
                  ·
                </span>
                <span className="font-mono font-semibold text-[#D68964] tabular-nums">
                  Iron {hud.resources.ironOre}
                </span>
                <span aria-hidden="true" className="text-[#6E675E]">
                  ·
                </span>
                <span className="font-mono font-semibold text-[#F5CA54] tabular-nums">
                  Gold {hud.resources.goldOre}
                </span>
                <span aria-hidden="true" className="text-[#6E675E]">
                  ·
                </span>
                <span className="font-mono text-[#CFC6B8] tabular-nums">
                  {hud.forestKills} Kills
                </span>
              </div>

              {hud.explorePrompt ? (
                <div className="rounded-md border border-[#F5BE49]/55 bg-[#1B1813]/94 px-4 py-1.5 text-xs font-semibold text-[#F6E4B8] backdrop-blur-sm">
                  {hud.explorePrompt}
                </div>
              ) : (
                <div className="rounded bg-[#181615]/84 px-3.5 py-1 text-xs text-[#D6CEC2] backdrop-blur-sm">
                  <span className="font-semibold text-[#6BE694]">
                    {hud.activeObjective.title}
                  </span>
                  <span aria-hidden="true" className="mx-2 text-[#6E675E]">
                    ·
                  </span>
                  <span className="font-mono text-[#F5BE49] tabular-nums">
                    {hud.activeObjective.progressText}
                  </span>
                </div>
              )}
            </div>

            {/* Top-Right: Light, Workshop (craft Pickaxe!), Return to Train, Mute, Pause */}
            <div className="pointer-events-auto flex items-center gap-2">
              <button
                type="button"
                onClick={onToggleLights}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  hud.trainLightsOn
                    ? 'border border-[#F5BE49]/60 bg-[#2C2416]/94 text-[#FFE08A]'
                    : 'border border-[#F2EDE4]/15 bg-[#181615]/88 text-[#CFC6B8] hover:border-[#E89020]/50'
                }`}
                title="Toggle Flashlight (L)"
              >
                <LampIcon className="h-4 w-4" />
                <span>{hud.trainLightsOn ? 'Light On' : 'Light Off'}</span>
              </button>

              <button
                type="button"
                onClick={onOpenWorkshop}
                className="inline-flex items-center gap-2 rounded-md border border-[#F5BE49]/45 bg-[#201C16]/92 px-3.5 py-2.5 text-sm font-semibold text-[#F5BE49] transition-colors hover:border-[#F5BE49] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <WrenchIcon className="h-4 w-4" />
                <span>Craft / Workshop (B)</span>
              </button>

              <button
                type="button"
                onClick={onExitExploration}
                className="inline-flex items-center gap-2 rounded-md bg-[#E89020] px-4 py-2.5 text-sm font-semibold text-[#161412] transition-colors hover:bg-[#F3A033] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <TrainIcon className="h-4 w-4" />
                <span>Board Train</span>
              </button>

              <button
                type="button"
                onClick={onToggleMute}
                className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-[#F2EDE4]/15 bg-[#181615]/88 text-[#E5DFD5] transition-colors hover:border-[#E89020]/50 cursor-pointer"
                aria-label={muted ? 'Unmute sound' : 'Mute sound'}
              >
                {muted ? (
                  <VolumeOffIcon className="h-4 w-4" />
                ) : (
                  <VolumeOnIcon className="h-4 w-4" />
                )}
              </button>

              <button
                type="button"
                onClick={onTogglePause}
                className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-[#F2EDE4]/15 bg-[#181615]/88 text-[#E5DFD5] transition-colors hover:border-[#E89020]/50 cursor-pointer"
                aria-label="Pause game"
              >
                <PauseIcon className="h-4 w-4" />
              </button>
            </div>
          </div>

          {hud.bannerMessage && (
            <div className="mx-auto rounded-md border border-[#E89020]/45 bg-[#181615]/92 px-5 py-2 text-center text-sm font-semibold text-[#F6E4C4] backdrop-blur-sm">
              {hud.bannerMessage}
            </div>
          )}
        </div>

        {/* BOTTOM BAR: Weapons 1-5 + Axe (6) + Pickaxe (7) */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="hidden lg:block rounded-md border border-[#F2EDE4]/10 bg-[#181615]/84 px-3.5 py-2 text-xs text-[#CFC6B8]">
            WASD Move · Click Shoot/Swing · E Claim Axe / Auto-Harvest · 6 Axe · 7 Pickaxe
          </div>

          <div className="pointer-events-auto mx-auto flex flex-wrap items-center gap-2 rounded-md border border-[#F2EDE4]/10 bg-[#181615]/92 px-3 py-2 backdrop-blur-sm">
            <div className="flex items-center gap-1">
              {WEAPON_ORDER.map((id) => {
                const def = WEAPONS[id];
                const state = hud.weapons[id];
                const isActive =
                  hud.exploreToolMode === 'weapon' && hud.activeWeapon === id;
                return (
                  <button
                    key={id}
                    type="button"
                    disabled={!state.unlocked}
                    onClick={() => {
                      onSelectToolMode('weapon');
                      onSelectWeapon(id);
                    }}
                    className={`flex items-center gap-1.5 rounded px-2.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      isActive
                        ? 'bg-[#E89020] text-[#161412] font-semibold'
                        : state.unlocked
                          ? 'bg-[#262422] text-[#E5DFD5] hover:bg-[#33302D] cursor-pointer'
                          : 'bg-[#1D1B1A] text-[#666057] cursor-not-allowed'
                    }`}
                  >
                    <span className="font-mono opacity-75">{def.hotkey}</span>
                    <span>{def.shortName}</span>
                    {state.unlocked && (
                      <span className="font-mono text-[11px] opacity-75">
                        L{state.level}
                      </span>
                    )}
                  </button>
                );
              })}

              <div className="mx-1 h-7 w-px bg-[#F2EDE4]/12" />

              {/* Key 6: Axe */}
              <button
                type="button"
                disabled={hud.tools.axeLevel === 0}
                onClick={() => onSelectToolMode('axe')}
                className={`flex items-center gap-1.5 rounded px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  hud.exploreToolMode === 'axe'
                    ? 'bg-[#D49B57] text-[#1A130B]'
                    : hud.tools.axeLevel > 0
                      ? 'bg-[#2A241C] text-[#F0D4A8] hover:bg-[#382F24] cursor-pointer'
                      : 'bg-[#1D1B1A] text-[#666057] cursor-not-allowed'
                }`}
              >
                <span className="font-mono opacity-80">6</span>
                <span>{axeDef ? `Axe L${axeDef.level}` : 'No Axe'}</span>
              </button>

              {/* Key 7: Pickaxe */}
              <button
                type="button"
                disabled={hud.tools.pickaxeLevel === 0}
                onClick={() => onSelectToolMode('pickaxe')}
                className={`flex items-center gap-1.5 rounded px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  hud.exploreToolMode === 'pickaxe'
                    ? 'bg-[#8CE0FA] text-[#0E1A20]'
                    : hud.tools.pickaxeLevel > 0
                      ? 'bg-[#1D282E] text-[#BEEAF7] hover:bg-[#27363E] cursor-pointer'
                      : 'bg-[#1D1B1A] text-[#666057] cursor-not-allowed'
                }`}
              >
                <span className="font-mono opacity-80">7</span>
                <span>{pickDef ? `Pick L${pickDef.level}` : 'No Pick'}</span>
              </button>
            </div>

            <div className="mx-1 h-7 w-px bg-[#F2EDE4]/10" />

            <div className="min-w-[88px] px-1 text-right">
              <div className="text-xs text-[#AFA598]">
                {hud.exploreToolMode === 'axe'
                  ? 'Chopping'
                  : hud.exploreToolMode === 'pickaxe'
                    ? 'Mining'
                    : hud.reloading
                      ? 'Reloading'
                      : WEAPONS[hud.activeWeapon].shortName}
              </div>
              <div className="font-mono text-base font-bold text-[#F2EDE4] tabular-nums">
                {hud.exploreToolMode !== 'weapon' ? (
                  <span className="text-xs text-[#6BE694]">Swing / E</span>
                ) : hud.reloading ? (
                  <span className="text-[#E89020]">
                    {Math.round(hud.reloadProgress * 100)}%
                  </span>
                ) : (
                  <>
                    {hud.ammo}
                    <span className="text-xs font-normal text-[#8E867B]">
                      /{hud.maxAmmo}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // HOPETOWN BACK FOUNDRY YARD HUD
  // =========================================================================
  if (hud.playMode === 'HOPETOWN_FOUNDRY') {
    const builtCount = hud.foundries.filter((f) => f.built).length;
    const readyCount = hud.foundries.filter((f) => f.readyOutput !== null).length;

    return (
      <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-4 md:p-5">
        {/* TOP BAR */}
        <div className="flex flex-col gap-3">
          <div className="flex items-start justify-between gap-4">
            {/* Top-Left: Foundry Yard Summary + Coins */}
            <div className="pointer-events-auto flex flex-col gap-2 rounded-md border border-[#FF8A3D]/35 bg-[#1A1614]/92 px-4 py-3 backdrop-blur-sm min-w-[270px]">
              <div className="flex items-center justify-between gap-3">
                <span className="font-display text-xl font-bold text-[#F6F2EA]">
                  HopeTown Back Foundries
                </span>
                <span className="font-mono text-xs font-bold text-[#F5BE49] tabular-nums">
                  {hud.coins.toLocaleString()} Coins
                </span>
              </div>
              <div className="flex items-center justify-between gap-3 border-t border-[#F2EDE4]/10 pt-2 text-xs">
                <span className="text-[#AFA598]">Built Furnaces</span>
                <span className="font-mono font-semibold text-[#FFA45C] tabular-nums">
                  {builtCount} / 4
                  {readyCount > 0 ? ` · ${readyCount} Ready` : ''}
                </span>
              </div>
            </div>

            {/* Top-Center: Resource Bar & Prompt */}
            <div className="pointer-events-auto flex flex-col items-center gap-2">
              <div className="flex flex-wrap items-center justify-center gap-2.5 rounded-md border border-[#FF8A3D]/35 bg-[#181615]/92 px-4 py-2 text-xs text-[#E5DFD5] backdrop-blur-sm">
                {RESOURCE_ORDER.map((id, idx) => {
                  const meta = RESOURCE_META[id];
                  return (
                    <span key={id} className="inline-flex items-center gap-1.5">
                      {idx > 0 && (
                        <span aria-hidden="true" className="text-[#5C564E]">
                          ·
                        </span>
                      )}
                      <span
                        className="font-mono font-semibold tabular-nums"
                        style={{ color: meta.color }}
                      >
                        {meta.shortName} {hud.resources[id]}
                      </span>
                    </span>
                  );
                })}
              </div>

              {hud.explorePrompt && !hud.activeDialogue && (
                <div className="rounded-md border border-[#F5BE49]/55 bg-[#1B1813]/94 px-4 py-1.5 text-xs font-semibold text-[#F6E4B8] backdrop-blur-sm">
                  {hud.explorePrompt}
                </div>
              )}
            </div>

            {/* Top-Right: Open Foundry Console, Board Train, Mute, Pause */}
            <div className="pointer-events-auto flex items-center gap-2">
              <button
                type="button"
                onClick={onOpenFoundry}
                className="inline-flex items-center gap-2 rounded-md bg-[#D96B27] px-4 py-2.5 text-sm font-bold text-[#FFF8F2] transition-colors hover:bg-[#EA7B35] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <FlameIcon className="h-4 w-4" />
                <span>Foundry Console</span>
              </button>

              <button
                type="button"
                onClick={onExitExploration}
                className="inline-flex items-center gap-2 rounded-md bg-[#E89020] px-4 py-2.5 text-sm font-semibold text-[#161412] transition-colors hover:bg-[#F3A033] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <TrainIcon className="h-4 w-4" />
                <span>Board Train</span>
              </button>

              <button
                type="button"
                onClick={onToggleMute}
                className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-[#F2EDE4]/15 bg-[#181615]/88 text-[#E5DFD5] transition-colors hover:border-[#E89020]/50 cursor-pointer"
                aria-label={muted ? 'Unmute sound' : 'Mute sound'}
              >
                {muted ? (
                  <VolumeOffIcon className="h-4 w-4" />
                ) : (
                  <VolumeOnIcon className="h-4 w-4" />
                )}
              </button>

              <button
                type="button"
                onClick={onTogglePause}
                className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-[#F2EDE4]/15 bg-[#181615]/88 text-[#E5DFD5] transition-colors hover:border-[#E89020]/50 cursor-pointer"
                aria-label="Pause game"
              >
                <PauseIcon className="h-4 w-4" />
              </button>
            </div>
          </div>

          {hud.bannerMessage && (
            <div className="mx-auto rounded-md border border-[#FF8A3D]/45 bg-[#181615]/94 px-5 py-2 text-center text-sm font-semibold text-[#F6E4C4] backdrop-blur-sm">
              {hud.bannerMessage}
            </div>
          )}
        </div>

        {/* BOTTOM BAR: Dialogue or Controls */}
        <div className="flex flex-col items-center">
          {hud.activeDialogue ? (
            <div className="pointer-events-auto w-full max-w-2xl rounded-lg border border-[#F5BE49]/45 bg-[#191715]/96 p-5 text-[#F2EDE4] shadow-2xl backdrop-blur-md">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <UserIcon className="h-4 w-4 text-[#F5BE49]" />
                  <span className="font-display text-xl font-bold text-[#F6F2EA]">
                    {hud.activeDialogue.npcName}
                  </span>
                  <span className="text-xs text-[#AFA598]">
                    · {hud.activeDialogue.npcRole}
                  </span>
                </div>
                <span className="font-mono text-xs text-[#8E867B]">
                  Press E or Esc to close
                </span>
              </div>

              <p className="mt-2.5 text-sm leading-relaxed text-[#E5DFD5]">
                &ldquo;{hud.activeDialogue.text}&rdquo;
              </p>

              <div className="mt-4 flex flex-wrap items-center justify-end gap-2.5">
                {hud.activeDialogue.actionKind &&
                  hud.activeDialogue.actionKind !== 'none' &&
                  hud.activeDialogue.actionLabel && (
                    <button
                      type="button"
                      onClick={onTriggerDialogueAction}
                      className="inline-flex items-center gap-2 rounded-md bg-[#E89020] px-4 py-2 text-xs font-bold text-[#161412] transition-colors hover:bg-[#F3A033] whitespace-nowrap cursor-pointer"
                    >
                      <CheckIcon className="h-3.5 w-3.5" />
                      <span>{hud.activeDialogue.actionLabel}</span>
                    </button>
                  )}
                <button
                  type="button"
                  onClick={onCloseDialogue}
                  className="rounded-md border border-[#F2EDE4]/18 bg-[#252220] px-4 py-2 text-xs font-semibold text-[#E5DFD5] transition-colors hover:border-[#E89020]/50 whitespace-nowrap cursor-pointer"
                >
                  Continue Walking
                </button>
              </div>
            </div>
          ) : (
            <div className="rounded-md border border-[#F2EDE4]/10 bg-[#181615]/84 px-4 py-2 text-xs text-[#CFC6B8] backdrop-blur-sm">
              WASD Walk · Press E at any Foundry Pad or Molding Anvil to build,
              melt ores &amp; cast dreadnought upgrades
            </div>
          )}
        </div>
      </div>
    );
  }

  // =========================================================================
  // 30,000m NORTHERN OCEAN RAILROAD HUD
  // =========================================================================
  if (hud.playMode === 'OCEAN_LINE') {
    const activeLoco = LOCOMOTIVES[hud.locomotiveId];
    const hpRatio =
      hud.maxHp > 0 ? Math.max(0, Math.min(1, hud.hp / hud.maxHp)) : 0;
    const hpBarColor =
      hpRatio > 0.6
        ? 'bg-[#3C9A6E]'
        : hpRatio > 0.3
          ? 'bg-[#E89020]'
          : 'bg-[#DC3B3B]';
    const builtPct = Math.min(
      100,
      (hud.oceanQuest.trackBuiltMeters / Math.max(1, hud.oceanTotalMeters)) * 100
    );
    const trainPct = Math.min(
      100,
      (hud.oceanTrainMeters / Math.max(1, hud.oceanTotalMeters)) * 100
    );
    const steamReady = hud.steamCharge >= 100;
    const trackComplete =
      hud.oceanQuest.trackBuiltMeters >= hud.oceanTotalMeters;
    const loopComplete =
      hud.oceanQuest.returnLoopBuilt >= hud.oceanReturnLoopTarget;
    const oceanZoneLabel =
      hud.oceanTrainMeters >= 29000
        ? 'Horizon Bio-Sanctuary Island'
        : hud.oceanTrainMeters >= 20000
          ? 'Abyssal Storm Crossing'
          : hud.oceanTrainMeters >= 10000
            ? 'Deep Ocean Strait'
            : 'Coastal Shallows';

    return (
      <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-4 md:p-5">
        {/* TOP BAR */}
        <div className="flex flex-col gap-2.5">
          <div className="flex items-start justify-between gap-4">
            {/* Top-Left: Locomotive Hull + Coins + Objective */}
            <div className="pointer-events-auto flex flex-col gap-2 rounded-md border border-[#5FA8B8]/30 bg-[#121C22]/92 px-4 py-3 backdrop-blur-sm min-w-[260px]">
              <div className="flex items-center justify-between gap-4 text-xs">
                <span className="font-medium text-[#D2E6F0]">
                  {activeLoco.shortName} Hull
                </span>
                <span className="font-mono font-bold text-[#F2EDE4] tabular-nums">
                  {hud.hp} / {hud.maxHp}
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-sm bg-[#1F2D35]">
                <div
                  className={`h-full transition-all duration-150 ${hpBarColor}`}
                  style={{ width: `${hpRatio * 100}%` }}
                />
              </div>
              <div className="flex items-center justify-between gap-3 border-t border-[#F2EDE4]/10 pt-2 text-xs">
                <span className="font-mono font-bold text-[#F5BE49] tabular-nums">
                  {hud.coins.toLocaleString()} Coins
                </span>
                <span className="font-mono text-[#8CE6FF] tabular-nums">
                  {hud.oceanQuest.cureClaimed
                    ? 'Cure Aboard'
                    : oceanZoneLabel}
                </span>
              </div>
              <div className="border-t border-[#F2EDE4]/10 pt-1.5 text-[11px] leading-snug">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-[#6BE694]">
                    {hud.activeObjective.title}
                  </span>
                  <span className="font-mono text-[#F5BE49] tabular-nums shrink-0">
                    {hud.activeObjective.progressText}
                  </span>
                </div>
              </div>
            </div>

            {/* Top-Center: 30,000m Ocean Track Meter + Materials + Build Controls */}
            <div className="pointer-events-auto flex flex-col items-center gap-2 max-w-2xl flex-1">
              <div className="w-full rounded-md border border-[#5FA8B8]/40 bg-[#121C22]/94 px-4 py-2.5 backdrop-blur-sm">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-display text-base font-bold text-[#F6F2EA]">
                    Northern Ocean Railroad
                  </span>
                  <span className={`inline-flex items-center gap-1 font-mono font-semibold tabular-nums ${timeColorClass}`}>
                    {isNightPhase ? (
                      <MoonIcon className="h-3.5 w-3.5" />
                    ) : (
                      <SunIcon className="h-3.5 w-3.5" />
                    )}
                    <span>
                      {hud.clockText} {hud.timeOfDayLabel}
                    </span>
                  </span>
                  <span className="font-mono font-bold text-[#8CE6FF] tabular-nums">
                    Train {hud.oceanTrainMeters.toLocaleString()} m · Built{' '}
                    {hud.oceanQuest.trackBuiltMeters.toLocaleString()} /{' '}
                    {hud.oceanTotalMeters.toLocaleString()} m
                  </span>
                </div>

                {/* Progress Bar: Built Viaduct + Live Train Marker */}
                <div className="relative mt-2 h-2.5 w-full overflow-hidden rounded-sm bg-[#1B2B36]">
                  <div
                    className="h-full bg-[#38A9CC] transition-all duration-200"
                    style={{ width: `${builtPct}%` }}
                  />
                  <div
                    className="absolute top-0 bottom-0 w-2 rounded-xs bg-[#F5BE49] shadow"
                    style={{ left: `calc(${trainPct}% - 4px)` }}
                  />
                </div>

                {/* Live Construction Materials Strip */}
                <div className="mt-2 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-[11px] font-mono tabular-nums">
                  {(['wood', 'stone', 'ironIngot', 'steelPlate', 'goldAlloy'] as const).map(
                    (id, idx) => (
                      <span key={id} className="inline-flex items-center gap-1.5">
                        {idx > 0 && (
                          <span aria-hidden="true" className="text-[#49616E]">
                            ·
                          </span>
                        )}
                        <span style={{ color: RESOURCE_META[id].color }}>
                          {RESOURCE_META[id].shortName} {hud.resources[id]}
                        </span>
                      </span>
                    )
                  )}
                </div>

                {/* Track Laying / Cure Claim / Return Loop Action Buttons */}
                <div className="mt-2.5 flex flex-wrap items-center justify-center gap-2 border-t border-[#F2EDE4]/10 pt-2">
                  {!trackComplete ? (
                    <>
                      <button
                        type="button"
                        onClick={() => onLayOceanTrack(1)}
                        className={`rounded px-3.5 py-1.5 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                          hud.canLayOceanTrack
                            ? 'bg-[#E89020] text-[#161412] hover:bg-[#F3A033]'
                            : 'border border-[#F2EDE4]/16 bg-[#1C2830] text-[#9CB3BF] hover:border-[#F5BE49]/45'
                        }`}
                      >
                        Lay Track +1,000 m ({hud.oceanNextSegmentCostText})
                      </button>
                      <button
                        type="button"
                        onClick={() => onLayOceanTrack(5)}
                        className={`rounded px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                          hud.canLayOceanTrack
                            ? 'bg-[#34A8C9] text-[#091820] hover:bg-[#49BCE0]'
                            : 'border border-[#F2EDE4]/14 bg-[#19242B] text-[#8DA3B0]'
                        }`}
                      >
                        +5 Tracks
                      </button>
                    </>
                  ) : !hud.oceanQuest.cureClaimed ? (
                    <button
                      type="button"
                      onClick={onClaimOceanCure}
                      className={`rounded px-4 py-1.5 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                        hud.canClaimOceanCure
                          ? 'bg-[#3FC479] text-[#0D1A12] hover:bg-[#52D98D]'
                          : 'border border-[#6BE694]/35 bg-[#172822] text-[#99D6B0]'
                      }`}
                    >
                      {hud.canClaimOceanCure
                        ? 'Claim Zombie Virus Cure (E)'
                        : 'Drive to Sanctuary Island (30,000 m) to Claim Cure'}
                    </button>
                  ) : !loopComplete ? (
                    <>
                      <button
                        type="button"
                        onClick={() => onBuildReturnLoop(1)}
                        className={`rounded px-3.5 py-1.5 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                          hud.canBuildReturnLoop
                            ? 'bg-[#3FC479] text-[#0D1A12] hover:bg-[#52D98D]'
                            : 'border border-[#6BE694]/35 bg-[#172822] text-[#99D6B0]'
                        }`}
                      >
                        Build Return Loop ({hud.oceanQuest.returnLoopBuilt}/
                        {hud.oceanReturnLoopTarget}) ·{' '}
                        {hud.oceanLoopSectionCostText}
                      </button>
                      <button
                        type="button"
                        onClick={() => onBuildReturnLoop(6)}
                        className="rounded border border-[#6BE694]/40 bg-[#182B24] px-3 py-1.5 text-xs font-semibold text-[#9BF5BC] transition-colors hover:bg-[#20382F] whitespace-nowrap cursor-pointer"
                      >
                        Build All
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={onReturnToPinecrest}
                      className="rounded bg-[#3FC479] px-4 py-1.5 text-xs font-bold text-[#0D1A12] transition-colors hover:bg-[#52D98D] whitespace-nowrap cursor-pointer"
                    >
                      Take Completed Return Loop to Pinecrest (E) → Deliver Cure to HopeTown
                    </button>
                  )}
                </div>
              </div>

              {hud.oceanPrompt && (
                <div className="rounded-md border border-[#F5BE49]/55 bg-[#181B18]/94 px-4 py-1.5 text-xs font-semibold text-[#F6E4B8] backdrop-blur-sm">
                  {hud.oceanPrompt}
                </div>
              )}
            </div>

            {/* Top-Right: Map, Workshop, Return to Pinecrest, Mute, Pause */}
            <div className="pointer-events-auto flex items-center gap-2">
              {hud.crew.survivorAboard && (
                <button
                  type="button"
                  onClick={onOpenMap}
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#5FA8B8]/45 bg-[#14232C]/92 px-3 py-2.5 text-sm font-semibold text-[#BBE6F5] transition-colors hover:border-[#8CE6FF] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <MapIcon className="h-4 w-4 text-[#8CE6FF]" />
                  <span>Map (M)</span>
                </button>
              )}

              <button
                type="button"
                onClick={onOpenWorkshop}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#F2EDE4]/16 bg-[#141E24]/92 px-3 py-2.5 text-sm font-semibold text-[#F2EDE4] transition-colors hover:border-[#E89020]/60 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <WrenchIcon className="h-4 w-4" />
                <span>Workshop</span>
              </button>

              <button
                type="button"
                onClick={onReturnToPinecrest}
                className="inline-flex items-center gap-2 rounded-md bg-[#E89020] px-3.5 py-2.5 text-sm font-semibold text-[#161412] transition-colors hover:bg-[#F3A033] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <TrainIcon className="h-4 w-4" />
                <span>Pinecrest</span>
              </button>

              <button
                type="button"
                onClick={onToggleMute}
                className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-[#F2EDE4]/15 bg-[#121C22]/90 text-[#E5DFD5] transition-colors hover:border-[#E89020]/50 cursor-pointer"
                aria-label={muted ? 'Unmute sound' : 'Mute sound'}
              >
                {muted ? (
                  <VolumeOffIcon className="h-4 w-4" />
                ) : (
                  <VolumeOnIcon className="h-4 w-4" />
                )}
              </button>

              <button
                type="button"
                onClick={onTogglePause}
                className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-[#F2EDE4]/15 bg-[#121C22]/90 text-[#E5DFD5] transition-colors hover:border-[#E89020]/50 cursor-pointer"
                aria-label="Pause game"
              >
                <PauseIcon className="h-4 w-4" />
              </button>
            </div>
          </div>

          {hud.bannerMessage && (
            <div className="mx-auto rounded-md border border-[#8CE6FF]/45 bg-[#121C22]/94 px-5 py-2 text-center text-sm font-semibold text-[#E8F6FC] backdrop-blur-sm">
              {hud.bannerMessage}
            </div>
          )}
        </div>

        {/* BOTTOM BAR: Speed, Lights, Steam Blast, Weapon Hotbar */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="pointer-events-auto flex items-center gap-3 rounded-md border border-[#5FA8B8]/25 bg-[#121C22]/90 px-4 py-2.5 backdrop-blur-sm">
            <div className="min-w-[92px]">
              <div className="text-xs text-[#9BB7C4]">Ocean Express</div>
              <div className="font-mono text-base font-bold text-[#F2EDE4] tabular-nums">
                {hud.speedKmh}{' '}
                <span className="text-xs font-normal text-[#9BB7C4]">km/h</span>
              </div>
            </div>

            <div className="h-8 w-px bg-[#F2EDE4]/10" />

            <button
              type="button"
              onClick={onToggleLights}
              className={`flex items-center gap-2 rounded px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                hud.trainLightsOn
                  ? 'bg-[#E8B138] text-[#17130A] hover:bg-[#F5C556]'
                  : 'border border-[#F2EDE4]/14 bg-[#1C2830] text-[#CFC6B8] hover:border-[#E89020]/50'
              }`}
            >
              <LampIcon className="h-4 w-4 shrink-0" />
              <span>{hud.trainLightsOn ? 'Lights On (L)' : 'Lights Off (L)'}</span>
            </button>

            <div className="h-8 w-px bg-[#F2EDE4]/10" />

            <button
              type="button"
              onClick={onTriggerSteam}
              disabled={!steamReady}
              className={`flex items-center gap-2.5 rounded px-3 py-1.5 text-left transition-colors whitespace-nowrap shrink-0 ${
                steamReady
                  ? 'bg-[#2E6B7E] text-[#F4F8F8] hover:bg-[#3A8299] cursor-pointer'
                  : 'bg-[#1A252C] text-[#7A919E] cursor-not-allowed'
              }`}
            >
              <FlameIcon className="h-4 w-4 shrink-0" />
              <div>
                <div className="text-xs font-semibold leading-tight">
                  Steam Blast (Space)
                </div>
                <div className="mt-1 h-1.5 w-24 overflow-hidden rounded-xs bg-black/35">
                  <div
                    className={`h-full transition-all duration-100 ${
                      steamReady ? 'bg-[#F5BE49]' : 'bg-[#7A9AA3]'
                    }`}
                    style={{ width: `${hud.steamCharge}%` }}
                  />
                </div>
              </div>
            </button>
          </div>

          <div className="pointer-events-auto flex items-center gap-2 rounded-md border border-[#5FA8B8]/25 bg-[#121C22]/90 px-3 py-2 backdrop-blur-sm">
            <div className="flex items-center gap-1">
              {WEAPON_ORDER.map((id) => {
                const def = WEAPONS[id];
                const state = hud.weapons[id];
                const isActive = hud.activeWeapon === id;
                return (
                  <button
                    key={id}
                    type="button"
                    disabled={!state.unlocked}
                    onClick={() => onSelectWeapon(id)}
                    className={`flex items-center gap-1.5 rounded px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      isActive
                        ? 'bg-[#E89020] text-[#161412] font-semibold'
                        : state.unlocked
                          ? 'bg-[#1E2C34] text-[#E5DFD5] hover:bg-[#283B45] cursor-pointer'
                          : 'bg-[#162026] text-[#5C707C] cursor-not-allowed'
                    }`}
                  >
                    <span className="font-mono opacity-75">{def.hotkey}</span>
                    <span>{def.shortName}</span>
                    {state.unlocked && (
                      <span className="font-mono text-[11px] opacity-75">
                        L{state.level}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="mx-1 h-7 w-px bg-[#F2EDE4]/10" />

            <div className="min-w-[88px] px-1 text-right">
              <div className="text-xs text-[#9BB7C4]">
                {hud.reloading
                  ? 'Reloading'
                  : WEAPONS[hud.activeWeapon].shortName}
              </div>
              <div className="font-mono text-base font-bold text-[#F2EDE4] tabular-nums">
                {hud.reloading ? (
                  <span className="text-[#E89020]">
                    {Math.round(hud.reloadProgress * 100)}%
                  </span>
                ) : (
                  <>
                    {hud.ammo}
                    <span className="text-xs font-normal text-[#7E96A3]">
                      /{hud.maxAmmo}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="hidden xl:block rounded-md border border-[#5FA8B8]/20 bg-[#121C22]/82 px-3.5 py-2 text-xs text-[#A7C4D1]">
            D North · A South · E Build Track / Claim Cure · Shoot Sea-Climbers
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // MAIN LOCOMOTIVE OVERWORLD HUD
  // =========================================================================
  const activeLoco = LOCOMOTIVES[hud.locomotiveId];
  const hpRatio = hud.maxHp > 0 ? Math.max(0, Math.min(1, hud.hp / hud.maxHp)) : 0;
  const hullStatus =
    hpRatio > 0.6 ? 'Intact' : hpRatio > 0.3 ? 'Damaged' : 'Critical';
  const hpBarColor =
    hpRatio > 0.6
      ? 'bg-[#3C9A6E]'
      : hpRatio > 0.3
        ? 'bg-[#E89020]'
        : 'bg-[#DC3B3B]';

  const canAffordUpgrade =
    WEAPON_ORDER.some((id) => {
      const w = hud.weapons[id];
      const def = WEAPONS[id];
      if (!w.unlocked) return hud.coins >= def.unlockCost;
      if (w.level < MAX_WEAPON_LEVEL) {
        return hud.coins >= getWeaponUpgradeCost(id, w.level);
      }
      return false;
    }) ||
    TRAIN_UPGRADE_ORDER.some((id) => {
      const lvl = hud.upgrades[id];
      const maxLvl = getMaxTrainUpgradeLevel(id, hud.locomotiveId);
      return (
        lvl < maxLvl &&
        hud.coins >= getTrainUpgradeCost(id, lvl, hud.locomotiveId)
      );
    });

  const steamReady = hud.steamCharge >= 100;

  const compassInfo = (() => {
    if (
      hud.oceanQuest.cureClaimed &&
      hud.oceanQuest.returnLoopBuilt >= hud.oceanReturnLoopTarget &&
      !hud.oceanQuest.cureDelivered
    ) {
      const hope = LOCATIONS.hopetown;
      const delta = signedRingDeltaMeters(
        hud.trainPositionMeters,
        hope.distanceMeters
      );
      return {
        kind: 'cargo' as const,
        label: 'Zombie Virus Cure Aboard',
        target: hope.name,
        bearing:
          hud.nearbyLocationId === 'hopetown'
            ? 'Deliver Cure Here (E)'
            : `${Math.abs(delta).toLocaleString()} m ${delta >= 0 ? 'Ahead (D →)' : '(← A) Astern'}`,
      };
    }
    if (!hud.crew.survivorAboard) {
      const delta = signedRingDeltaMeters(
        hud.trainPositionMeters,
        LOCATIONS.ashford_siding.distanceMeters
      );
      if (Math.abs(delta) > 15) {
        return {
          kind: 'signal' as const,
          label: 'Radio Signal',
          target: LOCATIONS.ashford_siding.name,
          bearing: `${Math.abs(delta).toLocaleString()} m ${delta >= 0 ? 'Ahead (D →)' : '(← A) Astern'}`,
        };
      }
    }
    if (hud.waypointLocationId) {
      const wp = LOCATIONS[hud.waypointLocationId];
      if (hud.nearbyLocationId === hud.waypointLocationId) {
        return {
          kind: 'waypoint' as const,
          label: 'Waypoint Reached',
          target: wp.name,
          bearing: 'Alongside Platform',
        };
      }
      const delta = signedRingDeltaMeters(
        hud.trainPositionMeters,
        wp.distanceMeters
      );
      return {
        kind: 'waypoint' as const,
        label: 'Waypoint',
        target: wp.name,
        bearing: `${Math.abs(delta).toLocaleString()} m ${delta >= 0 ? 'Ahead (D →)' : '(← A) Astern'}`,
      };
    }
    if (hud.activeCargo.length > 0) {
      const cargo = hud.activeCargo[0];
      const dest = LOCATIONS[cargo.destinationId];
      const delta = signedRingDeltaMeters(
        hud.trainPositionMeters,
        dest.distanceMeters
      );
      return {
        kind: 'cargo' as const,
        label: `Cargo (+${cargo.payout})`,
        target: `${cargo.goodsName} → ${dest.name}`,
        bearing:
          hud.nearbyLocationId === dest.id
            ? 'Deliver Here (E)'
            : `${Math.abs(delta).toLocaleString()} m ${delta >= 0 ? 'Ahead (D →)' : '(← A) Astern'}`,
      };
    }
    return null;
  })();

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-4 md:p-5">
      {/* TOP BAR */}
      <div className="flex flex-col gap-3">
        <div className="flex items-start justify-between gap-4">
          {/* Top-Left: Locomotive Hull Health + Coins + Score */}
          <div className="pointer-events-auto flex flex-col gap-2 rounded-md border border-[#F2EDE4]/10 bg-[#181615]/88 px-4 py-3 backdrop-blur-sm min-w-[258px]">
            <div className="flex items-center justify-between gap-4 text-xs">
              <span className="font-medium text-[#D6CEC2]">
                {activeLoco.shortName} Hull · {hullStatus}
              </span>
              <span className="font-mono font-bold text-[#F2EDE4] tabular-nums">
                {hud.hp} / {hud.maxHp}
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-sm bg-[#2B2825]">
              <div
                className={`h-full transition-all duration-150 ${hpBarColor}`}
                style={{ width: `${hpRatio * 100}%` }}
              />
            </div>
            <div className="mt-0.5 flex items-center justify-between gap-4 border-t border-[#F2EDE4]/8 pt-2 text-xs">
              <div className="flex items-baseline gap-1.5">
                <span className="text-[#AFA598]">Coins</span>
                <span className="font-mono text-sm font-bold text-[#F5BE49] tabular-nums">
                  {hud.coins.toLocaleString()}
                </span>
              </div>
              <div className="flex items-baseline gap-1.5">
                <span className="text-[#AFA598]">Cars</span>
                <span className="font-mono text-sm font-semibold text-[#6BE694] tabular-nums">
                  {hud.activeCargo.length}/{hud.maxCargoCapacity}
                </span>
              </div>
              <div className="flex items-baseline gap-1.5">
                <span className="text-[#AFA598]">Score</span>
                <span className="font-mono text-sm font-semibold text-[#F2EDE4] tabular-nums">
                  {hud.score.toLocaleString()}
                </span>
              </div>
            </div>
            {/* Compact Active Objective Tracker */}
            <div className="border-t border-[#F2EDE4]/8 pt-1.5 text-[11px] leading-snug">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-[#6BE694]">
                  {hud.activeObjective.title}
                </span>
                <span className="font-mono text-[#F5BE49] tabular-nums shrink-0">
                  {hud.activeObjective.progressText}
                </span>
              </div>
            </div>
          </div>

          {/* Top-Center: Day, Location, Milepost, Wave Progress & Intermission Actions */}
          <div className="pointer-events-auto flex flex-col items-center gap-2">
            {hud.wavePhase === 'COOLDOWN' ? (
              <div className="flex flex-wrap items-center justify-center gap-2.5 rounded-md border border-[#E89020]/35 bg-[#181615]/92 px-4 py-2.5 text-sm backdrop-blur-sm">
                <span className="font-display text-lg font-bold tracking-wide text-[#6BE694]">
                  Intermission
                </span>
                <span aria-hidden="true" className="text-[#6E675E]">
                  ·
                </span>
                <span className="font-mono text-xs font-semibold text-[#82ECE4] tabular-nums">
                  Day {hud.day}
                </span>
                <span aria-hidden="true" className="text-[#6E675E]">
                  ·
                </span>
                <span className={`inline-flex items-center gap-1 font-mono text-xs font-semibold tabular-nums ${timeColorClass}`}>
                  {isNightPhase ? (
                    <MoonIcon className="h-3.5 w-3.5" />
                  ) : (
                    <SunIcon className="h-3.5 w-3.5" />
                  )}
                  <span>
                    {hud.clockText} {hud.timeOfDayLabel}
                  </span>
                </span>
                <span aria-hidden="true" className="text-[#6E675E]">
                  ·
                </span>
                <span className="text-xs font-medium text-[#E5DFD5]">
                  {hud.regionLabel}
                </span>
                <span aria-hidden="true" className="text-[#6E675E]">
                  ·
                </span>
                <span className="font-mono text-xs text-[#BFB6A8] tabular-nums">
                  {hud.trainPositionMeters.toLocaleString()} m
                </span>
                <span aria-hidden="true" className="text-[#6E675E]">
                  ·
                </span>
                <span className="font-mono text-xs font-semibold text-[#F5BE49] tabular-nums">
                  Next Wave {formatCooldown(hud.waveCooldownSeconds)}
                </span>
                {hud.canInteractNow && hud.interactPromptLabel ? (
                  <button
                    type="button"
                    onClick={onOpenInteract}
                    className="inline-flex items-center gap-1.5 rounded bg-[#E89020] px-3 py-1 text-xs font-semibold text-[#161412] transition-colors hover:bg-[#F3A033] whitespace-nowrap cursor-pointer"
                  >
                    <UserIcon className="h-3.5 w-3.5" />
                    <span>{hud.interactPromptLabel}</span>
                  </button>
                ) : (
                  <span className="text-xs text-[#BFB6A8]">
                    Drive to a town, outpost, or Trainyard
                  </span>
                )}
                <button
                  type="button"
                  onClick={onSkipCooldown}
                  className="rounded border border-[#F2EDE4]/18 bg-[#242220] px-2.5 py-1 text-xs font-medium text-[#E5DFD5] transition-colors hover:border-[#E89020]/50 whitespace-nowrap cursor-pointer"
                >
                  Start Wave {hud.wave + 1}
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-3 rounded-md border border-[#F2EDE4]/10 bg-[#181615]/85 px-5 py-2.5 text-sm backdrop-blur-sm">
                <span className="font-mono text-xs font-semibold text-[#82ECE4] tabular-nums">
                  Day {hud.day}
                </span>
                <span aria-hidden="true" className="text-[#6E675E]">
                  ·
                </span>
                <span className={`inline-flex items-center gap-1 font-mono text-xs font-semibold tabular-nums ${timeColorClass}`}>
                  {isNightPhase ? (
                    <MoonIcon className="h-3.5 w-3.5" />
                  ) : (
                    <SunIcon className="h-3.5 w-3.5" />
                  )}
                  <span>
                    {hud.clockText} {hud.timeOfDayLabel}
                  </span>
                </span>
                <span aria-hidden="true" className="text-[#6E675E]">
                  ·
                </span>
                <span className="font-display text-lg font-bold tracking-wide text-[#F2EDE4]">
                  {hud.regionLabel}
                </span>
                <span aria-hidden="true" className="text-[#6E675E]">
                  ·
                </span>
                <span className="font-mono text-xs text-[#BFB6A8] tabular-nums">
                  {hud.trainPositionMeters.toLocaleString()} m
                </span>
                <span aria-hidden="true" className="text-[#6E675E]">
                  ·
                </span>
                <span className="font-mono text-xs font-semibold text-[#D6CEC2] tabular-nums">
                  Wave {hud.wave}
                </span>
                <span aria-hidden="true" className="text-[#6E675E]">
                  ·
                </span>
                <span className="font-mono text-xs font-semibold text-[#F5BE49] tabular-nums">
                  {hud.waveZombiesRemaining} / {hud.waveTotalZombies} Zombies
                </span>
                <span aria-hidden="true" className="hidden md:inline text-[#6E675E]">
                  ·
                </span>
                <span className="hidden md:inline font-mono text-xs text-[#BFB6A8] tabular-nums">
                  {hud.kills} Kills
                </span>
              </div>
            )}

            {compassInfo && (
              <div className="flex flex-wrap items-center justify-center gap-2 rounded bg-[#181615]/82 px-3.5 py-1 text-xs text-[#D6CEC2] backdrop-blur-sm">
                {compassInfo.kind === 'cargo' ? (
                  <TruckIcon className="h-3.5 w-3.5 text-[#6BE694]" />
                ) : (
                  <CompassIcon className="h-3.5 w-3.5 text-[#E89020]" />
                )}
                <span className="text-[#AFA598]">{compassInfo.label}</span>
                <span aria-hidden="true" className="text-[#6E675E]">
                  ·
                </span>
                <span className="font-medium text-[#F2EDE4]">
                  {compassInfo.target}
                </span>
                <span aria-hidden="true" className="text-[#6E675E]">
                  ·
                </span>
                <span className="font-mono font-semibold text-[#F5BE49] tabular-nums">
                  {compassInfo.bearing}
                </span>
                {compassInfo.kind !== 'cargo' && hud.activeCargo.length > 0 && (
                  <>
                    <span aria-hidden="true" className="text-[#6E675E]">
                      ·
                    </span>
                    <span className="font-mono text-[#6BE694]">
                      {hud.activeCargo.length} Car{hud.activeCargo.length > 1 ? 's' : ''} Coupled
                    </span>
                  </>
                )}
              </div>
            )}

            {hud.bossActive && (
              <div className="w-80 rounded-md border border-[#DC3B3B]/45 bg-[#1B1514]/92 px-4 py-2 backdrop-blur-sm">
                <div className="mb-1 flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#F7A49E]">
                    Boss · {hud.bossName}
                  </span>
                  <span className="font-mono font-bold text-[#F2EDE4] tabular-nums">
                    {hud.bossHp} / {hud.bossMaxHp}
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-sm bg-[#2D201F]">
                  <div
                    className="h-full bg-[#DC3B3B] transition-all duration-100"
                    style={{
                      width: `${Math.min(100, (hud.bossHp / hud.bossMaxHp) * 100)}%`,
                    }}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Top-Right: Notes, Route Map, Workshop, Mute, Pause/Save */}
          <div className="pointer-events-auto flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenNotes}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                hud.paperComplete
                  ? 'bg-[#6BE694] text-[#101C14] hover:bg-[#82F0A6]'
                  : paperCount > 0
                    ? 'border border-[#F5BE49]/45 bg-[#1E1B16]/90 text-[#F5BE49] hover:border-[#F5BE49]'
                    : 'border border-[#F2EDE4]/15 bg-[#181615]/88 text-[#E5DFD5] hover:border-[#E89020]/50'
              }`}
              title="Inspect Torn Town Papers (N)"
            >
              <FileTextIcon className="h-4 w-4" />
              <span>
                Notes {paperCount}/{paperTotal}
              </span>
            </button>

            <button
              type="button"
              onClick={onOpenMap}
              className={`inline-flex items-center gap-2 rounded-md px-3.5 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                hud.crew.survivorAboard
                  ? hud.wavePhase === 'COOLDOWN'
                    ? 'border border-[#6BE694]/45 bg-[#1D2822]/92 text-[#D5F5DF] hover:border-[#6BE694]'
                    : 'border border-[#F2EDE4]/15 bg-[#181615]/88 text-[#F2EDE4] hover:border-[#E89020]/50'
                  : 'border border-[#F2EDE4]/10 bg-[#181615]/75 text-[#8E867B] hover:border-[#F2EDE4]/25'
              }`}
              title={
                hud.crew.survivorAboard
                  ? 'Open Valley Route Map (M)'
                  : 'Drive Forward to Ashford Signal Box (720 m) and rescue Eli during intermission to unlock Route Map'
              }
            >
              {hud.crew.survivorAboard ? (
                <MapIcon className="h-4 w-4 text-[#6BE694]" />
              ) : (
                <LockIcon className="h-3.5 w-3.5" />
              )}
              <span>{hud.crew.survivorAboard ? 'Map (M)' : 'Map Locked'}</span>
            </button>

            <button
              type="button"
              onClick={onOpenWorkshop}
              className={`inline-flex items-center gap-2 rounded-md px-4 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                canAffordUpgrade
                  ? 'bg-[#E89020] text-[#161412] hover:bg-[#F3A033]'
                  : 'border border-[#F2EDE4]/15 bg-[#181615]/88 text-[#F2EDE4] hover:border-[#E89020]/50'
              }`}
            >
              <WrenchIcon className="h-4 w-4" />
              <span>Workshop (B)</span>
            </button>

            <button
              type="button"
              onClick={onToggleMute}
              className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-[#F2EDE4]/15 bg-[#181615]/88 text-[#E5DFD5] transition-colors hover:border-[#E89020]/50 hover:text-[#F2EDE4] cursor-pointer"
              aria-label={muted ? 'Unmute sound' : 'Mute sound'}
              title={muted ? 'Unmute sound' : 'Mute sound'}
            >
              {muted ? (
                <VolumeOffIcon className="h-4 w-4" />
              ) : (
                <VolumeOnIcon className="h-4 w-4" />
              )}
            </button>

            <button
              type="button"
              onClick={onTogglePause}
              className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-[#F2EDE4]/15 bg-[#181615]/88 text-[#E5DFD5] transition-colors hover:border-[#E89020]/50 hover:text-[#F2EDE4] cursor-pointer"
              aria-label="Pause and save game"
              title="Pause / Save (Esc)"
            >
              <PauseIcon className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Transient Wave Notification */}
        {hud.bannerMessage && (
          <div className="mx-auto mt-1 rounded-md border border-[#E89020]/35 bg-[#181615]/90 px-5 py-2 text-center text-sm font-semibold text-[#F6E4C4] backdrop-blur-sm">
            {hud.bannerMessage}
          </div>
        )}
      </div>

      {/* BOTTOM BAR */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        {/* Bottom-Left: Locomotive Speed, Headlamps Toggle & Steam Blast */}
        <div className="pointer-events-auto flex items-center gap-3 rounded-md border border-[#F2EDE4]/10 bg-[#181615]/88 px-4 py-2.5 backdrop-blur-sm">
          <div className="min-w-[96px]">
            <div className="text-xs text-[#AFA598]">
              Speed · Max {hud.maxSpeedKmh}
            </div>
            <div className="font-mono text-base font-bold text-[#F2EDE4] tabular-nums">
              {hud.speedKmh}{' '}
              <span className="text-xs font-normal text-[#AFA598]">km/h</span>
            </div>
          </div>

          <div className="h-8 w-px bg-[#F2EDE4]/10" />

          <button
            type="button"
            onClick={onToggleLights}
            className={`flex items-center gap-2 rounded px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              hud.trainLightsOn
                ? 'bg-[#E8B138] text-[#17130A] hover:bg-[#F5C556]'
                : 'border border-[#F2EDE4]/14 bg-[#252321] text-[#CFC6B8] hover:border-[#E89020]/50'
            }`}
            title="Toggle Locomotive Headlamps & Searchlight (L)"
          >
            <LampIcon className="h-4 w-4 shrink-0" />
            <span>{hud.trainLightsOn ? 'Lights On (L)' : 'Lights Off (L)'}</span>
          </button>

          <div className="h-8 w-px bg-[#F2EDE4]/10" />

          <button
            type="button"
            onClick={onTriggerSteam}
            disabled={!steamReady}
            className={`flex items-center gap-2.5 rounded px-3 py-1.5 text-left transition-colors whitespace-nowrap shrink-0 ${
              steamReady
                ? 'bg-[#2E6B7E] text-[#F4F8F8] hover:bg-[#3A8299] cursor-pointer'
                : 'bg-[#252321] text-[#8E867B] cursor-not-allowed'
            }`}
          >
            <FlameIcon className="h-4 w-4 shrink-0" />
            <div>
              <div className="text-xs font-semibold leading-tight">
                Steam Blast (Space)
              </div>
              <div className="mt-1 h-1.5 w-24 overflow-hidden rounded-xs bg-black/35">
                <div
                  className={`h-full transition-all duration-100 ${
                    steamReady ? 'bg-[#F5BE49]' : 'bg-[#7A9AA3]'
                  }`}
                  style={{ width: `${hud.steamCharge}%` }}
                />
              </div>
            </div>
          </button>
        </div>

        {/* Bottom-Center: Weapon Hotbar + Ammo */}
        <div className="pointer-events-auto flex items-center gap-2 rounded-md border border-[#F2EDE4]/10 bg-[#181615]/88 px-3 py-2 backdrop-blur-sm">
          <div className="flex items-center gap-1">
            {WEAPON_ORDER.map((id) => {
              const def = WEAPONS[id];
              const state = hud.weapons[id];
              const isActive = hud.activeWeapon === id;
              return (
                <button
                  key={id}
                  type="button"
                  disabled={!state.unlocked}
                  onClick={() => onSelectWeapon(id)}
                  className={`flex items-center gap-1.5 rounded px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'bg-[#E89020] text-[#161412] font-semibold'
                      : state.unlocked
                        ? 'bg-[#262422] text-[#E5DFD5] hover:bg-[#33302D] cursor-pointer'
                        : 'bg-[#1D1B1A] text-[#666057] cursor-not-allowed'
                  }`}
                >
                  <span className="font-mono opacity-75">{def.hotkey}</span>
                  <span>{def.shortName}</span>
                  {state.unlocked && (
                    <span className="font-mono text-[11px] opacity-75">
                      L{state.level}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="mx-1 h-7 w-px bg-[#F2EDE4]/10" />

          <div className="min-w-[88px] px-1 text-right">
            <div className="text-xs text-[#AFA598]">
              {hud.reloading
                ? 'Reloading'
                : WEAPONS[hud.activeWeapon].shortName}
            </div>
            <div className="font-mono text-base font-bold text-[#F2EDE4] tabular-nums">
              {hud.reloading ? (
                <span className="text-[#E89020]">
                  {Math.round(hud.reloadProgress * 100)}%
                </span>
              ) : (
                <>
                  {hud.ammo}
                  <span className="text-xs font-normal text-[#8E867B]">
                    /{hud.maxAmmo}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Bottom-Right: Compact Controls Reminder */}
        <div className="hidden xl:block rounded-md border border-[#F2EDE4]/8 bg-[#181615]/75 px-3.5 py-2 text-xs text-[#AFA598]">
          D / A Drive · L Lights · E Interact · M Map · N Notes
        </div>
      </div>
    </div>
  );
}
