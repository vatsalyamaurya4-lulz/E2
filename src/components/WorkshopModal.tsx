import { useState } from 'react';
import {
  CheckIcon,
  CloseIcon,
  CrosshairIcon,
  ShieldIcon,
  WrenchIcon,
} from './Icons';
import {
  getMaxTrainUpgradeLevel,
  getWeaponStats,
  LOCOMOTIVES,
  TRAIN_UPGRADE_ORDER,
  TRAIN_UPGRADES,
  WEAPON_ORDER,
  WEAPONS,
} from '../game/catalog';
import type { HudSnapshot, TrainUpgradeId, WeaponId } from '../game/types';

interface WorkshopModalProps {
  hud: HudSnapshot;
  onClose: () => void;
  onSelectWeapon: (id: WeaponId) => void;
  onBuyOrUpgradeWeapon: (id: WeaponId) => void;
  onBuyTrainUpgrade: (id: TrainUpgradeId) => void;
  onRepairTrain: () => void;
}

export function WorkshopModal({
  hud,
  onClose,
  onSelectWeapon,
  onBuyOrUpgradeWeapon,
  onBuyTrainUpgrade,
  onRepairTrain,
}: WorkshopModalProps) {
  const [tab, setTab] = useState<'weapons' | 'train'>('train');
  const activeLoco = LOCOMOTIVES[hud.locomotiveId];
  const canRepair = hud.repairCost > 0 && hud.coins >= hud.repairCost;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#0D0C0B]/80 p-4 md:p-8 backdrop-blur-xs">
      <div className="flex max-h-[88vh] w-full max-w-5xl flex-col overflow-hidden rounded-lg border border-[#F2EDE4]/14 bg-[#1B1918] text-[#F2EDE4] shadow-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#F2EDE4]/10 px-6 py-5">
          <div>
            <h2 className="font-display text-3xl font-bold tracking-tight text-[#F6F2EA]">
              Armory &amp; {activeLoco.shortName} Dreadnought Workshop
            </h2>
            <p className="mt-0.5 text-sm text-[#AFA598]">
              Bolt 9 heavy weapon &amp; armor systems onto your {activeLoco.name} (Max
              Upgrade Tier: Lv {hud.maxTrainUpgradeLevel}) or upgrade personal firearms.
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
          <div className="flex items-center gap-1 rounded-md bg-[#242220] p-1">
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
              <span>Train Upgrades (9)</span>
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
              <span>Personal Weapons</span>
            </button>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-sm text-[#CFC6B8]">
              <span>{activeLoco.shortName} Hull</span>
              <span className="ml-2 font-mono font-semibold text-[#F2EDE4] tabular-nums">
                {hud.hp} / {hud.maxHp}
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
                  : `Repair Hull (${hud.repairCost} Coins)`}
              </span>
            </button>
          </div>
        </div>

        {/* Scrollable Content Body */}
        <div className="workshop-scroll flex-1 overflow-y-auto p-6">
          {tab === 'weapons' ? (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {WEAPON_ORDER.map((id) => {
                const def = WEAPONS[id];
                const state = hud.weapons[id];
                const stats = getWeaponStats(
                  id,
                  state.level,
                  hud.crew.ordnanceAboard
                );
                const isEquipped = hud.activeWeapon === id;
                const isMax = state.unlocked && state.level >= 4;
                const nextCost = !state.unlocked
                  ? def.unlockCost
                  : isMax
                    ? 0
                    : def.upgradeCosts[state.level - 1];
                const canAfford = hud.coins >= nextCost;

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
                        <span className="font-mono text-xs text-[#C7BEB0] tabular-nums">
                          {state.unlocked ? `Level ${state.level} / 4` : 'Locked'}
                        </span>
                      </div>

                      <p className="mt-1.5 text-sm leading-relaxed text-[#B6ADA0]">
                        {def.description}
                      </p>

                      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-[#F2EDE4]/8 pt-3 font-mono text-xs text-[#D6CEC2] tabular-nums">
                        <span>
                          DMG {stats.damage}
                          {stats.pellets > 1 ? `x${stats.pellets}` : ''}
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
                            <span aria-hidden="true" className="text-[#5C564E]">
                              ·
                            </span>
                            <span>Pierce {stats.pierce}</span>
                          </>
                        )}
                        {stats.explosiveRadius > 0 && (
                          <>
                            <span aria-hidden="true" className="text-[#5C564E]">
                              ·
                            </span>
                            <span>Blast {stats.explosiveRadius}</span>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="mt-5 flex items-center gap-2.5">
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
                        disabled={isMax || !canAfford}
                        onClick={() => onBuyOrUpgradeWeapon(id)}
                        className={`flex-1 rounded px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                          isMax
                            ? 'bg-[#282624] text-[#8E867B] cursor-default'
                            : canAfford
                              ? 'bg-[#E89020] text-[#161412] hover:bg-[#F3A033] cursor-pointer'
                              : 'bg-[#282624] text-[#7D766D] cursor-not-allowed'
                        }`}
                      >
                        {isMax
                          ? 'Max Level'
                          : !state.unlocked
                            ? `Unlock (${nextCost} Coins)`
                            : `Upgrade Lv ${state.level + 1} (${nextCost} Coins)`}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="space-y-4">
              {activeLoco.extraUpgradeLevels > 0 ? (
                <div className="rounded-md border border-[#6BE694]/30 bg-[#1A241E] px-4 py-3 text-xs text-[#C7F5D6]">
                  <strong>{activeLoco.name} Bonus Active:</strong> All 9 train
                  upgrades can be pushed to{' '}
                  <strong className="font-mono text-[#F5BE49]">Level 5</strong>{' '}
                  (+1 extra level over the default E2).
                </div>
              ) : (
                <div className="rounded-md border border-[#F2EDE4]/10 bg-[#201E1C] px-4 py-3 text-xs text-[#BDB4A6]">
                  Running stock <strong className="text-[#F2EDE4]">LB&amp;SCR E2</strong>{' '}
                  (Max Lv 4 upgrades). Visit the{' '}
                  <strong className="text-[#9AC6FF]">Grand Iron Trainyard (4,960 m)</strong>{' '}
                  to buy the E1, Caledonian 812 Class, or GWR Pannier Tank and unlock{' '}
                  <strong className="text-[#F5BE49]">Level 5</strong> dreadnought tiers.
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                {TRAIN_UPGRADE_ORDER.map((id) => {
                  const def = TRAIN_UPGRADES[id];
                  const level = hud.upgrades[id];
                  const maxLvl = getMaxTrainUpgradeLevel(id, hud.locomotiveId);
                  const isMax = level >= maxLvl;
                  const cost = isMax ? 0 : def.costs[level];
                  const canAfford = hud.coins >= cost;

                  return (
                    <div
                      key={id}
                      className="flex flex-col justify-between rounded-md border border-[#F2EDE4]/10 bg-[#201E1C] p-4"
                    >
                      <div>
                        <div className="flex items-baseline justify-between gap-2">
                          <h3 className="font-display text-xl font-bold text-[#F6F2EA]">
                            {def.name}
                          </h3>
                          <span className="font-mono text-xs text-[#C7BEB0] tabular-nums shrink-0">
                            Lv {level} / {maxLvl}
                          </span>
                        </div>

                        {/* Segmented level progress bar */}
                        <div className="mt-2.5 flex gap-1.5">
                          {Array.from({ length: maxLvl }).map((_, idx) => (
                            <div
                              key={idx}
                              className={`h-1.5 flex-1 rounded-xs ${
                                idx < level
                                  ? idx === 4
                                    ? 'bg-[#6BE694]'
                                    : 'bg-[#E89020]'
                                  : 'bg-[#33302C]'
                              }`}
                            />
                          ))}
                        </div>

                        <p className="mt-2.5 text-xs leading-relaxed text-[#B6ADA0]">
                          {def.description}
                        </p>

                        <div className="mt-3 border-t border-[#F2EDE4]/8 pt-2.5 text-xs font-medium text-[#D9D1C5]">
                          {def.effectSummary(level)}
                        </div>
                      </div>

                      <div className="mt-4">
                        <button
                          type="button"
                          disabled={isMax || !canAfford}
                          onClick={() => onBuyTrainUpgrade(id)}
                          className={`w-full rounded px-3.5 py-2.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                            isMax
                              ? 'bg-[#282624] text-[#8E867B] cursor-default'
                              : canAfford
                                ? 'bg-[#E89020] text-[#161412] hover:bg-[#F3A033] cursor-pointer'
                                : 'bg-[#282624] text-[#7D766D] cursor-not-allowed'
                          }`}
                        >
                          {isMax
                            ? 'Max Tier Installed'
                            : level === 0
                              ? `Install (${cost.toLocaleString()} Coins)`
                              : `Upgrade Lv ${level + 1} (${cost.toLocaleString()} Coins)`}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
