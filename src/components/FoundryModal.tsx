import { useState } from 'react';
import {
  AXE_TIERS,
  FOUNDRY_BUILD_TIERS,
  FOUNDRY_RECIPES,
  formatResourceCost,
  hasResources,
  MOLD_PRODUCTS,
  PICKAXE_TIERS,
  RESOURCE_META,
  RESOURCE_ORDER,
} from '../game/crafting';
import type {
  FoundryRecipeId,
  HudSnapshot,
  MoldProductId,
} from '../game/types';
import {
  CheckIcon,
  CloseIcon,
  FlameIcon,
  PackageIcon,
  ShieldIcon,
  WrenchIcon,
} from './Icons';

interface FoundryModalProps {
  hud: HudSnapshot;
  onClose: () => void;
  onBuildOrUpgradeFoundry: (padIndex: number) => void;
  onStartFoundrySmelt: (padIndex: number, recipeId: FoundryRecipeId) => void;
  onCollectFoundryOutput: (padIndex: number) => void;
  onMoldProduct: (productId: MoldProductId) => void;
  onCraftOrUpgradeTool: (tool: 'axe' | 'pickaxe') => void;
}

export function FoundryModal({
  hud,
  onClose,
  onBuildOrUpgradeFoundry,
  onStartFoundrySmelt,
  onCollectFoundryOutput,
  onMoldProduct,
  onCraftOrUpgradeTool,
}: FoundryModalProps) {
  const [tab, setTab] = useState<'smelt' | 'mold' | 'tools'>('smelt');

  const builtCount = hud.foundries.filter((f) => f.built).length;
  const readyCount = hud.foundries.filter((f) => f.readyOutput !== null).length;

  const nextAxeDef =
    hud.tools.axeLevel < AXE_TIERS.length
      ? AXE_TIERS[hud.tools.axeLevel]
      : null;
  const nextPickaxeDef =
    hud.tools.pickaxeLevel < PICKAXE_TIERS.length
      ? PICKAXE_TIERS[hud.tools.pickaxeLevel]
      : null;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#0D0C0B]/84 p-4 md:p-8 backdrop-blur-xs">
      <div className="flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-lg border border-[#F2EDE4]/14 bg-[#1A1715] text-[#F2EDE4] shadow-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#F2EDE4]/10 px-6 py-5">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#AFA598]">
              <FlameIcon className="h-3.5 w-3.5 text-[#FF8A3D]" />
              <span>HopeTown Back Foundry District</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono text-[#F5BE49] tabular-nums">
                {builtCount} / 4 Foundries Built
              </span>
              {readyCount > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-semibold text-[#6BE694]">
                    {readyCount} Ready to Collect
                  </span>
                </>
              )}
            </div>
            <h2 className="mt-1 font-display text-3xl font-bold tracking-tight text-[#F6F2EA]">
              Ore Smelting &amp; Dreadnought Molding Works
            </h2>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-right">
              <div className="text-xs text-[#AFA598]">Brass Coins</div>
              <div className="font-mono text-2xl font-bold text-[#F5BE49] tabular-nums">
                {hud.coins.toLocaleString()}
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-2 rounded-md bg-[#E89020] px-4 py-2.5 text-sm font-semibold text-[#161412] transition-colors hover:bg-[#F3A033] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Return</span>
              <CloseIcon className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Live Resource Strip */}
        <div className="border-b border-[#F2EDE4]/8 bg-[#151311] px-6 py-3">
          <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
            {RESOURCE_ORDER.map((id) => {
              const meta = RESOURCE_META[id];
              const qty = hud.resources[id] ?? 0;
              return (
                <div
                  key={id}
                  className="rounded border border-[#F2EDE4]/8 bg-[#1E1B19] px-2.5 py-1.5"
                >
                  <div
                    className="truncate text-[11px] font-medium"
                    style={{ color: meta.color }}
                  >
                    {meta.shortName}
                  </div>
                  <div className="font-mono text-sm font-bold text-[#F6F2EA] tabular-nums">
                    {qty}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#F2EDE4]/8 bg-[#171513] px-6 py-3">
          <div className="flex items-center gap-1 rounded-md bg-[#24211E] p-1">
            <button
              type="button"
              onClick={() => setTab('smelt')}
              className={`inline-flex items-center gap-2 rounded px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                tab === 'smelt'
                  ? 'bg-[#C85A24] text-[#FFF8F2]'
                  : 'text-[#BDB4A6] hover:text-[#F2EDE4]'
              }`}
            >
              <FlameIcon className="h-4 w-4" />
              <span>Smelting Foundries (4)</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('mold')}
              className={`inline-flex items-center gap-2 rounded px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                tab === 'mold'
                  ? 'bg-[#C85A24] text-[#FFF8F2]'
                  : 'text-[#BDB4A6] hover:text-[#F2EDE4]'
              }`}
            >
              <ShieldIcon className="h-4 w-4" />
              <span>Molding Anvil</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('tools')}
              className={`inline-flex items-center gap-2 rounded px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                tab === 'tools'
                  ? 'bg-[#C85A24] text-[#FFF8F2]'
                  : 'text-[#BDB4A6] hover:text-[#F2EDE4]'
              }`}
            >
              <WrenchIcon className="h-4 w-4" />
              <span>Tool Forge</span>
            </button>
          </div>

          <div className="text-xs text-[#AFA598]">
            Foundries continue smelting even while you drive the locomotive.
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="workshop-scroll flex-1 overflow-y-auto p-6">
          {/* ==================== TAB 1: 4 FOUNDRY PADS ==================== */}
          {tab === 'smelt' && (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {hud.foundries.map((pad) => {
                const currentTierDef =
                  pad.tier > 0 ? FOUNDRY_BUILD_TIERS[pad.tier - 1] : null;
                const nextTierDef =
                  pad.tier < FOUNDRY_BUILD_TIERS.length
                    ? FOUNDRY_BUILD_TIERS[pad.tier]
                    : null;
                const canBuildNext =
                  nextTierDef !== null &&
                  hud.coins >= nextTierDef.coinCost &&
                  hasResources(hud.resources, nextTierDef.cost);

                const activeRecipeDef = pad.activeRecipe
                  ? FOUNDRY_RECIPES.find((r) => r.id === pad.activeRecipe) ??
                    null
                  : null;
                const readyRecipeDef = pad.readyOutput
                  ? FOUNDRY_RECIPES.find((r) => r.id === pad.readyOutput) ??
                    null
                  : null;
                const smeltPct =
                  pad.activeRecipe && pad.duration > 0
                    ? Math.min(100, (pad.progress / pad.duration) * 100)
                    : 0;
                const secsLeft =
                  pad.activeRecipe && pad.duration > 0
                    ? Math.max(0, Math.ceil(pad.duration - pad.progress))
                    : 0;

                return (
                  <div
                    key={pad.padIndex}
                    className={`flex flex-col justify-between rounded-md border p-5 ${
                      pad.readyOutput
                        ? 'border-[#6BE694]/55 bg-[#1B241D]'
                        : pad.activeRecipe
                          ? 'border-[#FF8A3D]/55 bg-[#241C16]'
                          : pad.built
                            ? 'border-[#F2EDE4]/14 bg-[#201D1B]'
                            : 'border-dashed border-[#F2EDE4]/18 bg-[#1A1816]'
                    }`}
                  >
                    <div>
                      {/* Pad Header */}
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="text-xs font-mono text-[#AFA598]">
                            Foundry Pad #{pad.padIndex + 1}
                            {currentTierDef
                              ? ` · Tier ${pad.tier} (${currentTierDef.speedMult}x Speed)`
                              : ' · Unbuilt Foundation'}
                          </div>
                          <h3 className="mt-0.5 font-display text-2xl font-bold text-[#F6F2EA]">
                            {currentTierDef
                              ? currentTierDef.name
                              : 'Empty Stone Pad'}
                          </h3>
                        </div>

                        {nextTierDef && (
                          <button
                            type="button"
                            disabled={!canBuildNext}
                            onClick={() => onBuildOrUpgradeFoundry(pad.padIndex)}
                            className={`rounded px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                              canBuildNext
                                ? 'bg-[#E89020] text-[#161412] hover:bg-[#F3A033] cursor-pointer'
                                : 'bg-[#292623] text-[#7D766D] cursor-not-allowed'
                            }`}
                          >
                            {pad.built
                              ? `Upgrade T${nextTierDef.tier}`
                              : 'Build Foundry'}
                          </button>
                        )}
                      </div>

                      {nextTierDef && (
                        <div className="mt-2 rounded border border-[#F2EDE4]/8 bg-[#161412] px-3 py-2 text-xs text-[#CFC6B8]">
                          <span className="font-semibold text-[#F5BE49]">
                            {pad.built
                              ? `Next Tier (${nextTierDef.name}): `
                              : 'Build Cost: '}
                          </span>
                          <span>
                            {formatResourceCost(
                              nextTierDef.cost,
                              nextTierDef.coinCost
                            )}
                          </span>
                        </div>
                      )}

                      {/* Unbuilt Info */}
                      {!pad.built && (
                        <p className="mt-3 text-xs leading-relaxed text-[#AFA598]">
                          Construct a smelting foundry behind HopeTown to melt
                          raw Millbrook Iron &amp; Gold Ore into tempered bars
                          and Dreadnought Cores.
                        </p>
                      )}

                      {/* Ready Output Banner */}
                      {pad.built && readyRecipeDef && (
                        <div className="mt-4 rounded-md border border-[#6BE694]/45 bg-[#17241A] p-4">
                          <div className="flex items-center justify-between gap-3">
                            <div>
                              <div className="text-xs font-semibold text-[#6BE694]">
                                Molten Pour Complete
                              </div>
                              <div className="mt-0.5 font-display text-xl font-bold text-[#F6F2EA]">
                                +{pad.readyCount}{' '}
                                {
                                  RESOURCE_META[readyRecipeDef.outputResource]
                                    .name
                                }
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                onCollectFoundryOutput(pad.padIndex)
                              }
                              className="inline-flex items-center gap-1.5 rounded bg-[#6BE694] px-4 py-2 text-xs font-bold text-[#101C14] transition-colors hover:bg-[#82F0A6] whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              <CheckIcon className="h-3.5 w-3.5" />
                              <span>Collect Bars</span>
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Active Smelting Progress */}
                      {pad.built && activeRecipeDef && (
                        <div className="mt-4 rounded-md border border-[#FF8A3D]/35 bg-[#2A1D15] p-4">
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="font-semibold text-[#FFB26B]">
                              Smelting {activeRecipeDef.name}
                            </span>
                            <span className="font-mono font-bold text-[#F6F2EA] tabular-nums">
                              {secsLeft}s left
                            </span>
                          </div>
                          <div className="mt-2 h-2.5 w-full overflow-hidden rounded-sm bg-[#1A130E]">
                            <div
                              className="h-full bg-[#FF8A3D] transition-all duration-150"
                              style={{ width: `${smeltPct}%` }}
                            />
                          </div>
                        </div>
                      )}

                      {/* Recipe Picker when Idle */}
                      {pad.built && !pad.activeRecipe && !pad.readyOutput && (
                        <div className="mt-4 space-y-2">
                          <div className="text-xs font-semibold text-[#CFC6B8]">
                            Load Ore Batch to Melt:
                          </div>
                          {FOUNDRY_RECIPES.map((recipe) => {
                            const tierLocked =
                              pad.tier < recipe.minFoundryTier;
                            const affordable =
                              !tierLocked &&
                              hasResources(hud.resources, recipe.inputs);
                            const outMeta =
                              RESOURCE_META[recipe.outputResource];
                            return (
                              <div
                                key={recipe.id}
                                className="flex items-center justify-between gap-3 rounded border border-[#F2EDE4]/10 bg-[#181614] px-3 py-2"
                              >
                                <div className="min-w-0">
                                  <div className="flex items-center gap-2 text-xs font-semibold text-[#F6F2EA]">
                                    <span style={{ color: outMeta.color }}>
                                      +{recipe.outputAmount} {outMeta.shortName}
                                    </span>
                                    <span
                                      aria-hidden="true"
                                      className="text-[#5C564E]"
                                    >
                                      ·
                                    </span>
                                    <span className="font-mono text-[#AFA598] tabular-nums">
                                      {Math.max(
                                        2,
                                        Math.round(
                                          recipe.durationSec /
                                            (currentTierDef?.speedMult ?? 1)
                                        )
                                      )}
                                      s
                                    </span>
                                  </div>
                                  <div className="mt-0.5 text-[11px] text-[#A49B8E]">
                                    {formatResourceCost(recipe.inputs)}
                                  </div>
                                </div>

                                <button
                                  type="button"
                                  disabled={!affordable}
                                  onClick={() =>
                                    onStartFoundrySmelt(pad.padIndex, recipe.id)
                                  }
                                  className={`rounded px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                                    tierLocked
                                      ? 'bg-[#262320] text-[#8E867B] cursor-not-allowed'
                                      : affordable
                                        ? 'bg-[#D96B27] text-[#FFF8F2] hover:bg-[#EA7B35] cursor-pointer'
                                        : 'bg-[#262320] text-[#7D766D] cursor-not-allowed'
                                  }`}
                                >
                                  {tierLocked
                                    ? `Needs T${recipe.minFoundryTier}`
                                    : 'Melt Ore'}
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* ==================== TAB 2: MOLDING ANVIL ==================== */}
          {tab === 'mold' && (
            <div className="space-y-4">
              <div className="rounded-md border border-[#F2EDE4]/10 bg-[#211E1B] px-4 py-3 text-xs text-[#CFC6B8]">
                Pour melted Iron Ingots, Tempered Steel Plates, Gold Alloy, and
                Dreadnought Cores into heavy railway molds for permanent
                locomotive buffs or royal bullion payouts.
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {MOLD_PRODUCTS.map((prod) => {
                  const currentStacks =
                    prod.id === 'armor_plate'
                      ? hud.forgedBuffs.armorPlates
                      : prod.id === 'forged_barrel'
                        ? hud.forgedBuffs.forgedBarrels
                        : prod.id === 'overclock_core'
                          ? hud.forgedBuffs.overclockCores
                          : 0;
                  const isMax =
                    prod.maxStacks !== null && currentStacks >= prod.maxStacks;
                  const canAfford =
                    !isMax &&
                    hud.coins >= prod.coinCost &&
                    hasResources(hud.resources, prod.inputs);

                  return (
                    <div
                      key={prod.id}
                      className="flex flex-col justify-between rounded-md border border-[#F2EDE4]/12 bg-[#201D1B] p-5"
                    >
                      <div>
                        <div className="flex items-baseline justify-between gap-3">
                          <h3 className="font-display text-2xl font-bold text-[#F6F2EA]">
                            {prod.name}
                          </h3>
                          {prod.maxStacks !== null && (
                            <span className="font-mono text-xs text-[#F5BE49] tabular-nums shrink-0">
                              {currentStacks} / {prod.maxStacks}
                            </span>
                          )}
                        </div>

                        <div className="mt-2 text-xs font-semibold text-[#6BE694]">
                          {prod.effectText}
                        </div>

                        <p className="mt-2 text-xs leading-relaxed text-[#B6ADA0]">
                          {prod.description}
                        </p>

                        <div className="mt-3 border-t border-[#F2EDE4]/8 pt-2.5 text-xs text-[#DDD5C9]">
                          <span className="text-[#AFA598]">Cost: </span>
                          <span className="font-mono font-semibold text-[#F5BE49]">
                            {formatResourceCost(prod.inputs, prod.coinCost)}
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => onMoldProduct(prod.id)}
                        className={`mt-4 inline-flex w-full items-center justify-center gap-2 rounded px-4 py-2.5 text-xs font-bold transition-colors whitespace-nowrap ${
                          isMax
                            ? 'bg-[#282624] text-[#6BE694] cursor-default'
                            : canAfford
                              ? 'bg-[#E89020] text-[#161412] hover:bg-[#F3A033] cursor-pointer'
                              : 'bg-[#282624] text-[#7D766D] cursor-not-allowed'
                        }`}
                      >
                        <PackageIcon className="h-3.5 w-3.5" />
                        <span>
                          {isMax ? 'Max Forged Stacks' : 'Cast & Mold Now'}
                        </span>
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ==================== TAB 3: TOOL FORGE ==================== */}
          {tab === 'tools' && (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {/* AXE CARD */}
              <div className="flex flex-col justify-between rounded-md border border-[#F2EDE4]/12 bg-[#201D1B] p-5">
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
                    <div className="mt-2 text-sm font-semibold text-[#D49B57]">
                      Equipped: {AXE_TIERS[hud.tools.axeLevel - 1].name} (+
                      {AXE_TIERS[hud.tools.axeLevel - 1].woodYield} Wood/tree)
                    </div>
                  ) : (
                    <div className="mt-2 text-sm font-semibold text-[#F5BE49]">
                      Not Found Yet — Claim in Millbrook Forest Stump
                    </div>
                  )}

                  {nextAxeDef && hud.tools.axeLevel > 0 && (
                    <div className="mt-3 rounded border border-[#F2EDE4]/10 bg-[#171513] p-3 text-xs">
                      <div className="font-semibold text-[#F6F2EA]">
                        Next: Lv {nextAxeDef.level} {nextAxeDef.name}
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
                    ? 'Find Woodsman Axe in Millbrook Forest First'
                    : !nextAxeDef
                      ? 'Max Tier Cleaver Forged'
                      : `Forge Lv ${nextAxeDef.level} ${nextAxeDef.name}`}
                </button>
              </div>

              {/* PICKAXE CARD */}
              <div className="flex flex-col justify-between rounded-md border border-[#F2EDE4]/12 bg-[#201D1B] p-5">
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
                    <div className="mt-2 text-sm font-semibold text-[#9BE0F5]">
                      Equipped: {PICKAXE_TIERS[hud.tools.pickaxeLevel - 1].name}{' '}
                      (
                      {PICKAXE_TIERS[hud.tools.pickaxeLevel - 1].canMineGold
                        ? 'Mines Stone, Iron & Gold'
                        : 'Mines Stone & Iron'}
                      )
                    </div>
                  ) : (
                    <div className="mt-2 text-sm font-semibold text-[#F5BE49]">
                      Not Crafted — Craft Lv 1 Wooden Pickaxe (12 Wood)
                    </div>
                  )}

                  {nextPickaxeDef && (
                    <div className="mt-3 rounded border border-[#F2EDE4]/10 bg-[#171513] p-3 text-xs">
                      <div className="font-semibold text-[#F6F2EA]">
                        Next: Lv {nextPickaxeDef.level} {nextPickaxeDef.name}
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
                    ? 'Max Tier Drill-Pick Forged'
                    : hud.tools.pickaxeLevel === 0
                      ? `Craft ${nextPickaxeDef.name}`
                      : `Forge Lv ${nextPickaxeDef.level} ${nextPickaxeDef.name}`}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
