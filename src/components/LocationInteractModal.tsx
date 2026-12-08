import {
  getWarehouseRestockRemaining,
  HOPETOWN_DEFENSE_COSTS,
  isWarehouseStocked,
  LOCATION_ORDER,
  LOCATIONS,
  LOCOMOTIVE_ORDER,
  LOCOMOTIVES,
  signedRingDeltaMeters,
} from '../game/catalog';
import type { HudSnapshot, LocomotiveId } from '../game/types';
import {
  CheckIcon,
  CloseIcon,
  FlameIcon,
  HomeIcon,
  LockIcon,
  MapIcon,
  PackageIcon,
  ShieldIcon,
  SunIcon,
  TrainIcon,
  TruckIcon,
  UserIcon,
  WrenchIcon,
} from './Icons';

interface LocationInteractModalProps {
  hud: HudSnapshot;
  onClose: () => void;
  onBuyOrSelectLocomotive: (id: LocomotiveId) => void;
  onRecruitSurvivor: () => void;
  onRecruitPillager: () => void;
  onRecruitOrdnance: () => void;
  onOrdnanceResupply: () => void;
  onRecruitMedic: () => void;
  onMedicPatch: () => void;
  onClaimHopeTownDaily: (choice: 'coins' | 'goods') => void;
  onFortifyHopeTown: () => void;
  onAcceptCargo: (contractId: string) => void;
  onDeliverCargo: () => void;
  onAbandonCargo: (contractId: string) => void;
  onRaidWarehouse: () => void;
  onMechanicRepair: () => void;
  onMechanicSteamTune: () => void;
  onOpenMap: () => void;
  onOpenWorkshop: () => void;
}

export function LocationInteractModal({
  hud,
  onClose,
  onBuyOrSelectLocomotive,
  onRecruitSurvivor,
  onRecruitPillager,
  onRecruitOrdnance,
  onOrdnanceResupply,
  onRecruitMedic,
  onMedicPatch,
  onClaimHopeTownDaily,
  onFortifyHopeTown,
  onAcceptCargo,
  onDeliverCargo,
  onAbandonCargo,
  onRaidWarehouse,
  onMechanicRepair,
  onMechanicSteamTune,
  onOpenMap,
  onOpenWorkshop,
}: LocationInteractModalProps) {
  if (!hud.nearbyLocationId) return null;

  const loc = LOCATIONS[hud.nearbyLocationId];
  const activeLoco = LOCOMOTIVES[hud.locomotiveId];
  const stockedWarehouses = LOCATION_ORDER.filter(
    (id) =>
      LOCATIONS[id].kind === 'warehouse' &&
      isWarehouseStocked(id, hud.warehouses, hud.wave)
  );

  const isWarehouse = loc.kind === 'warehouse';
  const isHopeTown = loc.kind === 'hopetown';
  const isTown = loc.kind === 'town';
  const isTrainyard = loc.kind === 'trainyard';

  const currentStocked = isWarehouse
    ? isWarehouseStocked(loc.id, hud.warehouses, hud.wave)
    : false;
  const restockWavesLeft = isWarehouse
    ? getWarehouseRestockRemaining(loc.id, hud.warehouses, hud.wave)
    : 0;
  const waveLootBonus = Math.max(0, hud.wave - 1) * 20;

  const discountedRepairCost =
    hud.repairCost > 0 ? Math.max(6, Math.ceil(hud.repairCost * 0.5)) : 0;
  const canDiscountRepair =
    discountedRepairCost > 0 && hud.coins >= discountedRepairCost;
  const steamTuneReady = hud.mechanicTuneUsedWave !== hud.wave;
  const ordnanceResupplyReady = hud.ordnanceResupplyUsedWave !== hud.wave;
  const medicPatchReady = hud.medicPatchUsedDay !== hud.day;

  const hopeTownDailyReady = hud.day > hud.hopeTownLastClaimedDay;
  const nextDefenseCost =
    hud.hopeTownDefenseLevel < HOPETOWN_DEFENSE_COSTS.length
      ? HOPETOWN_DEFENSE_COSTS[hud.hopeTownDefenseLevel]
      : null;
  const canFortifyHopeTown =
    nextDefenseCost !== null && hud.coins >= nextDefenseCost;
  const cargoFull = hud.activeCargo.length >= hud.maxCargoCapacity;

  const matchingDeliveries = hud.activeCargo.filter(
    (c) => c.destinationId === loc.id
  );
  const matchingPayout = matchingDeliveries.reduce((sum, c) => sum + c.payout, 0);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#0D0C0B]/82 p-4 md:p-6 backdrop-blur-xs">
      <div
        className={`flex max-h-[90vh] w-full flex-col overflow-hidden rounded-lg border border-[#F2EDE4]/14 bg-[#1B1918] text-[#F2EDE4] shadow-2xl ${
          isTrainyard ? 'max-w-4xl' : 'max-w-2xl'
        }`}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#F2EDE4]/10 px-6 py-5">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#AFA598]">
              <span>
                {loc.name} ({loc.distanceMeters.toLocaleString()} m)
              </span>
              <span aria-hidden="true">·</span>
              <span>{isWarehouse ? loc.subtitle : loc.npcRole}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono text-[#F5BE49] tabular-nums">
                {hud.coins.toLocaleString()} Coins
              </span>
            </div>
            <h2 className="mt-1 font-display text-3xl font-bold text-[#F6F2EA]">
              {isWarehouse
                ? loc.name
                : isHopeTown
                  ? 'HopeTown Sanctuary'
                  : isTrainyard
                    ? 'Grand Iron Trainyard'
                    : loc.npcName}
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

        {/* Scrollable Body */}
        <div className="space-y-5 overflow-y-auto p-6">
          {/* ==================== GRAND IRON TRAINYARD (4,960 m) ==================== */}
          {isTrainyard && (
            <>
              <div className="rounded-md border border-[#7EB5FF]/30 bg-[#1B1F26] p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 font-semibold text-[#9AC6FF]">
                    <TrainIcon className="h-4 w-4" />
                    <span>Master Owen Bell · Roundhouse Chief Wright</span>
                  </div>
                  <span className="font-mono text-[#F5BE49]">
                    Active Engine: {activeLoco.name}
                  </span>
                </div>
                <p className="mt-2.5 text-sm leading-relaxed text-[#E5DFD5]">
                  {`"Got freight coin burning a hole in your firebox? My turntable holds the finest late-game iron left in the wasteland. All installed upgrades transfer straight over when you switch locomotives—and heavier classes unlock Level 5 dreadnought tiers."`}
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {LOCOMOTIVE_ORDER.map((id) => {
                  const loco = LOCOMOTIVES[id];
                  const owned = hud.ownedLocomotives.includes(id);
                  const isActive = hud.locomotiveId === id;
                  const canAfford = hud.coins >= loco.cost;

                  return (
                    <div
                      key={id}
                      className={`flex flex-col justify-between rounded-md border p-5 transition-colors ${
                        isActive
                          ? 'border-[#E89020]/65 bg-[#24201B]'
                          : owned
                            ? 'border-[#6BE694]/30 bg-[#1E221F]'
                            : 'border-[#F2EDE4]/10 bg-[#201E1C]'
                      }`}
                    >
                      <div>
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-3">
                            {/* Livery Swatch */}
                            <div
                              className="flex h-10 w-10 shrink-0 items-center justify-center rounded border border-[#F2EDE4]/20 font-mono text-xs font-bold text-[#F6F2EA]"
                              style={{
                                background: `linear-gradient(135deg, ${loco.primaryColor} 0%, ${loco.secondaryColor} 100%)`,
                                boxShadow: `inset 0 0 0 2px ${loco.trimColor}55`,
                              }}
                            >
                              {loco.shortName.slice(0, 3)}
                            </div>
                            <div>
                              <h3 className="font-display text-2xl font-bold leading-tight text-[#F6F2EA]">
                                {loco.name}
                              </h3>
                              <div className="text-xs text-[#AFA598]">
                                {loco.classCode} · {loco.liveryLabel}
                              </div>
                            </div>
                          </div>

                          <div className="text-right font-mono text-xs tabular-nums">
                            {isActive ? (
                              <span className="font-semibold text-[#F5BE49]">
                                Active
                              </span>
                            ) : owned ? (
                              <span className="font-semibold text-[#6BE694]">
                                Owned
                              </span>
                            ) : (
                              <span className="font-bold text-[#F5BE49]">
                                {loco.cost.toLocaleString()} Coins
                              </span>
                            )}
                          </div>
                        </div>

                        <p className="mt-3 text-xs leading-relaxed text-[#BFB6A8]">
                          {loco.summary}
                        </p>

                        <ul className="mt-3 space-y-1.5 border-t border-[#F2EDE4]/8 pt-3 text-xs text-[#DFD8CC]">
                          {loco.buffs.map((buff) => (
                            <li key={buff} className="flex items-start gap-2">
                              <CheckIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#6BE694]" />
                              <span>{buff}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="mt-5">
                        <button
                          type="button"
                          disabled={isActive || (!owned && !canAfford)}
                          onClick={() => onBuyOrSelectLocomotive(id)}
                          className={`inline-flex w-full items-center justify-center gap-2 rounded px-4 py-2.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                            isActive
                              ? 'bg-[#2A2622] text-[#F5BE49] cursor-default'
                              : owned
                                ? 'bg-[#3C9A6E] text-[#101A14] hover:bg-[#49B07F] cursor-pointer'
                                : canAfford
                                  ? 'bg-[#E89020] text-[#161412] hover:bg-[#F3A033] cursor-pointer'
                                  : 'bg-[#282624] text-[#7D766D] cursor-not-allowed'
                          }`}
                        >
                          <TrainIcon className="h-3.5 w-3.5" />
                          <span>
                            {isActive
                              ? 'Currently On Track'
                              : owned
                                ? `Switch to ${loco.shortName}`
                                : `Purchase ${loco.shortName} (${loco.cost.toLocaleString()} Coins)`}
                          </span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {/* ==================== HOPETOWN (3,740 m) ==================== */}
          {isHopeTown && (
            <>
              <div className="rounded-md border border-[#5CD6CE]/25 bg-[#1C2122] p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 font-semibold text-[#82ECE4]">
                    <HomeIcon className="h-4 w-4" />
                    <span>Mayor Evelyn Brooks · HopeTown Warden</span>
                  </div>
                  <span className="font-mono text-[#F5BE49]">
                    Day {hud.day} · Outer Walls{' '}
                    {hud.hopeTownDefenseLevel === 0
                      ? 'Shattered'
                      : `Patched Lv ${hud.hopeTownDefenseLevel}/3`}
                  </span>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-[#E5DFD5]">
                  {hud.hopeTownDefenseLevel === 0
                    ? `"Keep the lamps low—our outer walls and sandbag lines were shattered in the last horde push, so everyone is hiding inside the concrete bunkers. Still, any friendly engine that keeps the trunk line open gets our daily supply share."`
                    : `"Thanks to the steel plates you funded, our perimeter holds a little stronger—though families still shelter inside the bunkers at night. Here is today's Day ${hud.day} share from HopeTown."`}
                </p>
              </div>

              {hud.lastHopeTownSummary && (
                <div className="rounded-md border border-[#6BE694]/35 bg-[#1B251E] p-4">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#6BE694]">
                    <CheckIcon className="h-4 w-4" />
                    <span>Day {hud.day} HopeTown Supply Collected</span>
                  </div>
                  {hud.lastHopeTownSummary.kind === 'coins' ? (
                    <p className="mt-1.5 text-sm text-[#E5DFD5]">
                      Received{' '}
                      <strong className="font-mono text-[#F5BE49]">
                        +{hud.lastHopeTownSummary.coins.toLocaleString()} Coins
                      </strong>{' '}
                      and <strong className="text-[#6BE694]">+30 Hull HP</strong>{' '}
                      from HopeTown&apos;s sheltered citizens.
                    </p>
                  ) : (
                    <p className="mt-1.5 text-sm text-[#E5DFD5]">
                      Coupled freight car with{' '}
                      <strong>{hud.lastHopeTownSummary.goodsName}</strong> for{' '}
                      <strong>{hud.lastHopeTownSummary.destinationName}</strong>{' '}
                      (plus{' '}
                      <strong className="font-mono text-[#F5BE49]">
                        +{hud.lastHopeTownSummary.coins} Coins
                      </strong>{' '}
                      &amp; active weapon ammo).
                    </p>
                  )}
                </div>
              )}

              {/* Daily Supply Choice Cards */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="flex flex-col justify-between rounded-md border border-[#F2EDE4]/10 bg-[#201E1C] p-4">
                  <div>
                    <div className="flex items-center gap-1.5 text-sm font-semibold text-[#F6F2EA]">
                      <SunIcon className="h-4 w-4 text-[#F5BE49]" />
                      <span>Daily Coin Stipend</span>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#AFA598]">
                      Claim{' '}
                      <strong className="font-mono text-[#F5BE49]">
                        {300 + hud.hopeTownDefenseLevel * 90}–
                        {380 + hud.hopeTownDefenseLevel * 90} Coins
                      </strong>{' '}
                      plus <strong className="text-[#6BE694]">+30 Hull HP</strong>{' '}
                      pooled by sheltered townsfolk.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={!hopeTownDailyReady}
                    onClick={() => onClaimHopeTownDaily('coins')}
                    className={`mt-4 inline-flex w-full items-center justify-center gap-2 rounded px-4 py-2.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                      hopeTownDailyReady
                        ? 'bg-[#E89020] text-[#161412] hover:bg-[#F3A033] cursor-pointer'
                        : 'bg-[#282624] text-[#7D766D] cursor-default'
                    }`}
                  >
                    <span>
                      {hopeTownDailyReady
                        ? `Claim Day ${hud.day} Coins`
                        : `Claimed for Day ${hud.day}`}
                    </span>
                  </button>
                </div>

                <div className="flex flex-col justify-between rounded-md border border-[#F2EDE4]/10 bg-[#201E1C] p-4">
                  <div>
                    <div className="flex items-center gap-1.5 text-sm font-semibold text-[#F6F2EA]">
                      <TruckIcon className="h-4 w-4 text-[#6BE694]" />
                      <span>Daily Relief Goods</span>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#AFA598]">
                      Couple a free relief car worth{' '}
                      <strong className="font-mono text-[#F5BE49]">
                        880–1,000 Coins
                      </strong>{' '}
                      at a trading town, plus +{140 + hud.hopeTownDefenseLevel * 40}{' '}
                      Coins &amp; ammo.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={!hopeTownDailyReady || cargoFull}
                    onClick={() => onClaimHopeTownDaily('goods')}
                    className={`mt-4 inline-flex w-full items-center justify-center gap-2 rounded px-4 py-2.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                      hopeTownDailyReady && !cargoFull
                        ? 'bg-[#3C9A6E] text-[#111914] hover:bg-[#49B07F] cursor-pointer'
                        : 'bg-[#282624] text-[#7D766D] cursor-not-allowed'
                    }`}
                  >
                    <span>
                      {!hopeTownDailyReady
                        ? `Claimed for Day ${hud.day}`
                        : cargoFull
                          ? `Cargo Full (${hud.activeCargo.length}/${hud.maxCargoCapacity})`
                          : `Couple Day ${hud.day} Relief Car`}
                    </span>
                  </button>
                </div>
              </div>

              {/* Rebuild Shattered Outer Defenses */}
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-md border border-[#F2EDE4]/10 bg-[#201E1C] p-4">
                <div className="max-w-md">
                  <div className="flex items-center gap-2 text-sm font-semibold text-[#F6F2EA]">
                    <ShieldIcon className="h-4 w-4 text-[#82ECE4]" />
                    <span>
                      Patch Shattered Outer Defenses (Tier{' '}
                      {hud.hopeTownDefenseLevel} / 3)
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#AFA598]">
                    Reinforce HopeTown&apos;s breached walls to boost every
                    future daily coin stipend by +90 Coins.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={!canFortifyHopeTown}
                  onClick={onFortifyHopeTown}
                  className={`inline-flex items-center justify-center gap-2 rounded px-4 py-2.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    nextDefenseCost === null
                      ? 'bg-[#282624] text-[#6BE694] cursor-default'
                      : canFortifyHopeTown
                        ? 'bg-[#2E6B7E] text-[#F4F8F8] hover:bg-[#3A8299] cursor-pointer'
                        : 'bg-[#282624] text-[#7D766D] cursor-not-allowed'
                  }`}
                >
                  <span>
                    {nextDefenseCost === null
                      ? 'Walls Restored'
                      : `Fortify (${nextDefenseCost} Coins)`}
                  </span>
                </button>
              </div>
            </>
          )}

          {/* ==================== 6 REGULAR TRADING TOWNS ==================== */}
          {isTown && (
            <>
              <div className="rounded-md border border-[#F2EDE4]/10 bg-[#201E1C] p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 font-semibold text-[#F5BE49]">
                    <TruckIcon className="h-4 w-4" />
                    <span>
                      {loc.npcName} · {loc.name} Freight Desk
                    </span>
                  </div>
                  <span className="font-mono text-[#CFC6B8]">
                    Coupled Cars: {hud.activeCargo.length} / {hud.maxCargoCapacity}
                  </span>
                </div>
                <p className="mt-2.5 text-sm leading-relaxed text-[#E5DFD5]">
                  {matchingDeliveries.length > 0
                    ? `"Right on schedule! Uncouple those freight wagons onto our siding and I'll count out your brass payment immediately."`
                    : `"We pay 800 to 1,000 brass coins per completed run to our sister towns along the loop. Couple a freight car behind your engine and steam out to cash in."`}
                </p>
              </div>

              {/* Delivery Turn-in Highlight */}
              {matchingDeliveries.length > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-md border border-[#6BE694]/45 bg-[#1A261E] p-4">
                  <div>
                    <div className="text-xs font-semibold text-[#6BE694]">
                      Coupled Freight Ready to Unload
                    </div>
                    <div className="mt-1 text-sm font-semibold text-[#F6F2EA]">
                      {matchingDeliveries.map((c) => c.goodsName).join(' + ')}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onDeliverCargo}
                    className="inline-flex items-center gap-2 rounded-md bg-[#6BE694] px-5 py-2.5 text-sm font-bold text-[#101C14] transition-colors hover:bg-[#82F0A6] whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <CheckIcon className="h-4 w-4" />
                    <span>
                      Deliver &amp; Collect +{matchingPayout.toLocaleString()}{' '}
                      Coins
                    </span>
                  </button>
                </div>
              )}

              {/* Just-Completed Delivery Confirmation */}
              {hud.lastDeliverySummary && (
                <div className="rounded-md border border-[#6BE694]/35 bg-[#1B241E] p-4">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#6BE694]">
                    <CheckIcon className="h-4 w-4" />
                    <span>Freight Delivered</span>
                  </div>
                  <div className="mt-1 font-mono text-2xl font-bold text-[#F5BE49] tabular-nums">
                    +{hud.lastDeliverySummary.coins.toLocaleString()} Coins
                  </div>
                  <p className="mt-1 text-xs text-[#D6CEC2]">
                    Uncoupled {hud.lastDeliverySummary.goodsName} at{' '}
                    {hud.lastDeliverySummary.destinationName}. Fresh outward
                    contracts are posted below.
                  </p>
                </div>
              )}

              {/* Outgoing Town Contracts (800 - 1,000 Coins) */}
              <div>
                <div className="mb-2.5 flex items-center justify-between text-xs text-[#AFA598]">
                  <span className="font-semibold text-[#E5DFD5]">
                    Available Outbound Contracts (800–1,000 Coins)
                  </span>
                  <span>Attaches a visible freight car · Paid on delivery</span>
                </div>

                {hud.availableContractsAtNearby.length === 0 ? (
                  <div className="rounded-md border border-[#F2EDE4]/10 bg-[#201E1C] p-4 text-xs text-[#AFA598]">
                    All contracts from {loc.name} have been coupled. Complete a
                    delivery or wait for the next day to refresh the board.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {hud.availableContractsAtNearby.map((contract) => {
                      const dest = LOCATIONS[contract.destinationId];
                      const delta = signedRingDeltaMeters(
                        loc.distanceMeters,
                        dest.distanceMeters
                      );
                      const dir =
                        delta >= 0
                          ? `${Math.abs(delta).toLocaleString()} m Ahead (D)`
                          : `${Math.abs(delta).toLocaleString()} m Astern (A)`;
                      return (
                        <div
                          key={contract.id}
                          className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-[#F2EDE4]/10 bg-[#201E1C] px-4 py-3"
                        >
                          <div>
                            <div className="text-sm font-semibold text-[#F6F2EA]">
                              {contract.goodsName}
                            </div>
                            <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-[#AFA598]">
                              <span>
                                Deliver to{' '}
                                <strong className="text-[#E5DFD5]">
                                  {dest.name}
                                </strong>
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono text-[#CFC6B8]">
                                {dir}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-3">
                            <span className="font-mono text-sm font-bold text-[#F5BE49] tabular-nums">
                              +{contract.payout.toLocaleString()} Coins
                            </span>
                            <button
                              type="button"
                              disabled={cargoFull}
                              onClick={() => onAcceptCargo(contract.id)}
                              className={`rounded px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                                !cargoFull
                                  ? 'bg-[#E89020] text-[#161412] hover:bg-[#F3A033] cursor-pointer'
                                  : 'bg-[#2A2826] text-[#7D766D] cursor-not-allowed'
                              }`}
                            >
                              {cargoFull ? 'Cars Full' : 'Couple Car'}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Currently Coupled Freight Cars */}
              {hud.activeCargo.length > 0 && (
                <div className="border-t border-[#F2EDE4]/10 pt-4">
                  <div className="mb-2 text-xs font-semibold text-[#AFA598]">
                    Coupled Behind {activeLoco.shortName} ({hud.activeCargo.length}
                    /{hud.maxCargoCapacity})
                  </div>
                  <div className="space-y-1.5">
                    {hud.activeCargo.map((c) => {
                      const dest = LOCATIONS[c.destinationId];
                      return (
                        <div
                          key={c.id}
                          className="flex items-center justify-between gap-2 rounded border border-[#F2EDE4]/10 bg-[#181715] px-3 py-2 text-xs"
                        >
                          <div>
                            <span className="font-semibold text-[#F2EDE4]">
                              {c.goodsName}
                            </span>
                            <span className="text-[#9E9588]">
                              {' '}
                              → {dest.name} ({dest.distanceMeters}m)
                            </span>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="font-mono font-semibold text-[#F5BE49] tabular-nums">
                              +{c.payout} Coins
                            </span>
                            <button
                              type="button"
                              onClick={() => onAbandonCargo(c.id)}
                              className="text-xs text-[#9E9588] underline-offset-2 hover:text-[#E8837C] hover:underline cursor-pointer"
                            >
                              Uncouple
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </>
          )}

          {/* ==================== SURVIVOR (ASHFORD 360 m) ==================== */}
          {loc.npcId === 'survivor' && (
            <>
              <div className="rounded-md border border-[#F2EDE4]/10 bg-[#201E1C] p-5">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#6BE694]">
                  <UserIcon className="h-4 w-4" />
                  <span>
                    {hud.crew.survivorAboard
                      ? `Eli Vance · Riding in ${activeLoco.shortName} Cab`
                      : 'Eli Vance · Stranded Route Surveyor'}
                  </span>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-[#E5DFD5]">
                  {hud.crew.survivorAboard
                    ? `"All 7,200 meters of the continuous trunk loop are charted—5 river bridges, 6 trading towns, HopeTown at 3,740 meters, the Grand Iron Trainyard at 4,960 meters, and ${stockedWarehouses.length} stocked warehouses. Press M anytime to pin a waypoint."`
                    : `"A working steam engine! This whole wasteland connects on a 7,200-meter continuous railway loop with zero dead ends—six trading towns, five river bridges, HopeTown, and the Grand Iron Trainyard. Pull me aboard your cab and I'll unlock the live Route Map (M)."`}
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
                    <span>Take Survivor Aboard (Unlock Route Map)</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onOpenMap}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-md bg-[#E89020] px-5 py-3 text-sm font-semibold text-[#161412] transition-colors hover:bg-[#F3A033] whitespace-nowrap cursor-pointer"
                  >
                    <MapIcon className="h-4 w-4" />
                    <span>Open Route Map (M)</span>
                  </button>
                )}
              </div>
            </>
          )}

          {/* ==================== PILLAGER (RUSTBELT 1,540 m) ==================== */}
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
                      ? `"Got my crowbar and breach charges ready. There ${stockedWarehouses.length === 1 ? 'is' : 'are'} ${stockedWarehouses.length} stocked warehouse${stockedWarehouses.length === 1 ? '' : 's'} along the line—pull up during intermission and we'll clean 'em out."`
                      : `"We emptied every warehouse vault along the line for now. Survive a couple more waves or haul town freight cars while they restock."`
                    : `"Need extra coin between freight runs? Take me aboard your footplate and I'll pry open all four padlocked supply warehouses—Ironworks (1,180m), Old Foundry (3,360m), Cinder Ridge (4,620m), and Blackwater Vault (6,060m)."`}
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
                    <span>Check Route Map (M)</span>
                  </button>
                )}
              </div>
            </>
          )}

          {/* ==================== MECHANIC (SIGNALMAN'S SHED 2,460 m) ==================== */}
          {loc.npcId === 'mechanic' && (
            <>
              <div className="rounded-md border border-[#F2EDE4]/10 bg-[#201E1C] p-5">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#9BE5FF]">
                  <WrenchIcon className="h-4 w-4" />
                  <span>Hilda Greaves · Railway Mechanic</span>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-[#E5DFD5]">
                  {`"Fine piece of iron you're running—pull your ${activeLoco.shortName} under my gantry during intermissions and I'll patch your hull at half price and top up your steam pressure for free."`}
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="flex flex-col justify-between rounded-md border border-[#F2EDE4]/10 bg-[#201E1C] p-4">
                  <div>
                    <div className="text-sm font-semibold text-[#F6F2EA]">
                      Field Hull Repair (50% Off)
                    </div>
                    <p className="mt-1 text-xs text-[#AFA598]">
                      Restore {activeLoco.shortName} hull from {hud.hp} to{' '}
                      {hud.maxHp} HP at half workshop rates.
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
            </>
          )}

          {/* ==================== ORDNANCE ARMORER (5,290 m) ==================== */}
          {loc.npcId === 'ordnance' && (
            <>
              <div className="rounded-md border border-[#F2EDE4]/10 bg-[#201E1C] p-5">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#FF9E40]">
                  <UserIcon className="h-4 w-4" />
                  <span>
                    {hud.crew.ordnanceAboard
                      ? 'Sgt. Victor Korr · Riding in Cab (+15% Dmg, +25% Reload)'
                      : 'Sgt. Victor Korr · Railway Ordnance Quartermaster'}
                  </span>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-[#E5DFD5]">
                  {hud.crew.ordnanceAboard
                    ? `"My rapid-loader racks are bolted straight to your cab hatch. Pull into the bunker once per wave and I'll top off every single weapon magazine and boost your boiler pressure."`
                    : `"Running freight past Saltflats and Blackwater Rapids gets ugly fast. Bring me aboard and I'll hand-load hot cartridges—permanent +15% weapon damage and 25% faster reloads across every gun you carry."`}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                {!hud.crew.ordnanceAboard && (
                  <button
                    type="button"
                    onClick={onRecruitOrdnance}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-md bg-[#E89020] px-5 py-3 text-sm font-semibold text-[#161412] transition-colors hover:bg-[#F3A033] whitespace-nowrap cursor-pointer"
                  >
                    <CheckIcon className="h-4 w-4" />
                    <span>Recruit Sgt. Korr (+15% Dmg &amp; +25% Reload)</span>
                  </button>
                )}

                <button
                  type="button"
                  disabled={!ordnanceResupplyReady}
                  onClick={onOrdnanceResupply}
                  className={`inline-flex flex-1 items-center justify-center gap-2 rounded-md px-5 py-3 text-sm font-semibold transition-colors whitespace-nowrap ${
                    ordnanceResupplyReady
                      ? 'bg-[#2E6B7E] text-[#F4F8F8] hover:bg-[#3A8299] cursor-pointer'
                      : 'bg-[#282624] text-[#7D766D] cursor-default'
                  }`}
                >
                  <span>
                    {ordnanceResupplyReady
                      ? 'Free Full-Ammo Resupply'
                      : 'Resupplied This Wave'}
                  </span>
                </button>
              </div>
            </>
          )}

          {/* ==================== FIELD MEDIC (ST. JUDE CLINIC 6,820 m) ==================== */}
          {loc.npcId === 'medic' && (
            <>
              <div className="rounded-md border border-[#F2EDE4]/10 bg-[#201E1C] p-5">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#6BE694]">
                  <UserIcon className="h-4 w-4" />
                  <span>
                    {hud.crew.medicAboard
                      ? 'Dr. Mara Lind · Riding in Cab (+4 HP / 4s)'
                      : 'Dr. Mara Lind · Wasteland Field Medic'}
                  </span>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-[#E5DFD5]">
                  {hud.crew.medicAboard
                    ? `"I'm keeping weld patches and steam sealants handy in the cab while we roll. Stop by St. Jude Clinic once a day whenever you need a heavy +60 Hull emergency patch."`
                    : `"Long hauls across the wasteland chew through boiler steel. Take me aboard and I'll patch leaks on the move (+4 Hull HP every 4 seconds) and keep my clinic open for a free +60 HP emergency patch every day."`}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                {!hud.crew.medicAboard && (
                  <button
                    type="button"
                    onClick={onRecruitMedic}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-md bg-[#E89020] px-5 py-3 text-sm font-semibold text-[#161412] transition-colors hover:bg-[#F3A033] whitespace-nowrap cursor-pointer"
                  >
                    <CheckIcon className="h-4 w-4" />
                    <span>Recruit Dr. Lind (Auto Hull Repair)</span>
                  </button>
                )}

                <button
                  type="button"
                  disabled={!medicPatchReady}
                  onClick={onMedicPatch}
                  className={`inline-flex flex-1 items-center justify-center gap-2 rounded-md px-5 py-3 text-sm font-semibold transition-colors whitespace-nowrap ${
                    medicPatchReady
                      ? 'bg-[#3C9A6E] text-[#111914] hover:bg-[#49B07F] cursor-pointer'
                      : 'bg-[#282624] text-[#7D766D] cursor-default'
                  }`}
                >
                  <span>
                    {medicPatchReady
                      ? `Free Day ${hud.day} Patch (+60 HP)`
                      : `Patched on Day ${hud.day}`}
                  </span>
                </button>
              </div>
            </>
          )}

          {/* ==================== WAREHOUSE RAIDING ==================== */}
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
                    and hauled the bullion crates straight aboard.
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
                      Haul: {(loc.warehouseLootMin ?? 170) + waveLootBonus} –{' '}
                      {(loc.warehouseLootMax ?? 230) + waveLootBonus} Coins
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
                        forward to <strong>Rustbelt Switchyard (1,540 m)</strong>{' '}
                        and recruit the <strong>Pillager</strong> during an
                        intermission to breach warehouses.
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
                      .
                    </div>
                  )}
                </div>
              )}

              {hud.crew.pillagerAboard &&
                currentStocked &&
                !hud.lastRaidSummary && (
                  <button
                    type="button"
                    onClick={onRaidWarehouse}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-[#E89020] px-5 py-3 text-sm font-semibold text-[#161412] transition-colors hover:bg-[#F3A033] whitespace-nowrap cursor-pointer"
                  >
                    <PackageIcon className="h-4 w-4" />
                    <span>Raid Warehouse with Pillager</span>
                  </button>
                )}
            </>
          )}

          {/* Shared Quick Links Footer */}
          <div className="flex flex-wrap items-center gap-3 border-t border-[#F2EDE4]/10 pt-4">
            <button
              type="button"
              onClick={onOpenWorkshop}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-md border border-[#F2EDE4]/15 bg-[#242220] px-4 py-2.5 text-xs font-semibold text-[#F2EDE4] transition-colors hover:border-[#E89020]/50 whitespace-nowrap cursor-pointer"
            >
              <WrenchIcon className="h-3.5 w-3.5" />
              <span>Open Workshop (B)</span>
            </button>
            {hud.crew.survivorAboard && (
              <button
                type="button"
                onClick={onOpenMap}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-md border border-[#F2EDE4]/15 bg-[#242220] px-4 py-2.5 text-xs font-semibold text-[#F2EDE4] transition-colors hover:border-[#E89020]/50 whitespace-nowrap cursor-pointer"
              >
                <MapIcon className="h-3.5 w-3.5" />
                <span>Route Map (M)</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
