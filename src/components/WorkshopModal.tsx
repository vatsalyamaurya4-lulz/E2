import { useState } from 'react';
import {
  CheckIcon,
  CloseIcon,
  CrosshairIcon,
  PackageIcon,
  ShieldIcon,
  WrenchIcon,
} from './Icons';
import {
  getMaxTrainUpgradeLevel,
  getTrainUpgradeCost,
  getUpgradeTierBadge,
  getWeaponStats,
  getWeaponUpgradeCost,
  LOCOMOTIVES,
  MAX_WEAPON_LEVEL,
  TRAIN_UPGRADE_ORDER,
  TRAIN_UPGRADES,
  WEAPON_ORDER,
  WEAPONS,
} from '../game/catalog';
import {
  AXE_TIERS,
  formatResourceCost,
  hasResources,
  PICKAXE_TIERS,
  RESOURCE_META,
  RESOURCE_ORDER,
} from '../game/crafting';
import type { HudSnapshot, TrainUpgradeId, WeaponId } from '../game/types';

interface WorkshopModalProps {
  hud: HudSnapshot;
  onClose: () => void;
  onSelectWeapon: (id: WeaponId) => void;
  onBuyOrUpgradeWeapon: (id: WeaponId, count?: number) => void;
  onBuyTrainUpgrade: (id: TrainUpgradeId, count?: number) => void;
  onRepairTrain: () => void;
  onCraftOrUpgradeTool: (tool: 'axe' | 'pickaxe') => void;
}

type TrainCategoryFilter = 'all' | 'armor' | 'weapons' | 'heavy' | 'utility';

function computeMultiTrainCost(
  id: TrainUpgradeId,
  currentLevel: number,
  maxLevel: number,
  locomotiveId: HudSnapshot['locomotiveId'],
  count: number
): { steps: number; totalCost: number } {
  let steps = 0;
  let totalCost = 0;
  let lvl = currentLevel;
  while (steps < count && lvl < maxLevel) {
    totalCost += getTrainUpgradeCost(id, lvl, locomotiveId);
    lvl += 1;
    steps += 1;
  }
  return { steps, totalCost };
}

function computeMultiWeaponCost(
  id: WeaponId,
  currentLevel: number,
  count: number
): { steps: number; totalCost: number } {
  let steps = 0;
  let totalCost = 0;
  let lvl = currentLevel;
  while (steps < count && lvl < MAX_WEAPON_LEVEL) {
    totalCost += getWeaponUpgradeCost(id, lvl);
    lvl += 1;
    steps += 1;
  }
  return { steps, totalCost };
}

export function WorkshopModal({
  hud,
  onClose,
  onSelectWeapon,
  onBuyOrUpgradeWeapon,
  onBuyTrainUpgrade,
  onRepairTrain,
  onCraftOrUpgradeTool,
}: WorkshopModalProps) {
  const [tab, setTab] = useState<'train' | 'weapons' | 'tools'>('train');
  const [category, setCategory] = useState<TrainCategoryFilter>('all');
  const activeLoco = LOCOMOTIVES[hud.locomotiveId];
  const canRepair = hud.repairCost > 0 && hud.coins >= hud.repairCost;

  const filteredTrainUpgrades =
    category === 'all'
      ? TRAIN_UPGRADE_ORDER
      : TRAIN_UPGRADE_ORDER.filter(
          (id) => TRAIN_UPGRADES[id].category === category
        );

  const nextAxeDef =
    hud.tools.axeLevel < AXE_TIERS.length
      ? AXE_TIERS[hud.tools.axeLevel]
      : null;
  const nextPickaxeDef =
    hud.tools.pickaxeLevel < PICKAXE_TIERS.length
      ? PICKAXE_TIERS[hud.tools.pickaxeLevel]
      : null;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#0D0C0B]/80 p-4 md:p-8 backdrop-blur-xs">
      <div className="flex max-h-[90vh] w-full max-w-6xl flex-col overflow-hidden rounded-lg border border-[#F2EDE4]/14 bg-[#1B1918] text-[#F2EDE4] shadow-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#F2EDE4]/10 px-6 py-5">
          <div>
            <h2 className="font-display text-3xl font-bold tracking-tight text-[#F6F2EA]">
              Armory &amp; {activeLoco.shortName} Dreadnought Workshop
            </h2>
            <p className="mt-0.5 text-sm text-[#AFA598]">
              Push 15 heavy train systems to Lv {hud.maxTrainUpgradeLevel},
              upgrade 5 firearms to Lv {MAX_WEAPON_LEVEL}, or craft forestry
              &amp; mining tools.
            </p>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-right">
              <div className="text-xs text-[#AFA598]">Available Coins</div>
              <div className="font-mono text-2xl font-bold text-[#F5BE49] tabular-nums">
                {hud.coins.toLocaleString()}
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-2 rounded-md bg-[#E89020] px-4 py-2.5 text-sm font-semibold text-[#161412] transition-colors hover:bg-[#F3A033] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Resume</span>
              <CloseIcon className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Sub-toolbar: Segmented tabs + Hull Repair */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#F2EDE4]/8 bg-[#161514] px-6 py-3.5">
          <div className="flex flex-wrap items-center gap-1 rounded-md bg-[#242220] p-1">
            <button
              type="button"
              onClick={() => setTab('train')}
              className={`inline-flex items-center gap-2 rounded px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                tab === 'train'
                  ? 'bg-[#356E76] text-[#F4F8F8]'
                  : 'text-[#BDB4A6] hover:text-[#F2EDE4]'
              }`}
            >
              <ShieldIcon className="h-4 w-4" />
              <span>Train Systems (15)</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('weapons')}
              className={`inline-flex items-center gap-2 rounded px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                tab === 'weapons'
                  ? 'bg-[#356E76] text-[#F4F8F8]'
                  : 'text-[#BDB4A6] hover:text-[#F2EDE4]'
              }`}
            >
              <CrosshairIcon className="h-4 w-4" />
              <span>Personal Weapons (5)</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('tools')}
              className={`inline-flex items-center gap-2 rounded px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                tab === 'tools'
                  ? 'bg-[#356E76] text-[#F4F8F8]'
                  : 'text-[#BDB4A6] hover:text-[#F2EDE4]'
              }`}
            >
              <PackageIcon className="h-4 w-4" />
              <span>Tools &amp; Materials</span>
            </button>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-sm text-[#CFC6B8]">
              <span>{activeLoco.shortName} Hull</span>
              <span className="ml-2 font-mono font-semibold text-[#F2EDE4] tabular-nums">
                {hud.hp.toLocaleString()} / {hud.maxHp.toLocaleString()}
              </span>
            </div>
            <button
              type="button"
              disabled={!canRepair}
              onClick={onRepairTrain}
              className={`inline-flex items-center gap-2 rounded-md px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                hud.repairCost === 0
                  ? 'bg-[#262422] text-[#7D766D] cursor-default'
                  : canRepair
                    ? 'bg-[#3C9A6E] text-[#111914] hover:bg-[#49B07F] cursor-pointer'
                    : 'bg-[#262422] text-[#8E867B] cursor-not-allowed'
              }`}
            >
              <WrenchIcon className="h-3.5 w-3.5" />
              <span>
                {hud.repairCost === 0
                  ? 'Hull Full'
                  : `Repair Hull (${hud.repairCost.toLocaleString()} Coins)`}
              </span>
            </button>
          </div>
        </div>

        {/* Scrollable Content Body */}
        <div className="workshop-scroll flex-1 overflow-y-auto p-6">
          {/* ==================== TAB 1: 15 TRAIN SYSTEMS (LV 25 / 26) ==================== */}
          {tab === 'train' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                {activeLoco.extraUpgradeLevels > 0 ? (
                  <div className="rounded-md border border-[#6BE694]/30 bg-[#1A241E] px-4 py-2.5 text-xs text-[#C7F5D6]">
                    <strong>{activeLoco.name} Bonus:</strong> All 15 train
                    systems can reach{' '}
                    <strong className="font-mono text-[#F5BE49]">
                      Level {hud.maxTrainUpgradeLevel}
                    </strong>{' '}
                    (+1 Apex tier over stock E2).
                  </div>
                ) : (
                  <div className="rounded-md border border-[#F2EDE4]/10 bg-[#201E1C] px-4 py-2.5 text-xs text-[#BDB4A6]">
                    Running <strong className="text-[#F2EDE4]">LB&amp;SCR E2</strong>{' '}
                    (Max Lv 25). Buy the E1, 812 Class, or Pannier Tank at{' '}
                    <strong className="text-[#9AC6FF]">
                      Grand Iron Trainyard (9,920 m)
                    </strong>{' '}
                    to unlock <strong className="text-[#F5BE49]">Lv 26</strong>.
                  </div>
                )}

                {/* Category Filter */}
                <div className="flex flex-wrap items-center gap-1 rounded-md bg-[#242220] p-1 text-xs">
                  {(
                    [
                      ['all', 'All (15)'],
                      ['armor', 'Hull & Defense'],
                      ['weapons', 'Auto Turrets'],
                      ['heavy', 'Heavy Ordnance'],
                      ['utility', 'Utility & Cargo'],
                    ] as const
                  ).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setCategory(key)}
                      className={`rounded px-3 py-1.5 font-medium transition-colors whitespace-nowrap cursor-pointer ${
                        category === key
                          ? 'bg-[#E89020] text-[#161412] font-semibold'
                          : 'text-[#BDB4A6] hover:text-[#F2EDE4]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                {filteredTrainUpgrades.map((id) => {
                  const def = TRAIN_UPGRADES[id];
                  const level = hud.upgrades[id];
                  const maxLvl = getMaxTrainUpgradeLevel(id, hud.locomotiveId);
                  const isMax = level >= maxLvl;
                  const cost1 = isMax
                    ? 0
                    : getTrainUpgradeCost(id, level, hud.locomotiveId);
                  const multi5 = computeMultiTrainCost(
                    id,
                    level,
                    maxLvl,
                    hud.locomotiveId,
                    5
                  );
                  const canAfford1 = !isMax && hud.coins >= cost1;
                  const canAfford5 =
                    !isMax &&
                    multi5.steps >= 2 &&
                    hud.coins >= multi5.totalCost;
                  const tierLabel = getUpgradeTierBadge(level, maxLvl);
                  const pct = Math.min(100, (level / maxLvl) * 100);

                  return (
                    <div
                      key={id}
                      className={`flex flex-col justify-between rounded-md border p-4 ${
                        isMax
                          ? 'border-[#6BE694]/45 bg-[#1B241E]'
                          : level >= 15
                            ? 'border-[#E89020]/35 bg-[#221E1B]'
                            : 'border-[#F2EDE4]/10 bg-[#201E1C]'
                      }`}
                    >
                      <div>
                        <div className="flex items-baseline justify-between gap-2">
                          <h3 className="font-display text-xl font-bold text-[#F6F2EA]">
                            {def.name}
                          </h3>
                          <span className="font-mono text-xs font-semibold text-[#F5BE49] tabular-nums shrink-0">
                            Lv {level} / {maxLvl}
                          </span>
                        </div>

                        <div className="mt-1 flex items-center justify-between text-[11px] text-[#AFA598]">
                          <span>{tierLabel}</span>
                          <span className="capitalize">{def.category}</span>
                        </div>

                        {/* Smooth 25-level progress bar with milestone ticks */}
                        <div className="relative mt-2 h-2 w-full overflow-hidden rounded-xs bg-[#33302C]">
                          <div
                            className={`h-full transition-all duration-150 ${
                              isMax
                                ? 'bg-[#6BE694]'
                                : level >= 20
                                  ? 'bg-[#FF6B35]'
                                  : level >= 10
                                    ? 'bg-[#F5BE49]'
                                    : 'bg-[#E89020]'
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>

                        <p className="mt-2.5 text-xs leading-relaxed text-[#B6ADA0]">
                          {def.description}
                        </p>

                        <div className="mt-3 border-t border-[#F2EDE4]/8 pt-2.5 text-xs font-medium text-[#DFD8CC]">
                          {def.effectSummary(level)}
                        </div>
                      </div>

                      <div className="mt-4 flex items-center gap-2">
                        <button
                          type="button"
                          disabled={isMax || !canAfford1}
                          onClick={() => onBuyTrainUpgrade(id, 1)}
                          className={`flex-1 rounded px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                            isMax
                              ? 'bg-[#282624] text-[#6BE694] cursor-default'
                              : canAfford1
                                ? 'bg-[#E89020] text-[#161412] hover:bg-[#F3A033] cursor-pointer'
                                : 'bg-[#282624] text-[#7D766D] cursor-not-allowed'
                          }`}
                        >
                          {isMax
                            ? 'Apex Maxed'
                            : level === 0
                              ? `Install (${cost1.toLocaleString()})`
                              : `+1 Lv (${cost1.toLocaleString()})`}
                        </button>

                        {!isMax && multi5.steps >= 2 && (
                          <button
                            type="button"
                            disabled={!canAfford5}
                            onClick={() =>
                              onBuyTrainUpgrade(id, multi5.steps)
                            }
                            title={`Upgrade +${multi5.steps} levels for ${multi5.totalCost.toLocaleString()} Coins`}
                            className={`rounded px-2.5 py-2 font-mono text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                              canAfford5
                                ? 'border border-[#E89020]/55 bg-[#2C2418] text-[#F5BE49] hover:bg-[#3A2E1D] cursor-pointer'
                                : 'border border-[#F2EDE4]/8 bg-[#23211F] text-[#6E685F] cursor-not-allowed'
                            }`}
                          >
                            +{multi5.steps} ({multi5.totalCost.toLocaleString()})
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ==================== TAB 2: PERSONAL WEAPONS (LV 25) ==================== */}
          {tab === 'weapons' && (
            <div className="space-y-4">
              {(hud.forgedBuffs.forgedBarrels > 0 ||
                hud.forgedBuffs.overclockCores > 0) && (
                <div className="rounded-md border border-[#F5BE49]/35 bg-[#241E16] px-4 py-2.5 text-xs text-[#F4D9A2]">
                  <strong>HopeTown Foundry Forgings Active:</strong>{' '}
                  {hud.forgedBuffs.forgedBarrels > 0 && (
                    <span>
                      +{hud.forgedBuffs.forgedBarrels * 12}% Molded Barrel
                      Damage
                    </span>
                  )}
                  {hud.forgedBuffs.forgedBarrels > 0 &&
                    hud.forgedBuffs.overclockCores > 0 && <span> · </span>}
                  {hud.forgedBuffs.overclockCores > 0 && (
                    <span>
                      +{hud.forgedBuffs.overclockCores * 18}% Overclock Core
                      Fire Rate
                    </span>
                  )}
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {WEAPON_ORDER.map((id) => {
                  const def = WEAPONS[id];
                  const state = hud.weapons[id];
                  const stats = getWeaponStats(
                    id,
                    state.level,
                    hud.crew.ordnanceAboard,
                    hud.forgedBuffs.forgedBarrels,
                    hud.forgedBuffs.overclockCores
                  );
                  const isEquipped = hud.activeWeapon === id;
                  const isMax = state.unlocked && state.level >= MAX_WEAPON_LEVEL;
                  const nextCost = !state.unlocked
                    ? def.unlockCost
                    : isMax
                      ? 0
                      : getWeaponUpgradeCost(id, state.level);
                  const multi5 = state.unlocked
                    ? computeMultiWeaponCost(id, state.level, 5)
                    : { steps: 0, totalCost: 0 };
                  const canAfford1 = !isMax && hud.coins >= nextCost;
                  const canAfford5 =
                    state.unlocked &&
                    !isMax &&
                    multi5.steps >= 2 &&
                    hud.coins >= multi5.totalCost;
                  const pct = state.unlocked
                    ? Math.min(100, (state.level / MAX_WEAPON_LEVEL) * 100)
                    : 0;

                  return (
                    <div
                      key={id}
                      className={`flex flex-col justify-between rounded-md border p-5 transition-colors ${
                        isEquipped
                          ? 'border-[#E89020]/55 bg-[#23201D]'
                          : 'border-[#F2EDE4]/10 bg-[#201E1C]'
                      }`}
                    >
                      <div>
                        <div className="flex items-baseline justify-between gap-2">
                          <h3 className="font-display text-2xl font-bold text-[#F6F2EA]">
                            {def.name}
                          </h3>
                          <span className="font-mono text-xs font-semibold text-[#F5BE49] tabular-nums">
                            {state.unlocked
                              ? `Lv ${state.level} / ${MAX_WEAPON_LEVEL} · ${getUpgradeTierBadge(state.level, MAX_WEAPON_LEVEL)}`
                              : 'Locked'}
                          </span>
                        </div>

                        {state.unlocked && (
                          <div className="mt-2 h-2 w-full overflow-hidden rounded-xs bg-[#33302C]">
                            <div
                              className={`h-full transition-all duration-150 ${
                                isMax ? 'bg-[#6BE694]' : 'bg-[#E89020]'
                              }`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        )}

                        <p className="mt-2 text-sm leading-relaxed text-[#B6ADA0]">
                          {def.description}
                        </p>

                        <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-[#F2EDE4]/8 pt-3 font-mono text-xs text-[#D6CEC2] tabular-nums">
                          <span>
                            DMG {stats.damage.toLocaleString()}
                            {stats.pellets > 1 ? `×${stats.pellets}` : ''}
                          </span>
                          <span aria-hidden="true" className="text-[#5C564E]">
                            ·
                          </span>
                          <span>MAG {stats.magSize}</span>
                          <span aria-hidden="true" className="text-[#5C564E]">
                            ·
                          </span>
                          <span>
                            {(1000 / stats.fireIntervalMs).toFixed(1)}/s
                          </span>
                          {stats.pierce > 1 && (
                            <>
                              <span
                                aria-hidden="true"
                                className="text-[#5C564E]"
                              >
                                ·
                              </span>
                              <span>Pierce {stats.pierce}</span>
                            </>
                          )}
                          {stats.explosiveRadius > 0 && (
                            <>
                              <span
                                aria-hidden="true"
                                className="text-[#5C564E]"
                              >
                                ·
                              </span>
                              <span>Blast {stats.explosiveRadius}</span>
                            </>
                          )}
                        </div>
                      </div>

                      <div className="mt-5 flex flex-wrap items-center gap-2">
                        {state.unlocked && (
                          <button
                            type="button"
                            onClick={() => onSelectWeapon(id)}
                            disabled={isEquipped}
                            className={`inline-flex items-center justify-center gap-1.5 rounded px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                              isEquipped
                                ? 'bg-[#2E6B7E]/35 text-[#A9DDE5] cursor-default'
                                : 'border border-[#F2EDE4]/15 bg-[#2A2724] text-[#F2EDE4] hover:border-[#F2EDE4]/35 cursor-pointer'
                            }`}
                          >
                            {isEquipped && <CheckIcon className="h-3.5 w-3.5" />}
                            <span>{isEquipped ? 'Equipped' : 'Equip'}</span>
                          </button>
                        )}

                        <button
                          type="button"
                          disabled={isMax || !canAfford1}
                          onClick={() => onBuyOrUpgradeWeapon(id, 1)}
                          className={`flex-1 rounded px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                            isMax
                              ? 'bg-[#282624] text-[#6BE694] cursor-default'
                              : canAfford1
                                ? 'bg-[#E89020] text-[#161412] hover:bg-[#F3A033] cursor-pointer'
                                : 'bg-[#282624] text-[#7D766D] cursor-not-allowed'
                          }`}
                        >
                          {isMax
                            ? 'Apex Lv 25 Max'
                            : !state.unlocked
                              ? `Unlock (${nextCost.toLocaleString()} Coins)`
                              : `+1 Lv (${nextCost.toLocaleString()} Coins)`}
                        </button>

                        {state.unlocked && !isMax && multi5.steps >= 2 && (
                          <button
                            type="button"
                            disabled={!canAfford5}
                            onClick={() =>
                              onBuyOrUpgradeWeapon(id, multi5.steps)
                            }
                            className={`rounded px-3 py-2 font-mono text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                              canAfford5
                                ? 'border border-[#E89020]/55 bg-[#2C2418] text-[#F5BE49] hover:bg-[#3A2E1D] cursor-pointer'
                                : 'border border-[#F2EDE4]/8 bg-[#23211F] text-[#6E685F] cursor-not-allowed'
                            }`}
                          >
                            +{multi5.steps} ({multi5.totalCost.toLocaleString()})
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ==================== TAB 3: TOOLS & MATERIALS ==================== */}
          {tab === 'tools' && (
            <div className="space-y-5">
              {/* Resource Stockpile Grid */}
              <div>
                <div className="mb-2.5 flex items-center justify-between text-xs text-[#AFA598]">
                  <span className="font-semibold text-[#E5DFD5]">
                    Train Resource Cargo &amp; Foundry Ingots
                  </span>
                  <span>
                    Gather raw resources in Millbrook Forest · Melt &amp; mold
                    at HopeTown Back Foundries
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {RESOURCE_ORDER.map((id) => {
                    const meta = RESOURCE_META[id];
                    return (
                      <div
                        key={id}
                        className="rounded-md border border-[#F2EDE4]/10 bg-[#201E1C] px-4 py-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className="text-xs font-semibold"
                            style={{ color: meta.color }}
                          >
                            {meta.name}
                          </span>
                          <span className="text-[10px] uppercase text-[#8E867B]">
                            {meta.category}
                          </span>
                        </div>
                        <div className="mt-1 font-mono text-2xl font-bold text-[#F6F2EA] tabular-nums">
                          {hud.resources[id] ?? 0}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Axe & Pickaxe Crafting Cards */}
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {/* Forestry Axe */}
                <div className="flex flex-col justify-between rounded-md border border-[#F2EDE4]/12 bg-[#201E1C] p-5">
                  <div>
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="font-display text-2xl font-bold text-[#F6F2EA]">
                        Forestry Axe
                      </h3>
                      <span className="font-mono text-xs text-[#F5BE49] tabular-nums">
                        Lv {hud.tools.axeLevel} / {AXE_TIERS.length}
                      </span>
                    </div>

                    {hud.tools.axeLevel > 0 ? (
                      <p className="mt-2 text-sm text-[#DFD8CC]">
                        Equipped:{' '}
                        <strong className="text-[#D49B57]">
                          {AXE_TIERS[hud.tools.axeLevel - 1].name}
                        </strong>{' '}
                        (+{AXE_TIERS[hud.tools.axeLevel - 1].woodYield}{' '}
                        Wood/tree · Key 6 in Forest)
                      </p>
                    ) : (
                      <p className="mt-2 text-sm text-[#F5BE49]">
                        Collect all 6 town notes, then enter Millbrook Forest
                        (1,560 m) to pull the Woodsman&apos;s Axe from the mossy
                        stump.
                      </p>
                    )}

                    {nextAxeDef && hud.tools.axeLevel > 0 && (
                      <div className="mt-3 rounded border border-[#F2EDE4]/10 bg-[#171514] p-3.5 text-xs">
                        <div className="font-semibold text-[#F6F2EA]">
                          Next Upgrade: Lv {nextAxeDef.level} {nextAxeDef.name}
                        </div>
                        <p className="mt-1 text-[#AFA598]">
                          {nextAxeDef.description}
                        </p>
                        <div className="mt-2 font-mono text-[#F5BE49]">
                          Cost:{' '}
                          {formatResourceCost(
                            nextAxeDef.cost,
                            nextAxeDef.coinCost
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={
                      hud.tools.axeLevel === 0 ||
                      !nextAxeDef ||
                      hud.coins < nextAxeDef.coinCost ||
                      !hasResources(hud.resources, nextAxeDef.cost)
                    }
                    onClick={() => onCraftOrUpgradeTool('axe')}
                    className={`mt-4 w-full rounded px-4 py-2.5 text-xs font-bold transition-colors whitespace-nowrap ${
                      hud.tools.axeLevel === 0
                        ? 'bg-[#282624] text-[#8E867B] cursor-not-allowed'
                        : !nextAxeDef
                          ? 'bg-[#282624] text-[#6BE694] cursor-default'
                          : hud.coins >= nextAxeDef.coinCost &&
                              hasResources(hud.resources, nextAxeDef.cost)
                            ? 'bg-[#E89020] text-[#161412] hover:bg-[#F3A033] cursor-pointer'
                            : 'bg-[#282624] text-[#7D766D] cursor-not-allowed'
                    }`}
                  >
                    {hud.tools.axeLevel === 0
                      ? 'Find Woodsman Axe in Millbrook Forest'
                      : !nextAxeDef
                        ? 'Max Axe Tier Forged'
                        : `Craft Lv ${nextAxeDef.level} ${nextAxeDef.name}`}
                  </button>
                </div>

                {/* Quarry Pickaxe */}
                <div className="flex flex-col justify-between rounded-md border border-[#F2EDE4]/12 bg-[#201E1C] p-5">
                  <div>
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="font-display text-2xl font-bold text-[#F6F2EA]">
                        Quarry Pickaxe
                      </h3>
                      <span className="font-mono text-xs text-[#F5BE49] tabular-nums">
                        Lv {hud.tools.pickaxeLevel} / {PICKAXE_TIERS.length}
                      </span>
                    </div>

                    {hud.tools.pickaxeLevel > 0 ? (
                      <p className="mt-2 text-sm text-[#DFD8CC]">
                        Equipped:{' '}
                        <strong className="text-[#9BE0F5]">
                          {PICKAXE_TIERS[hud.tools.pickaxeLevel - 1].name}
                        </strong>{' '}
                        (Key 7 in Forest ·{' '}
                        {PICKAXE_TIERS[hud.tools.pickaxeLevel - 1].canMineGold
                          ? 'Stone, Iron & Gold'
                          : 'Stone & Iron'}
                        )
                      </p>
                    ) : (
                      <p className="mt-2 text-sm text-[#CFC6B8]">
                        Chop 12 Wood in Millbrook Forest to craft your starter
                        Wooden Pickaxe and start quarrying Stone &amp; Iron Ore.
                      </p>
                    )}

                    {nextPickaxeDef && (
                      <div className="mt-3 rounded border border-[#F2EDE4]/10 bg-[#171514] p-3.5 text-xs">
                        <div className="font-semibold text-[#F6F2EA]">
                          {hud.tools.pickaxeLevel === 0
                            ? 'Craft Starter Tool: '
                            : 'Next Upgrade: '}
                          Lv {nextPickaxeDef.level} {nextPickaxeDef.name}
                        </div>
                        <p className="mt-1 text-[#AFA598]">
                          {nextPickaxeDef.description}
                        </p>
                        <div className="mt-2 font-mono text-[#F5BE49]">
                          Cost:{' '}
                          {formatResourceCost(
                            nextPickaxeDef.cost,
                            nextPickaxeDef.coinCost
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={
                      !nextPickaxeDef ||
                      hud.coins < nextPickaxeDef.coinCost ||
                      !hasResources(hud.resources, nextPickaxeDef.cost)
                    }
                    onClick={() => onCraftOrUpgradeTool('pickaxe')}
                    className={`mt-4 w-full rounded px-4 py-2.5 text-xs font-bold transition-colors whitespace-nowrap ${
                      !nextPickaxeDef
                        ? 'bg-[#282624] text-[#6BE694] cursor-default'
                        : hud.coins >= nextPickaxeDef.coinCost &&
                            hasResources(hud.resources, nextPickaxeDef.cost)
                          ? 'bg-[#E89020] text-[#161412] hover:bg-[#F3A033] cursor-pointer'
                          : 'bg-[#282624] text-[#7D766D] cursor-not-allowed'
                    }`}
                  >
                    {!nextPickaxeDef
                      ? 'Max Pickaxe Tier Forged'
                      : hud.tools.pickaxeLevel === 0
                        ? `Craft ${nextPickaxeDef.name}`
                        : `Craft Lv ${nextPickaxeDef.level} ${nextPickaxeDef.name}`}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
