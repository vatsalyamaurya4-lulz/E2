import { useState } from 'react';
import {
  getRingChartCoords,
  getWarehouseRestockRemaining,
  isWarehouseStocked,
  LOCATION_ORDER,
  LOCATIONS,
  LOCOMOTIVES,
  LOOP_CIRCUMFERENCE_METERS,
  ORGANIC_LOOP_SVG_PATH,
  RIVER_CROSSINGS,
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
  TrainIcon,
  TruckIcon,
  UserIcon,
} from './Icons';

interface WorldMapModalProps {
  hud: HudSnapshot;
  onClose: () => void;
  onSetWaypoint: (targetId: LocationId | null) => void;
  onInteractHere: () => void;
}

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
  cinder_warehouse: 'Hillcrest',
  grand_trainyard: 'Trainyard',
  ordnance_outpost: 'Ordnance',
  saltflats_town: 'Sunmeadow',
  blackwater_warehouse: 'Silver Rapids',
  pinecrest_town: 'Pinecrest',
  clinic_outpost: 'St. Jude',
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
  const activeLoco = LOCOMOTIVES[hud.locomotiveId];

  const trainPt = getRingChartCoords(hud.trainPositionMeters);
  const spawnPt = getRingChartCoords(0);
  const pinePt = getRingChartCoords(LOCATIONS.pinecrest_town.distanceMeters);
  const oceanBuiltRatio = Math.min(
    1,
    hud.oceanQuest.trackBuiltMeters / Math.max(1, hud.oceanTotalMeters)
  );
  const cureIslandX = pinePt.x - 16;
  const cureIslandY = -20;
  const builtTipX = pinePt.x + (cureIslandX - pinePt.x) * oceanBuiltRatio;
  const builtTipY = pinePt.y + (cureIslandY - pinePt.y) * oceanBuiltRatio;
  const oceanTrainRatio = Math.min(
    1,
    hud.oceanTrainMeters / Math.max(1, hud.oceanTotalMeters)
  );
  const oceanTrainX = pinePt.x + (cureIslandX - pinePt.x) * oceanTrainRatio;
  const oceanTrainY = pinePt.y + (cureIslandY - pinePt.y) * oceanTrainRatio;

  const deltaMeters = signedRingDeltaMeters(
    hud.trainPositionMeters,
    selected.distanceMeters
  );
  const absMeters = Math.abs(deltaMeters);
  const directionText = isNearby
    ? 'Alongside Platform Now'
    : deltaMeters >= 0
      ? `${absMeters.toLocaleString()} m Ahead (Drive D)`
      : `${absMeters.toLocaleString()} m Astern (Reverse A)`;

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
              Countryside Trunk Line Navigation Chart
            </h2>
            <p className="mt-0.5 text-sm text-[#AFA598]">
              14,400 m continuous grassy valley railway loop · 17 stops, 5 river bridges,
              HopeTown, 6 full towns &amp; Grand Iron Trainyard.
            </p>
          </div>

          <div className="flex items-center gap-5">
            <div className="text-right">
              <div className="text-xs text-[#AFA598]">
                Day {hud.day} · {activeLoco.shortName} Position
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
          {/* Left: Organic Continuous Winding Railway Chart */}
          <div className="relative border-b border-[#F2EDE4]/10 bg-[#151412] p-5 lg:col-span-7 lg:border-r lg:border-b-0">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#A99F91]">
              <span>Click any stop along the continuous loop to inspect or pin a waypoint</span>
              <div className="flex flex-wrap items-center gap-2.5 font-mono">
                <span className="text-[#5CD6CE]">HopeTown</span>
                <span aria-hidden="true" className="text-[#565048]">·</span>
                <span className="text-[#F5BE49]">6 Towns</span>
                <span aria-hidden="true" className="text-[#565048]">·</span>
                <span className="text-[#9AC6FF]">Trainyard</span>
                <span aria-hidden="true" className="text-[#565048]">·</span>
                <span className="text-[#6BE694]">Outposts</span>
                <span aria-hidden="true" className="text-[#565048]">·</span>
                <span className="text-[#D99B52]">Warehouses</span>
              </div>
            </div>

            <div className="relative mx-auto aspect-[16/10.5] max-h-[540px] w-full overflow-hidden rounded-md border border-[#8AD68A]/20 bg-[#1B2A1A]">
              <svg
                viewBox="-22 -28 202 146"
                preserveAspectRatio="xMidYMid meet"
                className="h-full w-full select-none"
                role="img"
                aria-label="Continuous winding 14400 meter countryside railway loop with Northern 30000 meter Ocean Causeway from Pinecrest to Cure Island"
              >
                {/* Northern Ocean Basin above the countryside valley */}
                <rect
                  x={-26}
                  y={-32}
                  width={210}
                  height={33}
                  fill="#123E59"
                  opacity="0.88"
                />
                <path
                  d="M -26 1 Q 18 -3 56 2 T 136 -1 T 186 2"
                  fill="none"
                  stroke="#5FA8B8"
                  strokeWidth="1.2"
                  opacity="0.45"
                />
                <text
                  x={122}
                  y={-18}
                  fontSize="2.7"
                  fontWeight="700"
                  fill="#8BD8F2"
                  fontFamily="monospace"
                  opacity="0.85"
                >
                  NORTHERN OCEAN · 30,000 m CROSSING
                </text>
                {/* Survey gridlines */}
                <g
                  fill="none"
                  stroke="rgba(195, 238, 175, 0.06)"
                  strokeWidth="0.35"
                >
                  {[0, 32, 64, 96, 128, 160].map((gx) => (
                    <line key={`gx-${gx}`} x1={gx} y1={-8} x2={gx} y2={116} />
                  ))}
                  {[0, 27, 54, 81, 108].map((gy) => (
                    <line key={`gy-${gy}`} x1={-16} y1={gy} x2={176} y2={gy} />
                  ))}
                </g>

                {/* Topographic contour ridges in grassy valley interior */}
                <g
                  fill="none"
                  stroke="rgba(130, 204, 118, 0.16)"
                  strokeWidth="0.45"
                >
                  <path d="M 48 40 C 62 32, 92 34, 108 46 C 118 55, 108 71, 86 72 C 62 73, 40 58, 48 40 Z" />
                  <path d="M 59 46 C 70 40, 88 42, 98 50 C 103 56, 95 65, 81 65 C 67 65, 53 56, 59 46 Z" />
                </g>

                {/* Meandering Rivers crossing the track at the 5 River Crossings */}
                {RIVER_CROSSINGS.map((rv) => {
                  const pt = getRingChartCoords(rv.distanceMeters);
                  const pOuterX = pt.x + pt.nx * 24;
                  const pOuterY = pt.y + pt.ny * 24;
                  const pInnerX = pt.x - pt.nx * 26;
                  const pInnerY = pt.y - pt.ny * 26;
                  const c1x = pt.x + pt.nx * 11 + pt.tx * 7;
                  const c1y = pt.y + pt.ny * 11 + pt.ty * 7;
                  const c2x = pt.x - pt.nx * 12 - pt.tx * 7;
                  const c2y = pt.y - pt.ny * 12 - pt.ty * 7;
                  return (
                    <g key={rv.id} pointerEvents="none">
                      <path
                        d={`M ${pOuterX.toFixed(1)} ${pOuterY.toFixed(1)} Q ${c1x.toFixed(1)} ${c1y.toFixed(1)} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)} Q ${c2x.toFixed(1)} ${c2y.toFixed(1)} ${pInnerX.toFixed(1)} ${pInnerY.toFixed(1)}`}
                        fill="none"
                        stroke={rv.shallowColor}
                        strokeWidth="4.4"
                        strokeLinecap="round"
                        opacity="0.45"
                      />
                      <path
                        d={`M ${pOuterX.toFixed(1)} ${pOuterY.toFixed(1)} Q ${c1x.toFixed(1)} ${c1y.toFixed(1)} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)} Q ${c2x.toFixed(1)} ${c2y.toFixed(1)} ${pInnerX.toFixed(1)} ${pInnerY.toFixed(1)}`}
                        fill="none"
                        stroke={rv.waterColor}
                        strokeWidth="2.4"
                        strokeLinecap="round"
                        opacity="0.85"
                      />
                    </g>
                  );
                })}

                {/* Center Cartographic Stamp */}
                <g textAnchor="middle" pointerEvents="none">
                  <text
                    x={80}
                    y={46}
                    fontSize="2.7"
                    fill="#9E9588"
                    fontFamily="monospace"
                  >
                    CONTINUOUS TRUNK LOOP
                  </text>
                  <text
                    x={80}
                    y={52.5}
                    fontSize="5.2"
                    fontWeight="700"
                    fill="#E5DFD5"
                    fontFamily="monospace"
                  >
                    14,400 m
                  </text>
                  <text
                    x={80}
                    y={57.8}
                    fontSize="2.6"
                    fill="#E89020"
                    fontFamily="monospace"
                  >
                    NO DEAD ENDS · D Forward / A Reverse
                  </text>
                  <text
                    x={80}
                    y={62.4}
                    fontSize="2.5"
                    fill="#6BE694"
                    fontFamily="monospace"
                  >
                    Day {hud.day} · {hud.deliveriesCompleted} Deliveries · 5 Bridges
                  </text>
                </g>

                {/* Active Cargo Delivery dashed route chords */}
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
                      stroke="rgba(107, 230, 148, 0.48)"
                      strokeWidth="0.7"
                      strokeDasharray="2.2 1.4"
                    />
                  );
                })}

                {/* ORGANIC CLOSED CONTINUOUS RAILWAY LINE */}
                <path
                  d={ORGANIC_LOOP_SVG_PATH}
                  fill="none"
                  stroke="rgba(10, 9, 8, 0.9)"
                  strokeWidth="4.1"
                  strokeLinejoin="round"
                />
                <path
                  d={ORGANIC_LOOP_SVG_PATH}
                  fill="none"
                  stroke="rgba(214, 198, 174, 0.36)"
                  strokeWidth="2.1"
                  strokeDasharray="1.1 1.5"
                />
                <path
                  d={ORGANIC_LOOP_SVG_PATH}
                  fill="none"
                  stroke="#A3AAB0"
                  strokeWidth="0.65"
                />

                {/* 30,000m Northern Ocean Railway Spur from Pinecrest to Cure Sanctuary Island */}
                <g pointerEvents="none">
                  {/* Blueprint planned line */}
                  <line
                    x1={pinePt.x}
                    y1={pinePt.y}
                    x2={cureIslandX}
                    y2={cureIslandY}
                    stroke="rgba(140, 224, 255, 0.42)"
                    strokeWidth="1.4"
                    strokeDasharray="2 1.6"
                  />
                  {/* Built ocean viaduct track */}
                  <line
                    x1={pinePt.x}
                    y1={pinePt.y}
                    x2={builtTipX}
                    y2={builtTipY}
                    stroke="#F5BE49"
                    strokeWidth="2.1"
                    strokeLinecap="round"
                  />
                  {/* Return Loop parallel emerald arc when sections are built */}
                  {hud.oceanQuest.returnLoopBuilt > 0 && (
                    <path
                      d={`M ${cureIslandX} ${cureIslandY} C ${cureIslandX - 9} ${cureIslandY - 6}, ${cureIslandX - 11} ${cureIslandY + 7}, ${pinePt.x - 4.5} ${pinePt.y - 1}`}
                      fill="none"
                      stroke="#6BE694"
                      strokeWidth="1.35"
                      strokeDasharray={
                        hud.oceanQuest.returnLoopBuilt >= hud.oceanReturnLoopTarget
                          ? undefined
                          : '2 1.4'
                      }
                    />
                  )}
                  {/* Cure Sanctuary Island Marker */}
                  <circle
                    cx={cureIslandX}
                    cy={cureIslandY}
                    r={4.2}
                    fill={hud.oceanQuest.cureClaimed ? '#3FC479' : '#1E6B5A'}
                    stroke="#8EF2B3"
                    strokeWidth="0.85"
                  />
                  <text
                    x={cureIslandX + 6}
                    y={cureIslandY - 1}
                    fontSize="2.8"
                    fontWeight="700"
                    fill="#9BF5BC"
                    fontFamily="monospace"
                  >
                    Cure Island (30,000m)
                  </text>
                  <text
                    x={cureIslandX + 6}
                    y={cureIslandY + 2.6}
                    fontSize="2.2"
                    fill="#BCE8FF"
                    fontFamily="monospace"
                  >
                    {hud.oceanQuest.trackBuiltMeters.toLocaleString()}m built
                    {hud.oceanQuest.returnLoopBuilt > 0
                      ? ` · Loop ${hud.oceanQuest.returnLoopBuilt}/${hud.oceanReturnLoopTarget}`
                      : ''}
                  </text>
                </g>

                {/* Railway Bridge Markers */}
                {RIVER_CROSSINGS.map((rv) => {
                  const pt = getRingChartCoords(rv.distanceMeters);
                  const bx1 = pt.x - pt.tx * 2.2;
                  const by1 = pt.y - pt.ty * 2.2;
                  const bx2 = pt.x + pt.tx * 2.2;
                  const by2 = pt.y + pt.ty * 2.2;
                  return (
                    <g key={`br-${rv.id}`} pointerEvents="none">
                      <line
                        x1={bx1}
                        y1={by1}
                        x2={bx2}
                        y2={by2}
                        stroke="#D8B376"
                        strokeWidth="2.2"
                        strokeLinecap="butt"
                      />
                    </g>
                  );
                })}

                {/* 0m Railhead Origin Marker */}
                <g pointerEvents="none">
                  <circle
                    cx={spawnPt.x}
                    cy={spawnPt.y}
                    r={1.9}
                    fill="#7A7368"
                    stroke="#141312"
                    strokeWidth="0.55"
                  />
                  <text
                    x={spawnPt.x + spawnPt.nx * 5.2}
                    y={spawnPt.y + spawnPt.ny * 5.2}
                    textAnchor="middle"
                    fontSize="2.5"
                    fill="#A99F91"
                    fontFamily="monospace"
                  >
                    0m Start
                  </text>
                </g>

                {/* All 17 Clickable Locations along the organic loop */}
                {LOCATION_ORDER.map((id) => {
                  const loc = LOCATIONS[id];
                  const pt = getRingChartCoords(loc.distanceMeters);
                  const labelOffset =
                    id === 'grand_trainyard' || id === 'ordnance_outpost'
                      ? 8.5
                      : 7.4;
                  const labelPt = getRingChartCoords(
                    loc.distanceMeters,
                    labelOffset
                  );
                  const active = id === selectedId;
                  const pinned = id === hud.waypointLocationId;
                  const isHope = loc.kind === 'hopetown';
                  const isTown = loc.kind === 'town';
                  const isWarehouse = loc.kind === 'warehouse';
                  const isTrainyard = loc.kind === 'trainyard';
                  const stocked = isWarehouse
                    ? isWarehouseStocked(id, hud.warehouses, hud.wave)
                    : false;
                  const isCargoTarget = hud.activeCargo.some(
                    (c) => c.destinationId === id
                  );

                  const anchor =
                    Math.abs(pt.nx) < 0.28
                      ? 'middle'
                      : pt.nx > 0
                        ? 'start'
                        : 'end';
                  const labelNudgeY =
                    Math.abs(pt.nx) < 0.28 ? (pt.ny > 0 ? 2.6 : -0.6) : 1.0;

                  return (
                    <g
                      key={id}
                      onClick={() => setSelectedId(id)}
                      className="cursor-pointer"
                    >
                      {isCargoTarget && (
                        <circle
                          cx={pt.x}
                          cy={pt.y}
                          r={5.8}
                          fill="rgba(107, 230, 148, 0.18)"
                          stroke="#6BE694"
                          strokeWidth="0.7"
                        />
                      )}

                      {isHope && hopeTownDailyReady && (
                        <circle
                          cx={pt.x}
                          cy={pt.y}
                          r={6.6}
                          fill="rgba(92, 214, 206, 0.16)"
                          stroke="#5CD6CE"
                          strokeWidth="0.7"
                        />
                      )}

                      {isTrainyard && (
                        <circle
                          cx={pt.x}
                          cy={pt.y}
                          r={5.8}
                          fill="rgba(154, 198, 255, 0.14)"
                          stroke="#7EB5FF"
                          strokeWidth="0.65"
                        />
                      )}

                      {pinned && (
                        <circle
                          cx={pt.x}
                          cy={pt.y}
                          r={6.2}
                          fill="rgba(232, 144, 32, 0.16)"
                          stroke="#E89020"
                          strokeWidth="0.7"
                        />
                      )}

                      {active && (
                        <circle
                          cx={pt.x}
                          cy={pt.y}
                          r={5.0}
                          fill="none"
                          stroke="#F6F2EA"
                          strokeWidth="0.6"
                          strokeDasharray="1.4 0.9"
                        />
                      )}

                      {isHope ? (
                        <polygon
                          points={`${pt.x},${pt.y - 4.2} ${pt.x + 3.8},${pt.y - 1.4} ${pt.x + 2.6},${pt.y + 3.6} ${pt.x - 2.6},${pt.y + 3.6} ${pt.x - 3.8},${pt.y - 1.4}`}
                          fill="#5CD6CE"
                          stroke="#141312"
                          strokeWidth="0.75"
                        />
                      ) : isTrainyard ? (
                        <polygon
                          points={`${pt.x - 3.6},${pt.y - 2.6} ${pt.x + 3.6},${pt.y - 2.6} ${pt.x + 3.6},${pt.y + 2.6} ${pt.x - 3.6},${pt.y + 2.6}`}
                          fill="#7EB5FF"
                          stroke="#141312"
                          strokeWidth="0.75"
                        />
                      ) : isTown ? (
                        <polygon
                          points={`${pt.x},${pt.y - 3.5} ${pt.x + 3.5},${pt.y} ${pt.x},${pt.y + 3.5} ${pt.x - 3.5},${pt.y}`}
                          fill={isCargoTarget ? '#6BE694' : '#E89020'}
                          stroke="#141312"
                          strokeWidth="0.7"
                        />
                      ) : isWarehouse ? (
                        <rect
                          x={pt.x - 2.7}
                          y={pt.y - 2.7}
                          width={5.4}
                          height={5.4}
                          rx={0.6}
                          fill={stocked ? '#D9A036' : '#4E4943'}
                          stroke="#141312"
                          strokeWidth="0.7"
                        />
                      ) : (
                        <circle
                          cx={pt.x}
                          cy={pt.y}
                          r={2.9}
                          fill="#3C9A6E"
                          stroke="#141312"
                          strokeWidth="0.7"
                        />
                      )}

                      {isWarehouse && (
                        <text
                          x={pt.x}
                          y={pt.y + 1.0}
                          textAnchor="middle"
                          fontSize="2.8"
                          fontWeight="700"
                          fill="#141312"
                          fontFamily="monospace"
                        >
                          {loc.warehouseTier}
                        </text>
                      )}

                      <text
                        x={labelPt.x}
                        y={labelPt.y + labelNudgeY}
                        textAnchor={anchor}
                        fontSize={isHope || isTrainyard ? '3.3' : '2.85'}
                        fontWeight={
                          active || isHope || isTrainyard || isCargoTarget
                            ? '700'
                            : '600'
                        }
                        fill={
                          active
                            ? '#F6F2EA'
                            : isHope
                              ? '#82ECE4'
                              : isTrainyard
                                ? '#A8CFFF'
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

                {/* LIVE LOCOMOTIVE POSITION MARKER */}
                <g pointerEvents="none">
                  {(() => {
                    const lx =
                      hud.playMode === 'OCEAN_LINE' ? oceanTrainX : trainPt.x;
                    const ly =
                      hud.playMode === 'OCEAN_LINE' ? oceanTrainY : trainPt.y;
                    return (
                      <>
                        <circle
                          cx={lx}
                          cy={ly}
                          r={4.5}
                          fill="rgba(232, 144, 32, 0.28)"
                          stroke="#E89020"
                          strokeWidth="0.75"
                        />
                        <circle
                          cx={lx}
                          cy={ly}
                          r={2.3}
                          fill="#F5BE49"
                          stroke="#141312"
                          strokeWidth="0.6"
                        />
                        <rect
                          x={lx - 6.8}
                          y={ly - 8.4}
                          width={13.6}
                          height={3.8}
                          rx={0.7}
                          fill="#E89020"
                        />
                        <text
                          x={lx}
                          y={ly - 5.6}
                          textAnchor="middle"
                          fontSize="2.4"
                          fontWeight="800"
                          fill="#141312"
                          fontFamily="monospace"
                        >
                          {activeLoco.shortName}
                        </text>
                      </>
                    );
                  })()}
                </g>
              </svg>
            </div>
          </div>

          {/* Right: Location Dossier, Shortest-Path Routing & Active Cargo */}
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
                {selected.kind === 'trainyard' && (
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 text-sm font-semibold text-[#9AC6FF]">
                      <TrainIcon className="h-4 w-4" />
                      <span>{selected.npcName} · Heavy Locomotive Depot</span>
                    </div>
                    <p className="text-xs leading-relaxed text-[#CFC6B8]">
                      Buy late-game heavy locomotives using freight profits:
                    </p>
                    <ul className="space-y-1.5 text-xs text-[#D6CEC2]">
                      <li>
                        <strong className="text-[#E5DFD5]">E1 (Gray)</strong> ·{' '}
                        <span className="font-mono text-[#F5BE49]">2,000 Coins</span> — +1
                        extra upgrade level on every train upgrade (Lv 26 max)
                      </li>
                      <li>
                        <strong className="text-[#9AC6FF]">Caledonian 812 Class</strong> ·{' '}
                        <span className="font-mono text-[#F5BE49]">5,000 Coins</span> — E1
                        buffs + 230 km/h top speed &amp; coal tender
                      </li>
                      <li>
                        <strong className="text-[#82E0A6]">GWR Pannier Tank</strong> ·{' '}
                        <span className="font-mono text-[#F5BE49]">5,000 Coins</span> — E1
                        buffs + extra twin nose cannons &amp; 4 cargo car limit
                      </li>
                      <li>
                        <strong className="text-[#FF857A]">Black V</strong> ·{' '}
                        <span className="font-mono text-[#F5BE49]">10,000 Coins</span> —{' '}
                        +220 km/h speed bonus, Lv 26 upgrades, 3 cargo cars &amp; 4-6-0
                        gloss-black tender
                      </li>
                    </ul>
                  </div>
                )}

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
                    <div className="flex items-center justify-between rounded border border-[#F2EDE4]/10 bg-[#201E1C] px-3 py-2 text-xs">
                      <span className="text-[#AFA598]">Torn Paper Note</span>
                      <span
                        className={`font-semibold ${
                          hud.collectedPaperTowns.includes(selected.id)
                            ? 'text-[#6BE694]'
                            : 'text-[#F5BE49]'
                        }`}
                      >
                        {hud.collectedPaperTowns.includes(selected.id)
                          ? `Collected ("${selected.paperFragment ?? ''}")`
                          : 'Hidden in Town — Walk to Find'}
                      </span>
                    </div>
                    {cargoForSelected.length > 0 ? (
                      <div className="rounded-md border border-[#6BE694]/35 bg-[#1B261E] p-3 text-xs text-[#C7F5D6]">
                        You are hauling{' '}
                        <strong>{cargoForSelected.length}</strong> coupled car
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
                        Pull alongside during intermission to couple freight cars
                        paying{' '}
                        <strong className="text-[#F5BE49]">
                          800–1,000 Coins
                        </strong>{' '}
                        per contract when hauled to another town along the loop.
                      </p>
                    )}
                    {selected.id === 'pinecrest_town' && (
                      <div className="rounded-md border border-[#5FA8B8]/40 bg-[#13222A] p-3 text-xs text-[#CBE9F5]">
                        <div className="font-semibold text-[#8CE6FF]">
                          Northern Ocean Railroad (30,000 m)
                        </div>
                        <div className="mt-1 font-mono text-[#E8F6FC] tabular-nums">
                          Track Built:{' '}
                          {hud.oceanQuest.trackBuiltMeters.toLocaleString()} /{' '}
                          {hud.oceanTotalMeters.toLocaleString()} m
                          {hud.oceanQuest.cureClaimed
                            ? ` · Cure Claimed · Loop ${hud.oceanQuest.returnLoopBuilt}/${hud.oceanReturnLoopTarget}`
                            : ''}
                        </div>
                        <p className="mt-1 text-[11px] text-[#9AC2D2]">
                          Pull alongside Pinecrest Depot and launch north to build track across the ocean to Cure Island.
                        </p>
                      </div>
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
                          Recruit <strong>Krag (Pillager)</strong> at Rustbelt
                          Switchyard (3,080 m) to enter warehouse raids together.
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
                        ? 'Eli is riding in your cab plotting live route positions, bridges, and waypoints.'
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
                    <span>Coupled Cargo Cars</span>
                    <span className="font-mono text-[#6BE694]">
                      {hud.activeCargo.length} / {hud.maxCargoCapacity} Coupled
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
                    <span>Your {activeLoco.shortName} is pulled alongside here</span>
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
                      ? 'Forward (Hold D)'
                      : 'Reverse (Hold A)'}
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
            <span className="font-semibold text-[#E5DFD5]">
              {activeLoco.shortName} Crew
            </span>
            <span>
              Eli: <strong className="text-[#6BE694]">Aboard</strong>
            </span>
            <span aria-hidden="true" className="text-[#565048]">·</span>
            <span>
              Krag:{' '}
              <strong
                className={
                  hud.crew.pillagerAboard ? 'text-[#F5BE49]' : 'text-[#8E867B]'
                }
              >
                {hud.crew.pillagerAboard ? 'Aboard' : '3,080m'}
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
                {hud.crew.ordnanceAboard ? 'Aboard' : '10,580m'}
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
                {hud.crew.medicAboard ? 'Aboard' : '13,640m'}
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
