import {
  CompassIcon,
  FlameIcon,
  LockIcon,
  MapIcon,
  PauseIcon,
  TruckIcon,
  UserIcon,
  VolumeOffIcon,
  VolumeOnIcon,
  WrenchIcon,
} from './Icons';
import {
  getMaxTrainUpgradeLevel,
  LOCATIONS,
  LOCOMOTIVES,
  signedRingDeltaMeters,
  TRAIN_UPGRADE_ORDER,
  TRAIN_UPGRADES,
  WEAPON_ORDER,
  WEAPONS,
} from '../game/catalog';
import type { HudSnapshot, WeaponId } from '../game/types';

interface GameHudProps {
  hud: HudSnapshot;
  muted: boolean;
  onToggleMute: () => void;
  onOpenWorkshop: () => void;
  onOpenMap: () => void;
  onOpenInteract: () => void;
  onTogglePause: () => void;
  onSelectWeapon: (id: WeaponId) => void;
  onTriggerSteam: () => void;
  onSkipCooldown: () => void;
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
  onOpenWorkshop,
  onOpenMap,
  onOpenInteract,
  onTogglePause,
  onSelectWeapon,
  onTriggerSteam,
  onSkipCooldown,
}: GameHudProps) {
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

  // Determine whether the player can currently afford at least one weapon or train upgrade
  const canAffordUpgrade =
    WEAPON_ORDER.some((id) => {
      const w = hud.weapons[id];
      const def = WEAPONS[id];
      if (!w.unlocked) return hud.coins >= def.unlockCost;
      if (w.level < 4) return hud.coins >= def.upgradeCosts[w.level - 1];
      return false;
    }) ||
    TRAIN_UPGRADE_ORDER.some((id) => {
      const lvl = hud.upgrades[id];
      const def = TRAIN_UPGRADES[id];
      const maxLvl = getMaxTrainUpgradeLevel(id, hud.locomotiveId);
      return lvl < maxLvl && hud.coins >= def.costs[lvl];
    });

  const steamReady = hud.steamCharge >= 100;

  const compassInfo = (() => {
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

          {/* Top-Right: Route Map, Workshop, Mute, Pause/Save */}
          <div className="pointer-events-auto flex items-center gap-2">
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
                  ? 'Open Wasteland Route Map (M)'
                  : 'Drive Forward to Ashford Signal Box (360 m) and rescue Eli during intermission to unlock Route Map'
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
        {/* Bottom-Left: Locomotive Speed & Steam Blast */}
        <div className="pointer-events-auto flex items-center gap-3 rounded-md border border-[#F2EDE4]/10 bg-[#181615]/88 px-4 py-2.5 backdrop-blur-sm">
          <div className="min-w-[104px]">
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
          D / A Drive · E Interact · M Map · Esc Save/Pause
        </div>
      </div>
    </div>
  );
}
