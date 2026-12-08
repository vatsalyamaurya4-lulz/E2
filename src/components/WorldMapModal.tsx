import { useState } from 'react';
import {
  getRingChartCoords,
  getWarehouseRestockRemaining,
  isWarehouseStocked,
  LOCATION_ORDER,
  LOCATIONS,
  LOOP_CIRCUMFERENCE_METERS,
  RING_CHART_CX,
  RING_CHART_CY,
  RING_CHART_R,
  signedRingDeltaMeters,
} from '../game/catalog';
import type { HudSnapshot, LocationId } from '../game/types';
import {
  CheckIcon,
  CloseIcon,
  CompassIcon,
  HomeIcon,
  LockIcon,
  PackageIcon,
  ShieldIcon,
  SunIcon,
  TruckIcon,
  UserIcon,
} from './Icons';

interface WorldMapModalProps {
  hud: HudSnapshot;
  onClose: () => void;
  onSetWaypoint: (targetId: LocationId | null) => void;
  onInteractHere: () => void;
}

// Map viewBox is -18..118 (136x136) centered around (50, 50) so all 16 radial labels fit cleanly
const SHORT_MAP_LABELS: Record<LocationId, string> = {
  ashford_siding: 'Ashford',
  millbrook_town: 'Millbrook',
  ironworks_warehouse: 'Ironworks',
  rustbelt_switchyard: 'Rustbelt',
  redwater_town: 'Redwater',
  signalman_outpost: 'Signal Shed',
  coalridge_town: 'Coalridge',
  foundry_warehouse: 'Old Foundry',
  hopetown: 'HopeTown',
  bramblewood_town: 'Bramblewood',
  cinder_warehouse: 'Cinder Ridge',
  ordnance_outpost: 'Ordnance',
  saltflats_town: 'Saltflats',
  blackwater_warehouse: 'Blackwater',
  pinecrest_town: 'Pinecrest',
  clinic_outpost: 'St. Jude Clinic',
};

export function WorldMapModal({
  hud,
  onClose,
  onSetWaypoint,
  onInteractHere,
}: WorldMapModalProps) {
  const defaultSelected: LocationId =
    hud.nearbyLocationId ??
    hud.activeCargo[0]?.destinationId ??
    hud.waypointLocationId ??
    'hopetown';
  const [selectedId, setSelectedId] = useState<LocationId>(defaultSelected);

  const selected = LOCATIONS[selectedId];
  const isNearby = selectedId === hud.nearbyLocationId;
  const isWaypoint = selectedId === hud.waypointLocationId;
  const isIntermission = hud.wavePhase === 'COOLDOWN';

  const trainPt = getRingChartCoords(hud.trainPositionMeters);
  const spawnPt = getRingChartCoords(0);

  const deltaMeters = signedRingDeltaMeters(
    hud.trainPositionMeters,
    selected.distanceMeters
  );
  const absMeters = Math.abs(deltaMeters);
  const directionText = isNearby
    ? 'Alongside Platform Now'
    : deltaMeters >= 0
      ? `${absMeters.toLocaleString()} m Clockwise (Drive D)`
      : `${absMeters.toLocaleString()} m Counter-CW (Reverse A)`;

  const selectedStocked =
    selected.kind === 'warehouse'
      ? isWarehouseStocked(selected.id, hud.warehouses, hud.wave)
      : false;
  const selectedRestockLeft =
    selected.kind === 'warehouse'
      ? getWarehouseRestockRemaining(selected.id, hud.warehouses, hud.wave)
      : 0;
  const waveLootBonus = Math.max(0, hud.wave - 1) * 20;
  const hopeTownDailyReady = hud.day > hud.hopeTownLastClaimedDay;
  const cargoForSelected = hud.activeCargo.filter(
    (c) => c.destinationId === selectedId
  );

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#0D0C0B]/84 p-4 md:p-6 backdrop-blur-xs">
      <div className="flex max-h-[92vh] w-full max-w-6xl flex-col overflow-hidden rounded-lg border border-[#F2EDE4]/14 bg-[#1B1918] text-[#F2EDE4] shadow-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#F2EDE4]/10 px-6 py-4">
          <div>
            <h2 className="font-display text-3xl font-bold tracking-tight text-[#F6F2EA]">
              Iron Ring Railway Navigation Chart
            </h2>
            <p className="mt-0.5 text-sm text-[#AFA598]">
              7,200 m closed circular loop · 16 locations including HopeTown &amp; 6
              trading towns · Drive D (Clockwise) or A (Counter-CW).
            </p>
          </div>

          <div className="flex items-center gap-5">
            <div className="text-right">
              <div className="text-xs text-[#AFA598]">
                Day {hud.day} · Ring Position
              </div>
              <div className="font-mono text-sm font-semibold text-[#F5BE49] tabular-nums">
                {hud.trainPositionMeters.toLocaleString()} m /{' '}
                {LOOP_CIRCUMFERENCE_METERS.toLocaleString()} m
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-2 rounded-md bg-[#E89020] px-4 py-2 text-sm font-semibold text-[#161412] transition-colors hover:bg-[#F3A033] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Return to Cab</span>
              <CloseIcon className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Main 2-Column Body */}
        <div className="grid flex-1 grid-cols-1 overflow-y-auto lg:grid-cols-12">
          {/* Left: Circular Railway Chart */}
          <div className="relative border-b border-[#F2EDE4]/10 bg-[#151412] p-5 lg:col-span-7 lg:border-r lg:border-b-0">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#A99F91]">
              <span>Click any stop on the ring to inspect or pin a waypoint</span>
              <div className="flex flex-wrap items-center gap-2.5 font-mono">
                <span className="text-[#5CD6CE]">HopeTown</span>
                <span aria-hidden="true" className="text-[#565048]">·</span>
                <span className="text-[#F5BE49]">6 Towns</span>
                <span aria-hidden="true" className="text-[#565048]">·</span>
                <span className="text-[#6BE694]">Outposts</span>
                <span aria-hidden="true" className="text-[#565048]">·</span>
                <span className="text-[#D99B52]">Warehouses</span>
              </div>
            </div>

            <div className="relative mx-auto aspect-square max-h-[540px] w-full overflow-hidden rounded-md border border-[#F2EDE4]/10 bg-[#1B1916]">
              <svg
                viewBox="-22 -18 144 136"
                preserveAspectRatio="xMidYMid meet"
                className="h-full w-full select-none"
                role="img"
                aria-label="Circular 7200 meter wasteland railway loop showing live E2 position, HopeTown, 6 trading towns, outposts, and warehouses"
              >
                {/* Concentric survey rings & crosshairs */}
                <g
                  fill="none"
                  stroke="rgba(242, 237, 228, 0.05)"
                  strokeWidth="0.3"
                >
                  <circle cx={RING_CHART_CX} cy={RING_CHART_CY} r={14} />
                  <circle cx={RING_CHART_CX} cy={RING_CHART_CY} r={25} />
                  <circle cx={RING_CHART_CX} cy={RING_CHART_CY} r={49} />
                  <line x1={RING_CHART_CX} y1={-12} x2={RING_CHART_CX} y2={112} />
                  <line x1={-16} y1={RING_CHART_CY} x2={116} y2={RING_CHART_CY} />
                </g>

                {/* Wasteland basin depression in center of the ring */}
                <circle
                  cx={RING_CHART_CX}
                  cy={RING_CHART_CY}
                  r={21}
                  fill="rgba(28, 34, 36, 0.38)"
                  stroke="rgba(120, 150, 155, 0.14)"
                  strokeWidth="0.4"
                  strokeDasharray="1.8 1.6"
                />

                {/* Center compass & ring readout */}
                <g textAnchor="middle" pointerEvents="none">
                  <text
                    x={RING_CHART_CX}
                    y={RING_CHART_CY - 5.5}
                    fontSize="2.5"
                    fill="#9E9588"
                    fontFamily="monospace"
                  >
                    IRON RING CIRCUIT
                  </text>
                  <text
                    x={RING_CHART_CX}
                    y={RING_CHART_CY + 0.5}
                    fontSize="4.6"
                    fontWeight="700"
                    fill="#E5DFD5"
                    fontFamily="monospace"
                  >
                    7,200 m
                  </text>
                  <text
                    x={RING_CHART_CX}
                    y={RING_CHART_CY + 5.5}
                    fontSize="2.4"
                    fill="#E89020"
                    fontFamily="monospace"
                  >
                    D: Clockwise → · A: ← CCW
                  </text>
                  <text
                    x={RING_CHART_CX}
                    y={RING_CHART_CY + 10}
                    fontSize="2.3"
                    fill="#6BE694"
                    fontFamily="monospace"
                  >
                    Day {hud.day} · {hud.deliveriesCompleted} Deliveries
                  </text>
                </g>

                {/* Active Cargo Delivery dashed route chords inside the ring */}
                {hud.activeCargo.map((cargo) => {
                  const destPt = getRingChartCoords(
                    LOCATIONS[cargo.destinationId].distanceMeters
                  );
                  return (
                    <line
                      key={cargo.id}
                      x1={trainPt.x}
                      y1={trainPt.y}
                      x2={destPt.x}
                      y2={destPt.y}
                      stroke="rgba(107, 230, 148, 0.45)"
                      strokeWidth="0.65"
                      strokeDasharray="2.0 1.4"
                    />
                  );
                })}

                {/* CLOSED CIRCULAR RAILWAY LOOP */}
                <circle
                  cx={RING_CHART_CX}
                  cy={RING_CHART_CY}
                  r={RING_CHART_R}
                  fill="none"
                  stroke="rgba(10, 9, 8, 0.88)"
                  strokeWidth="3.6"
                />
                <circle
                  cx={RING_CHART_CX}
                  cy={RING_CHART_CY}
                  r={RING_CHART_R}
                  fill="none"
                  stroke="rgba(214, 198, 174, 0.34)"
                  strokeWidth="1.9"
                  strokeDasharray="1.0 1.4"
                />
                <circle
                  cx={RING_CHART_CX}
                  cy={RING_CHART_CY}
                  r={RING_CHART_R}
                  fill="none"
                  stroke="#A3AAB0"
                  strokeWidth="0.6"
                />

                {/* 0m Spawn Origin Marker at 12 o'clock */}
                <g pointerEvents="none">
                  <circle
                    cx={spawnPt.x}
                    cy={spawnPt.y}
                    r={1.7}
                    fill="#6D665C"
                    stroke="#141312"
                    strokeWidth="0.5"
                  />
                  <text
                    x={spawnPt.x}
                    y={spawnPt.y - 3.6}
                    textAnchor="middle"
                    fontSize="2.3"
                    fill="#A99F91"
                    fontFamily="monospace"
                  >
                    0m Spawn
                  </text>
                </g>

                {/* All 16 Clickable Locations around the Circle */}
                {LOCATION_ORDER.map((id) => {
                  const loc = LOCATIONS[id];
                  const pt = getRingChartCoords(loc.distanceMeters);
                  const labelPt = getRingChartCoords(loc.distanceMeters, 7.6);
                  const active = id === selectedId;
                  const pinned = id === hud.waypointLocationId;
                  const isHope = loc.kind === 'hopetown';
                  const isTown = loc.kind === 'town';
                  const isWarehouse = loc.kind === 'warehouse';
                  const stocked = isWarehouse
                    ? isWarehouseStocked(id, hud.warehouses, hud.wave)
                    : false;
                  const isCargoTarget = hud.activeCargo.some(
                    (c) => c.destinationId === id
                  );

                  const cosA = Math.cos(pt.angleRad);
                  const sinA = Math.sin(pt.angleRad);
                  const anchor =
                    Math.abs(cosA) < 0.24
                      ? 'middle'
                      : cosA > 0
                        ? 'start'
                        : 'end';
                  const labelNudgeY =
                    Math.abs(cosA) < 0.24 ? (sinA > 0 ? 2.4 : -0.6) : 0.9;

                  return (
                    <g
                      key={id}
                      onClick={() => setSelectedId(id)}
                      className="cursor-pointer"
                    >
                      {/* Cargo drop-off highlight ring */}
                      {isCargoTarget && (
                        <circle
                          cx={pt.x}
                          cy={pt.y}
                          r={5.4}
                          fill="rgba(107, 230, 148, 0.16)"
                          stroke="#6BE694"
                          strokeWidth="0.65"
                        />
                      )}

                      {/* HopeTown daily supply ready ring */}
                      {isHope && hopeTownDailyReady && (
                        <circle
                          cx={pt.x}
                          cy={pt.y}
                          r={6.2}
                          fill="rgba(92, 214, 206, 0.14)"
                          stroke="#5CD6CE"
                          strokeWidth="0.65"
                        />
                      )}

                      {/* Waypoint indicator ring */}
                      {pinned && (
                        <circle
                          cx={pt.x}
                          cy={pt.y}
                          r={5.8}
                          fill="rgba(232, 144, 32, 0.14)"
                          stroke="#E89020"
                          strokeWidth="0.65"
                        />
                      )}

                      {/* Selected dashed ring */}
                      {active && (
                        <circle
                          cx={pt.x}
                          cy={pt.y}
                          r={4.7}
                          fill="none"
                          stroke="#F6F2EA"
                          strokeWidth="0.55"
                          strokeDasharray="1.3 0.9"
                        />
                      )}

                      {/* Node Glyph by Location Kind */}
                      {isHope ? (
                        <polygon
                          points={`${pt.x},${pt.y - 3.9} ${pt.x + 3.5},${pt.y - 1.4} ${pt.x + 2.4},${pt.y + 3.4} ${pt.x - 2.4},${pt.y + 3.4} ${pt.x - 3.5},${pt.y - 1.4}`}
                          fill="#5CD6CE"
                          stroke="#141312"
                          strokeWidth="0.7"
                        />
                      ) : isTown ? (
                        <polygon
                          points={`${pt.x},${pt.y - 3.3} ${pt.x + 3.3},${pt.y} ${pt.x},${pt.y + 3.3} ${pt.x - 3.3},${pt.y}`}
                          fill={isCargoTarget ? '#6BE694' : '#E89020'}
                          stroke="#141312"
                          strokeWidth="0.65"
                        />
                      ) : isWarehouse ? (
                        <rect
                          x={pt.x - 2.5}
                          y={pt.y - 2.5}
                          width={5}
                          height={5}
                          rx={0.6}
                          fill={stocked ? '#D9A036' : '#4E4943'}
                          stroke="#141312"
                          strokeWidth="0.65"
                        />
                      ) : (
                        <circle
                          cx={pt.x}
                          cy={pt.y}
                          r={2.7}
                          fill="#3C9A6E"
                          stroke="#141312"
                          strokeWidth="0.65"
                        />
                      )}

                      {isWarehouse && (
                        <text
                          x={pt.x}
                          y={pt.y + 0.95}
                          textAnchor="middle"
                          fontSize="2.6"
                          fontWeight="700"
                          fill="#141312"
                          fontFamily="monospace"
                        >
                          {loc.warehouseTier}
                        </text>
                      )}

                      {/* Outer Radial Stop Label */}
                      <text
                        x={labelPt.x}
                        y={labelPt.y + labelNudgeY}
                        textAnchor={anchor}
                        fontSize={isHope ? '3.1' : '2.65'}
                        fontWeight={active || isHope || isCargoTarget ? '700' : '600'}
                        fill={
                          active
                            ? '#F6F2EA'
                            : isHope
                              ? '#82ECE4'
                              : isCargoTarget
                                ? '#8BF2AD'
                                : isTown
                                  ? '#F2CFA0'
                                  : '#C2B9AC'
                        }
                      >
                        {SHORT_MAP_LABELS[id]}
                      </text>
                    </g>
                  );
                })}

                {/* LIVE E2 LOCOMOTIVE POSITION MARKER */}
                <g pointerEvents="none">
                  <circle
                    cx={trainPt.x}
                    cy={trainPt.y}
                    r={4.2}
                    fill="rgba(232, 144, 32, 0.28)"
                    stroke="#E89020"
                    strokeWidth="0.7"
                  />
                  <circle
                    cx={trainPt.x}
                    cy={trainPt.y}
                    r={2.1}
                    fill="#F5BE49"
                    stroke="#141312"
                    strokeWidth="0.6"
                  />
                  <rect
                    x={trainPt.x - 4.4}
                    y={trainPt.y - 7.8}
                    width={8.8}
                    height={3.4}
                    rx={0.7}
                    fill="#E89020"
                  />
                  <text
                    x={trainPt.x}
                    y={trainPt.y - 5.3}
                    textAnchor="middle"
                    fontSize="2.25"
                    fontWeight="800"
                    fill="#141312"
                    fontFamily="monospace"
                  >
                    E2
                  </text>
                </g>
              </svg>
            </div>
          </div>

          {/* Right: Location Dossier, Shortest-Path Ring Routing & Active Cargo */}
          <div className="flex flex-col justify-between p-6 lg:col-span-5">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#AFA598]">
                <span>{selected.subtitle}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono text-[#F5BE49] tabular-nums">
                  {directionText}
                </span>
              </div>

              <h3 className="mt-1 font-display text-3xl font-bold text-[#F6F2EA]">
                {selected.name}
              </h3>

              <p className="mt-2.5 text-sm leading-relaxed text-[#BFB6A8]">
                {selected.description}
              </p>

              {/* Context-Specific Site Dossier */}
              <div className="mt-5 border-t border-[#F2EDE4]/10 pt-4">
                {selected.kind === 'hopetown' && (
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 text-sm font-semibold text-[#82ECE4]">
                      <HomeIcon className="h-4 w-4" />
                      <span>{selected.npcName} · Sheltered Sanctuary</span>
                    </div>
                    <dl className="grid grid-cols-2 gap-3 text-xs">
                      <div>
                        <dt className="text-[#9E9588]">Outer Defenses</dt>
                        <dd className="mt-0.5 font-mono text-sm font-semibold text-[#F5BE49]">
                          {hud.hopeTownDefenseLevel === 0
                            ? 'Shattered (0/3)'
                            : `Patched Lv ${hud.hopeTownDefenseLevel}/3`}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[#9E9588]">Day {hud.day} Supply</dt>
                        <dd
                          className={`mt-0.5 font-mono text-sm font-semibold ${
                            hopeTownDailyReady
                              ? 'text-[#6BE694]'
                              : 'text-[#A99F91]'
                          }`}
                        >
                          {hopeTownDailyReady
                            ? 'Ready to Claim'
                            : 'Claimed Today'}
                        </dd>
                      </div>
                    </dl>
                    <p className="text-xs leading-relaxed text-[#CFC6B8]">
                      Every wasteland day, HopeTown citizens offer either a{' '}
                      <strong>Daily Coin Stipend + Hull Patch</strong> or free{' '}
                      <strong>Relief Goods</strong> worth 880–1,000 Coins upon
                      delivery.
                    </p>
                  </div>
                )}

                {selected.kind === 'town' && (
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 text-sm font-semibold text-[#F5BE49]">
                      <TruckIcon className="h-4 w-4" />
                      <span>
                        {selected.npcName} · Freight Exchange (800–1,000 Coins)
                      </span>
                    </div>
                    {selected.townSpecialtyGoods && (
                      <div className="text-xs text-[#CFC6B8]">
                        Exports:{' '}
                        <strong className="text-[#F2EDE4]">
                          {selected.townSpecialtyGoods.join(', ')}
                        </strong>
                      </div>
                    )}
                    {cargoForSelected.length > 0 ? (
                      <div className="rounded-md border border-[#6BE694]/35 bg-[#1B261E] p-3 text-xs text-[#C7F5D6]">
                        You are carrying{' '}
                        <strong>{cargoForSelected.length}</strong> shipment
                        {cargoForSelected.length > 1 ? 's' : ''} bound here (
                        <span className="font-mono font-bold text-[#F5BE49]">
                          +
                          {cargoForSelected
                            .reduce((s, c) => s + c.payout, 0)
                            .toLocaleString()}{' '}
                          Coins
                        </span>
                        ). Pull alongside during intermission and press E to
                        deliver!
                      </div>
                    ) : (
                      <p className="text-xs leading-relaxed text-[#BFB6A8]">
                        Pull alongside during intermission to pick up freight
                        contracts paying{' '}
                        <strong className="text-[#F5BE49]">
                          800–1,000 Coins
                        </strong>{' '}
                        when hauled to another trading town on the circle.
                      </p>
                    )}
                  </div>
                )}

                {selected.kind === 'warehouse' && (
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 text-sm font-semibold text-[#F6F2EA]">
                      <PackageIcon className="h-4 w-4 text-[#F5BE49]" />
                      <span>Warehouse Vault · Tier {selected.warehouseTier}</span>
                    </div>
                    <dl className="grid grid-cols-2 gap-3 text-xs">
                      <div>
                        <dt className="text-[#9E9588]">Estimated Haul</dt>
                        <dd className="mt-0.5 font-mono text-sm font-bold text-[#F5BE49] tabular-nums">
                          {(selected.warehouseLootMin ?? 170) + waveLootBonus} –{' '}
                          {(selected.warehouseLootMax ?? 230) + waveLootBonus}{' '}
                          Coins
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[#9E9588]">Vault Status</dt>
                        <dd
                          className={`mt-0.5 font-mono text-sm font-semibold ${
                            selectedStocked ? 'text-[#6BE694]' : 'text-[#A99F91]'
                          }`}
                        >
                          {selectedStocked
                            ? 'Stocked'
                            : `Restocks in ${selectedRestockLeft}w`}
                        </dd>
                      </div>
                    </dl>
                    {!hud.crew.pillagerAboard && (
                      <div className="flex items-start gap-2 rounded-md border border-[#E89020]/30 bg-[#231E18] p-3 text-xs leading-relaxed text-[#E6CFA8]">
                        <LockIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#E89020]" />
                        <span>
                          Recruit the <strong>Pillager</strong> at Rustbelt
                          Switchyard (1,560 m) to breach warehouse shutters.
                        </span>
                      </div>
                    )}
                  </div>
                )}

                {selected.kind === 'outpost' && (
                  <div className="space-y-2.5">
                    <div className="flex items-center gap-2 text-sm font-semibold text-[#F6F2EA]">
                      <UserIcon className="h-4 w-4 text-[#6BE694]" />
                      <span>{selected.npcName}</span>
                    </div>
                    <div className="text-xs text-[#AFA598]">
                      {selected.npcRole}
                    </div>
                    <p className="text-xs leading-relaxed text-[#CFC6B8]">
                      {selected.npcId === 'survivor'
                        ? 'Eli is riding in your cab plotting live circular ring positions and waypoints.'
                        : selected.npcId === 'pillager'
                          ? hud.crew.pillagerAboard
                            ? 'Krag is aboard your footplate and ready to breach any stocked warehouse.'
                            : 'Recruit Krag during intermission to unlock Warehouse Raiding.'
                          : selected.npcId === 'ordnance'
                            ? hud.crew.ordnanceAboard
                              ? 'Sgt. Korr is aboard (+15% weapon damage & 25% faster reloads). Visit here for free full-ammo resupplies.'
                              : 'Recruit Sgt. Victor Korr for permanent +15% weapon damage, 25% faster reloads, and free full-ammo refills.'
                            : selected.npcId === 'medic'
                              ? hud.crew.medicAboard
                                ? 'Dr. Lind is aboard (+4 Hull HP every 4s). Visit here once per day for a free +60 HP hull patch.'
                                : 'Recruit Dr. Mara Lind for passive auto hull repair plus a free +60 HP emergency patch every day.'
                              : 'Pull alongside during intermission for 50%-off hull repairs and a free Steam Boiler tune-up.'}
                    </p>
                  </div>
                )}
              </div>

              {/* Active Cargo Manifest Box */}
              {hud.activeCargo.length > 0 && (
                <div className="mt-4 border-t border-[#F2EDE4]/10 pt-4">
                  <div className="flex items-center justify-between text-xs font-semibold text-[#D6CEC2]">
                    <span>Active Freight Manifest</span>
                    <span className="font-mono text-[#6BE694]">
                      {hud.activeCargo.length} / 2 Loaded
                    </span>
                  </div>
                  <div className="mt-2 space-y-1.5">
                    {hud.activeCargo.map((c) => {
                      const dest = LOCATIONS[c.destinationId];
                      return (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => setSelectedId(c.destinationId)}
                          className="flex w-full items-center justify-between gap-2 rounded border border-[#6BE694]/25 bg-[#1B221D] px-3 py-2 text-left text-xs transition-colors hover:border-[#6BE694]/60 cursor-pointer"
                        >
                          <div className="min-w-0 truncate">
                            <span className="font-semibold text-[#F2EDE4]">
                              {c.goodsName}
                            </span>
                            <span className="text-[#9E9588]">
                              {' '}
                              → {dest.name}
                            </span>
                          </div>
                          <span className="font-mono font-bold text-[#F5BE49] shrink-0 tabular-nums">
                            +{c.payout}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Action Area: Set Waypoint / Interact */}
            <div className="mt-5 space-y-2.5 border-t border-[#F2EDE4]/10 pt-4">
              {isNearby ? (
                <>
                  <div className="flex items-center gap-2 text-xs font-medium text-[#6BE694]">
                    <CheckIcon className="h-3.5 w-3.5" />
                    <span>Your E2 locomotive is pulled alongside here</span>
                  </div>
                  {isIntermission && hud.interactPromptLabel && (
                    <button
                      type="button"
                      onClick={onInteractHere}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-[#E89020] px-4 py-3 text-sm font-semibold text-[#161412] transition-colors hover:bg-[#F3A033] whitespace-nowrap cursor-pointer"
                    >
                      <span>{hud.interactPromptLabel}</span>
                    </button>
                  )}
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => onSetWaypoint(selectedId)}
                    className={`inline-flex w-full items-center justify-center gap-2 rounded-md px-4 py-3 text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      isWaypoint
                        ? 'border border-[#E89020]/60 bg-[#2A2218] text-[#F5BE49] hover:bg-[#352A1D]'
                        : 'bg-[#E89020] text-[#161412] hover:bg-[#F3A033]'
                    }`}
                  >
                    <CompassIcon className="h-4 w-4" />
                    <span>
                      {isWaypoint
                        ? 'Clear Navigation Waypoint'
                        : `Set Waypoint: ${selected.name}`}
                    </span>
                  </button>
                  <p className="text-center text-xs text-[#9E9588]">
                    Shortest route: drive{' '}
                    {deltaMeters >= 0
                      ? 'Clockwise (Hold D)'
                      : 'Counter-Clockwise (Hold A)'}
                    .
                  </p>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Bottom Crew & Daily Status Footer */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#F2EDE4]/10 bg-[#161514] px-6 py-3 text-xs">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[#BDB4A6]">
            <span className="font-semibold text-[#E5DFD5]">E2 Crew</span>
            <span>
              Eli:{' '}
              <strong className="text-[#6BE694]">Aboard</strong>
            </span>
            <span aria-hidden="true" className="text-[#565048]">·</span>
            <span>
              Krag:{' '}
              <strong
                className={
                  hud.crew.pillagerAboard ? 'text-[#F5BE49]' : 'text-[#8E867B]'
                }
              >
                {hud.crew.pillagerAboard ? 'Aboard' : '1,560m'}
              </strong>
            </span>
            <span aria-hidden="true" className="text-[#565048]">·</span>
            <span>
              Sgt. Korr:{' '}
              <strong
                className={
                  hud.crew.ordnanceAboard ? 'text-[#FF9E40]' : 'text-[#8E867B]'
                }
              >
                {hud.crew.ordnanceAboard ? 'Aboard' : '5,100m'}
              </strong>
            </span>
            <span aria-hidden="true" className="text-[#565048]">·</span>
            <span>
              Dr. Lind:{' '}
              <strong
                className={
                  hud.crew.medicAboard ? 'text-[#6BE694]' : 'text-[#8E867B]'
                }
              >
                {hud.crew.medicAboard ? 'Aboard' : '6,800m'}
              </strong>
            </span>
          </div>
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1.5 text-[#82ECE4]">
              <SunIcon className="h-3.5 w-3.5" />
              <span>
                HopeTown Day {hud.day}:{' '}
                {hopeTownDailyReady ? 'Supply Ready' : 'Claimed'}
              </span>
            </span>
            <span className="inline-flex items-center gap-1.5 font-mono text-[#F5BE49] tabular-nums">
              <ShieldIcon className="h-3.5 w-3.5" />
              <span>{hud.coins.toLocaleString()} Coins</span>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
