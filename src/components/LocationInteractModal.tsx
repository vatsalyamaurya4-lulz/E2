import {
  getWarehouseRestockRemaining,
  isWarehouseStocked,
  LOCATION_ORDER,
  LOCATIONS,
} from '../game/catalog';
import type { HudSnapshot } from '../game/types';
import {
  CheckIcon,
  CloseIcon,
  FlameIcon,
  LockIcon,
  MapIcon,
  PackageIcon,
  UserIcon,
  WrenchIcon,
} from './Icons';

interface LocationInteractModalProps {
  hud: HudSnapshot;
  onClose: () => void;
  onRecruitSurvivor: () => void;
  onRecruitPillager: () => void;
  onRaidWarehouse: () => void;
  onMechanicRepair: () => void;
  onMechanicSteamTune: () => void;
  onOpenMap: () => void;
  onOpenWorkshop: () => void;
}

export function LocationInteractModal({
  hud,
  onClose,
  onRecruitSurvivor,
  onRecruitPillager,
  onRaidWarehouse,
  onMechanicRepair,
  onMechanicSteamTune,
  onOpenMap,
  onOpenWorkshop,
}: LocationInteractModalProps) {
  if (!hud.nearbyLocationId) return null;

  const loc = LOCATIONS[hud.nearbyLocationId];
  const stockedWarehouses = LOCATION_ORDER.filter(
    (id) =>
      LOCATIONS[id].kind === 'warehouse' &&
      isWarehouseStocked(id, hud.warehouses, hud.wave)
  );

  const isWarehouse = loc.kind === 'warehouse';
  const currentStocked = isWarehouse
    ? isWarehouseStocked(loc.id, hud.warehouses, hud.wave)
    : false;
  const restockWavesLeft = isWarehouse
    ? getWarehouseRestockRemaining(loc.id, hud.warehouses, hud.wave)
    : 0;
  const waveLootBonus = Math.max(0, hud.wave - 1) * 18;

  const discountedRepairCost =
    hud.repairCost > 0 ? Math.max(6, Math.ceil(hud.repairCost * 0.5)) : 0;
  const canDiscountRepair =
    discountedRepairCost > 0 && hud.coins >= discountedRepairCost;
  const steamTuneReady = hud.mechanicTuneUsedWave !== hud.wave;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#0D0C0B]/80 p-4 md:p-6 backdrop-blur-xs">
      <div className="w-full max-w-2xl overflow-hidden rounded-lg border border-[#F2EDE4]/14 bg-[#1B1918] text-[#F2EDE4] shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#F2EDE4]/10 px-6 py-5">
          <div>
            <div className="flex items-center gap-2 text-xs text-[#AFA598]">
              <span>
                {loc.name} ({loc.distanceMeters} m)
              </span>
              <span aria-hidden="true">·</span>
              <span>{isWarehouse ? loc.subtitle : loc.npcRole}</span>
            </div>
            <h2 className="mt-1 font-display text-3xl font-bold text-[#F6F2EA]">
              {isWarehouse ? loc.name : loc.npcName}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#F2EDE4]/15 bg-[#242220] px-3.5 py-2 text-xs font-semibold text-[#E5DFD5] transition-colors hover:border-[#E89020]/50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Leave</span>
            <CloseIcon className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Body */}
        <div className="space-y-5 p-6">
          {/* SURVIVOR — ASHFORD SIGNAL BOX (320m) */}
          {loc.npcId === 'survivor' && (
            <>
              <div className="rounded-md border border-[#F2EDE4]/10 bg-[#201E1C] p-5">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#6BE694]">
                  <UserIcon className="h-4 w-4" />
                  <span>
                    {hud.crew.survivorAboard
                      ? 'Eli Vance · Riding in E2 Cab'
                      : 'Eli Vance · Stranded Rail Surveyor'}
                  </span>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-[#E5DFD5]">
                  {hud.crew.survivorAboard
                    ? hud.crew.pillagerAboard
                      ? `"All 2,450 meters of track are plotted on your chart. Right now ${stockedWarehouses.length} supply warehouse${stockedWarehouses.length === 1 ? ' is' : 's are'} stocked—open the map with M, set a waypoint, and steam straight there."`
                      : `"Your live railway chart is active whenever you press M. Keep pushing east past Ironworks to Rustbelt Switchyard at 980 meters—a lockbreaker named Krag Rusk camps there and can crack open the warehouses."`
                    : `"A working E2 tank engine! I've got the pre-collapse railway survey charts covering all 2,450 meters of this line—every switchyard, repair shed, and locked freight warehouse. Pull me aboard your cab and I'll plot your live position and waypoints."`}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                {!hud.crew.survivorAboard ? (
                  <button
                    type="button"
                    onClick={onRecruitSurvivor}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-md bg-[#E89020] px-5 py-3 text-sm font-semibold text-[#161412] transition-colors hover:bg-[#F3A033] whitespace-nowrap cursor-pointer"
                  >
                    <CheckIcon className="h-4 w-4" />
                    <span>Take Survivor Aboard (Unlock Live Map)</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onOpenMap}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-md bg-[#E89020] px-5 py-3 text-sm font-semibold text-[#161412] transition-colors hover:bg-[#F3A033] whitespace-nowrap cursor-pointer"
                  >
                    <MapIcon className="h-4 w-4" />
                    <span>Open Live Rail Map (M)</span>
                  </button>
                )}
              </div>
            </>
          )}

          {/* PILLAGER — RUSTBELT SWITCHYARD (980m) */}
          {loc.npcId === 'pillager' && (
            <>
              <div className="rounded-md border border-[#F2EDE4]/10 bg-[#201E1C] p-5">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#F5BE49]">
                  <UserIcon className="h-4 w-4" />
                  <span>
                    {hud.crew.pillagerAboard
                      ? 'Krag Rusk · Riding on Footplate'
                      : 'Krag Rusk · Wasteland Pillager'}
                  </span>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-[#E5DFD5]">
                  {hud.crew.pillagerAboard
                    ? stockedWarehouses.length > 0
                      ? `"Got my crowbar and breach charges ready. There ${stockedWarehouses.length === 1 ? 'is' : 'are'} ${stockedWarehouses.length} stocked warehouse${stockedWarehouses.length === 1 ? '' : 's'} along the line—drive us up to their loading docks during intermission and we'll clean 'em out."`
                      : `"We emptied every vault on the corridor for now. Survive a couple more waves and fresh stashes will show up on the chart."`
                    : `"Picking pocket brass off shamblers won't fund boiler armor or heavy flak guns. Take me aboard your footplate and I'll pry open every locked supply warehouse along the tracks—reverse west to Ironworks (680m) or push east toward Old Foundry (1,640m), Cinder Ridge (1,980m), and Blackwater Vault (2,350m)."`}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                {!hud.crew.pillagerAboard ? (
                  <button
                    type="button"
                    onClick={onRecruitPillager}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-md bg-[#E89020] px-5 py-3 text-sm font-semibold text-[#161412] transition-colors hover:bg-[#F3A033] whitespace-nowrap cursor-pointer"
                  >
                    <CheckIcon className="h-4 w-4" />
                    <span>Recruit Pillager (Unlock Warehouse Raids)</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onOpenMap}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-md bg-[#E89020] px-5 py-3 text-sm font-semibold text-[#161412] transition-colors hover:bg-[#F3A033] whitespace-nowrap cursor-pointer"
                  >
                    <MapIcon className="h-4 w-4" />
                    <span>Check Warehouse Positions on Map (M)</span>
                  </button>
                )}
              </div>
            </>
          )}

          {/* MECHANIC — SIGNALMAN'S SHED (1320m) */}
          {loc.npcId === 'mechanic' && (
            <>
              <div className="rounded-md border border-[#F2EDE4]/10 bg-[#201E1C] p-5">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#9BE5FF]">
                  <WrenchIcon className="h-4 w-4" />
                  <span>Hilda Greaves · Railway Mechanic</span>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-[#E5DFD5]">
                  {`"An original Brighton E2—haven't seen side tanks like that since before the collapse. Pull under my gantry during intermissions and I'll patch your hull at half price and top up your steam pressure for free."`}
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="flex flex-col justify-between rounded-md border border-[#F2EDE4]/10 bg-[#201E1C] p-4">
                  <div>
                    <div className="text-sm font-semibold text-[#F6F2EA]">
                      Field Hull Repair (50% Off)
                    </div>
                    <p className="mt-1 text-xs text-[#AFA598]">
                      Restore E2 hull from {hud.hp} to {hud.maxHp} HP at half
                      workshop rates.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={!canDiscountRepair}
                    onClick={onMechanicRepair}
                    className={`mt-4 inline-flex w-full items-center justify-center gap-2 rounded px-4 py-2.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                      hud.repairCost === 0
                        ? 'bg-[#282624] text-[#7D766D] cursor-default'
                        : canDiscountRepair
                          ? 'bg-[#3C9A6E] text-[#111914] hover:bg-[#49B07F] cursor-pointer'
                          : 'bg-[#282624] text-[#8E867B] cursor-not-allowed'
                    }`}
                  >
                    <WrenchIcon className="h-3.5 w-3.5" />
                    <span>
                      {hud.repairCost === 0
                        ? 'Hull Already Full'
                        : `Repair (${discountedRepairCost} Coins)`}
                    </span>
                  </button>
                </div>

                <div className="flex flex-col justify-between rounded-md border border-[#F2EDE4]/10 bg-[#201E1C] p-4">
                  <div>
                    <div className="text-sm font-semibold text-[#F6F2EA]">
                      Free Boiler Tune-Up
                    </div>
                    <p className="mt-1 text-xs text-[#AFA598]">
                      Charges Steam Blast to 100% and patches +25 Hull HP once
                      per wave.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={!steamTuneReady}
                    onClick={onMechanicSteamTune}
                    className={`mt-4 inline-flex w-full items-center justify-center gap-2 rounded px-4 py-2.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                      steamTuneReady
                        ? 'bg-[#2E6B7E] text-[#F4F8F8] hover:bg-[#3A8299] cursor-pointer'
                        : 'bg-[#282624] text-[#7D766D] cursor-default'
                    }`}
                  >
                    <FlameIcon className="h-3.5 w-3.5" />
                    <span>
                      {steamTuneReady
                        ? 'Tune Boiler (Free)'
                        : 'Already Tuned This Wave'}
                    </span>
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={onOpenWorkshop}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-md border border-[#F2EDE4]/15 bg-[#242220] px-4 py-2.5 text-xs font-semibold text-[#F2EDE4] transition-colors hover:border-[#E89020]/50 whitespace-nowrap cursor-pointer"
                >
                  <WrenchIcon className="h-3.5 w-3.5" />
                  <span>Open Full Workshop (B)</span>
                </button>
                {hud.crew.survivorAboard && (
                  <button
                    type="button"
                    onClick={onOpenMap}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-md border border-[#F2EDE4]/15 bg-[#242220] px-4 py-2.5 text-xs font-semibold text-[#F2EDE4] transition-colors hover:border-[#E89020]/50 whitespace-nowrap cursor-pointer"
                  >
                    <MapIcon className="h-3.5 w-3.5" />
                    <span>Open Rail Map (M)</span>
                  </button>
                )}
              </div>
            </>
          )}

          {/* WAREHOUSE RAIDING */}
          {isWarehouse && (
            <>
              {hud.lastRaidSummary ? (
                <div className="rounded-md border border-[#6BE694]/35 bg-[#1C241E] p-5">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#6BE694]">
                    <CheckIcon className="h-4 w-4" />
                    <span>Warehouse Breached &amp; Looted</span>
                  </div>
                  <div className="mt-2 font-mono text-3xl font-bold text-[#F5BE49] tabular-nums">
                    +{hud.lastRaidSummary.coins.toLocaleString()} Coins
                  </div>
                  <p className="mt-1.5 text-sm text-[#D6CEC2]">
                    Krag cracked the shutters at {hud.lastRaidSummary.locationName}{' '}
                    and hauled the bullion crates straight into your E2 tender.
                    {loc.warehouseTier === 3
                      ? ' All unlocked weapon magazines topped off.'
                      : ' Active weapon magazine topped off.'}
                  </p>
                </div>
              ) : (
                <div className="rounded-md border border-[#F2EDE4]/10 bg-[#201E1C] p-5">
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-2 text-xs font-semibold text-[#F5BE49]">
                      <PackageIcon className="h-4 w-4" />
                      <span>Tier {loc.warehouseTier} Supply Vault</span>
                    </div>
                    <span className="font-mono text-xs text-[#C7BEB0] tabular-nums">
                      Haul: {(loc.warehouseLootMin ?? 155) + waveLootBonus} –{' '}
                      {(loc.warehouseLootMax ?? 210) + waveLootBonus} Coins
                    </span>
                  </div>

                  <p className="mt-3 text-sm leading-relaxed text-[#CFC6B8]">
                    {loc.description}
                  </p>

                  {!hud.crew.pillagerAboard && (
                    <div className="mt-4 flex items-start gap-2 rounded-md border border-[#E89020]/30 bg-[#262018] p-3 text-xs leading-relaxed text-[#E6CFA8]">
                      <LockIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#E89020]" />
                      <span>
                        The steel shutters are reinforced and padlocked. Drive
                        east to <strong>Rustbelt Switchyard (980 m)</strong> and
                        recruit the <strong>Pillager</strong> during an
                        intermission so he can breach warehouses for you.
                      </span>
                    </div>
                  )}

                  {hud.crew.pillagerAboard && !currentStocked && (
                    <div className="mt-4 text-xs font-medium text-[#A99F91]">
                      This warehouse has already been cleared. It will restock
                      in{' '}
                      <span className="font-mono text-[#F5BE49]">
                        {restockWavesLeft} wave{restockWavesLeft === 1 ? '' : 's'}
                      </span>
                      . Drive further down the line to hit another stocked depot.
                    </div>
                  )}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3">
                {hud.crew.pillagerAboard &&
                  currentStocked &&
                  !hud.lastRaidSummary && (
                    <button
                      type="button"
                      onClick={onRaidWarehouse}
                      className="inline-flex flex-1 items-center justify-center gap-2 rounded-md bg-[#E89020] px-5 py-3 text-sm font-semibold text-[#161412] transition-colors hover:bg-[#F3A033] whitespace-nowrap cursor-pointer"
                    >
                      <PackageIcon className="h-4 w-4" />
                      <span>Raid Warehouse with Pillager</span>
                    </button>
                  )}

                <button
                  type="button"
                  onClick={onOpenWorkshop}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-md border border-[#F2EDE4]/15 bg-[#242220] px-4 py-3 text-sm font-semibold text-[#F2EDE4] transition-colors hover:border-[#E89020]/50 whitespace-nowrap cursor-pointer"
                >
                  <WrenchIcon className="h-4 w-4" />
                  <span>Spend Coins in Workshop (B)</span>
                </button>

                {hud.crew.survivorAboard && (
                  <button
                    type="button"
                    onClick={onOpenMap}
                    className="inline-flex items-center justify-center gap-2 rounded-md border border-[#F2EDE4]/15 bg-[#242220] px-4 py-3 text-sm font-semibold text-[#F2EDE4] transition-colors hover:border-[#E89020]/50 whitespace-nowrap cursor-pointer"
                  >
                    <MapIcon className="h-4 w-4" />
                    <span>Rail Map (M)</span>
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
