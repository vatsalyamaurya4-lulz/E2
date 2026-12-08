import { useState } from 'react';
import {
  getChartCoordsAtMeters,
  getWarehouseRestockRemaining,
  isWarehouseStocked,
  LOCATION_ORDER,
  LOCATIONS,
  ROUTE_CHART_POINTS,
  TRACK_MAX_METERS,
} from '../game/catalog';
import type { HudSnapshot, LocationId } from '../game/types';
import {
  CheckIcon,
  CloseIcon,
  CompassIcon,
  LockIcon,
  PackageIcon,
  UserIcon,
} from './Icons';

interface WorldMapModalProps {
  hud: HudSnapshot;
  onClose: () => void;
  onSetWaypoint: (targetId: LocationId | null) => void;
  onInteractHere: () => void;
}

export function WorldMapModal({
  hud,
  onClose,
  onSetWaypoint,
  onInteractHere,
}: WorldMapModalProps) {
  const defaultSelected: LocationId =
    hud.nearbyLocationId ?? hud.waypointLocationId ?? 'rustbelt_switchyard';
  const [selectedId, setSelectedId] = useState<LocationId>(defaultSelected);

  const selected = LOCATIONS[selectedId];
  const isNearby = selectedId === hud.nearbyLocationId;
  const isWaypoint = selectedId === hud.waypointLocationId;
  const isIntermission = hud.wavePhase === 'COOLDOWN';

  const trainPoint = getChartCoordsAtMeters(hud.trainPositionMeters);
  const routePolyline = ROUTE_CHART_POINTS.map((pt) => `${pt.x},${pt.y}`).join(' ');

  const deltaMeters = selected.distanceMeters - hud.trainPositionMeters;
  const absMeters = Math.abs(deltaMeters);
  const directionText = isNearby
    ? 'Alongside Station Now'
    : deltaMeters > 0
      ? `${absMeters.toLocaleString()} m East (Drive D)`
      : `${absMeters.toLocaleString()} m West (Reverse A)`;

  const selectedStocked =
    selected.kind === 'warehouse'
      ? isWarehouseStocked(selected.id, hud.warehouses, hud.wave)
      : false;
  const selectedRestockLeft =
    selected.kind === 'warehouse'
      ? getWarehouseRestockRemaining(selected.id, hud.warehouses, hud.wave)
      : 0;
  const waveLootBonus = Math.max(0, hud.wave - 1) * 18;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#0D0C0B]/82 p-4 md:p-8 backdrop-blur-xs">
      <div className="flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-lg border border-[#F2EDE4]/14 bg-[#1B1918] text-[#F2EDE4] shadow-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#F2EDE4]/10 px-6 py-4">
          <div>
            <h2 className="font-display text-3xl font-bold tracking-tight text-[#F6F2EA]">
              Wasteland Railway Navigation Chart
            </h2>
            <p className="mt-0.5 text-sm text-[#AFA598]">
              2,450 m continuous iron corridor · Drive your E2 along the rails
              with D / A and set a waypoint to track distance on your HUD.
            </p>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-right">
              <div className="text-xs text-[#AFA598]">Live Position</div>
              <div className="font-mono text-sm font-semibold text-[#F5BE49] tabular-nums">
                {hud.trainPositionMeters.toLocaleString()} m /{' '}
                {TRACK_MAX_METERS.toLocaleString()} m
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
          {/* Left: Live Continuous Railway Chart */}
          <div className="relative border-b border-[#F2EDE4]/10 bg-[#151412] p-5 lg:col-span-7 lg:border-r lg:border-b-0">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#A99F91]">
              <span>West Railhead (0 m) → Blackwater Terminus (2,450 m)</span>
              <div className="flex items-center gap-3 font-mono">
                <span className="text-[#E89020]">E2 Live</span>
                <span aria-hidden="true" className="text-[#565048]">
                  ·
                </span>
                <span className="text-[#6BE694]">Outpost</span>
                <span aria-hidden="true" className="text-[#565048]">
                  ·
                </span>
                <span className="text-[#F5BE49]">Warehouse</span>
              </div>
            </div>

            <div className="relative aspect-[16/10] w-full overflow-hidden rounded-md border border-[#F2EDE4]/10 bg-[#1C1A17]">
              <svg
                viewBox="0 0 100 100"
                preserveAspectRatio="xMidYMid meet"
                className="h-full w-full select-none"
                role="img"
                aria-label="Continuous 2450 meter wasteland railway map showing live locomotive position and stations"
              >
                {/* Survey grid lines */}
                <g stroke="rgba(242, 237, 228, 0.045)" strokeWidth="0.25">
                  {[20, 40, 60, 80].map((v) => (
                    <g key={v}>
                      <line x1={v} y1={0} x2={v} y2={100} />
                      <line x1={0} y1={v} x2={100} y2={v} />
                    </g>
                  ))}
                </g>

                {/* Topographic wasteland contours */}
                <g
                  fill="none"
                  stroke="rgba(214, 198, 174, 0.065)"
                  strokeWidth="0.35"
                >
                  <path d="M -4 20 Q 22 10 46 28 T 104 16" />
                  <path d="M -4 48 Q 28 36 56 58 T 104 42" />
                  <path d="M -4 84 Q 32 72 64 88 T 104 76" />
                </g>

                {/* Dry ravine crossing */}
                <path
                  d="M 52 -4 C 57 26, 48 54, 60 80 C 64 90, 58 96, 62 104"
                  fill="none"
                  stroke="rgba(53, 110, 118, 0.22)"
                  strokeWidth="3"
                  strokeLinecap="round"
                />

                {/* Continuous physical railway track from 0m to 2450m */}
                <polyline
                  points={routePolyline}
                  fill="none"
                  stroke="rgba(12, 10, 9, 0.85)"
                  strokeWidth="3.0"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <polyline
                  points={routePolyline}
                  fill="none"
                  stroke="rgba(214, 198, 174, 0.34)"
                  strokeWidth="1.6"
                  strokeDasharray="1.0 1.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <polyline
                  points={routePolyline}
                  fill="none"
                  stroke="#9BA2A6"
                  strokeWidth="0.55"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />

                {/* West Origin Marker (Spawn 0m) */}
                <g>
                  <circle
                    cx={7}
                    cy={78}
                    r={2.1}
                    fill="#5C564E"
                    stroke="#141312"
                    strokeWidth="0.6"
                  />
                  <text
                    x={7}
                    y={84.5}
                    textAnchor="middle"
                    fontSize="2.4"
                    fill="#9E9588"
                    fontFamily="monospace"
                  >
                    Spawn 0m
                  </text>
                </g>

                {/* East Terminus Buffer Marker (2450m) */}
                <g>
                  <rect
                    x={93.7}
                    y={13.7}
                    width={2.6}
                    height={2.6}
                    fill="#9E2A2B"
                    stroke="#141312"
                    strokeWidth="0.5"
                  />
                </g>

                {/* Clickable Landmarks along the railway */}
                {LOCATION_ORDER.map((id) => {
                  const loc = LOCATIONS[id];
                  const active = id === selectedId;
                  const pinned = id === hud.waypointLocationId;
                  const isWarehouse = loc.kind === 'warehouse';
                  const stocked = isWarehouse
                    ? isWarehouseStocked(id, hud.warehouses, hud.wave)
                    : false;

                  const fill = isWarehouse
                    ? stocked
                      ? '#D9A036'
                      : '#4E4943'
                    : '#3C9A6E';

                  const labelAbove = loc.mapY > 60 || id === 'rustbelt_switchyard';
                  const labelY = labelAbove ? loc.mapY - 6.4 : loc.mapY + 7.2;

                  return (
                    <g
                      key={id}
                      onClick={() => setSelectedId(id)}
                      className="cursor-pointer"
                    >
                      {/* Waypoint indicator ring */}
                      {pinned && (
                        <circle
                          cx={loc.mapX}
                          cy={loc.mapY}
                          r={6.4}
                          fill="rgba(232, 144, 32, 0.14)"
                          stroke="#E89020"
                          strokeWidth="0.6"
                        />
                      )}

                      {/* Selection ring */}
                      {active && (
                        <circle
                          cx={loc.mapX}
                          cy={loc.mapY}
                          r={5.1}
                          fill="none"
                          stroke="#F6F2EA"
                          strokeWidth="0.5"
                          strokeDasharray="1.4 1.0"
                        />
                      )}

                      {/* Landmark Icon */}
                      {isWarehouse ? (
                        <rect
                          x={loc.mapX - 2.9}
                          y={loc.mapY - 2.9}
                          width={5.8}
                          height={5.8}
                          rx={0.8}
                          fill={fill}
                          stroke="#141312"
                          strokeWidth="0.7"
                        />
                      ) : (
                        <circle
                          cx={loc.mapX}
                          cy={loc.mapY}
                          r={3.1}
                          fill={fill}
                          stroke="#141312"
                          strokeWidth="0.7"
                        />
                      )}

                      {isWarehouse ? (
                        <text
                          x={loc.mapX}
                          y={loc.mapY + 1.0}
                          textAnchor="middle"
                          fontSize="2.9"
                          fontWeight="700"
                          fill="#141312"
                          fontFamily="monospace"
                        >
                          {loc.warehouseTier}
                        </text>
                      ) : (
                        <circle
                          cx={loc.mapX}
                          cy={loc.mapY}
                          r={1.0}
                          fill="#141312"
                        />
                      )}

                      {/* Station Name */}
                      <text
                        x={loc.mapX}
                        y={labelY}
                        textAnchor="middle"
                        fontSize="2.65"
                        fontWeight={active || pinned ? '700' : '600'}
                        fill={
                          active
                            ? '#F6F2EA'
                            : pinned
                              ? '#F5BE49'
                              : '#CFC6B8'
                        }
                      >
                        {loc.name}
                      </text>

                      {/* Milepost & Status */}
                      <text
                        x={loc.mapX}
                        y={labelY + 3.0}
                        textAnchor="middle"
                        fontSize="2.15"
                        fontFamily="monospace"
                        fill={
                          isWarehouse
                            ? stocked
                              ? '#F5BE49'
                              : '#8B8378'
                            : '#84BFA2'
                        }
                      >
                        {loc.distanceMeters}m ·{' '}
                        {isWarehouse
                          ? stocked
                            ? 'Stocked'
                            : 'Empty'
                          : loc.npcId === 'survivor'
                            ? hud.crew.survivorAboard
                              ? 'Aboard'
                              : 'Survivor'
                            : loc.npcId === 'pillager'
                              ? hud.crew.pillagerAboard
                                ? 'Aboard'
                                : 'Pillager'
                              : 'Mechanic'}
                      </text>
                    </g>
                  );
                })}

                {/* LIVE E2 LOCOMOTIVE POSITION MARKER */}
                <g pointerEvents="none">
                  <circle
                    cx={trainPoint.x}
                    cy={trainPoint.y}
                    r={4.4}
                    fill="rgba(232, 144, 32, 0.25)"
                    stroke="#E89020"
                    strokeWidth="0.65"
                  />
                  <circle
                    cx={trainPoint.x}
                    cy={trainPoint.y}
                    r={2.2}
                    fill="#F5BE49"
                    stroke="#141312"
                    strokeWidth="0.6"
                  />
                  <rect
                    x={trainPoint.x - 4.8}
                    y={trainPoint.y - 8.6}
                    width={9.6}
                    height={3.6}
                    rx={0.8}
                    fill="#E89020"
                  />
                  <text
                    x={trainPoint.x}
                    y={trainPoint.y - 6.0}
                    textAnchor="middle"
                    fontSize="2.35"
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

          {/* Right: Location Dossier & Waypoint Navigation (No Teleporting) */}
          <div className="flex flex-col justify-between p-6 lg:col-span-5">
            <div>
              <div className="flex items-center gap-2 text-xs text-[#AFA598]">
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

              {/* Site Details */}
              <div className="mt-5 border-t border-[#F2EDE4]/10 pt-4">
                {selected.kind === 'warehouse' ? (
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 text-sm font-semibold text-[#F6F2EA]">
                      <PackageIcon className="h-4 w-4 text-[#F5BE49]" />
                      <span>Warehouse Vault · Tier {selected.warehouseTier}</span>
                    </div>

                    <dl className="grid grid-cols-2 gap-3 text-xs">
                      <div>
                        <dt className="text-[#9E9588]">Estimated Haul</dt>
                        <dd className="mt-0.5 font-mono text-sm font-bold text-[#F5BE49] tabular-nums">
                          {(selected.warehouseLootMin ?? 155) + waveLootBonus} –{' '}
                          {(selected.warehouseLootMax ?? 210) + waveLootBonus}{' '}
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
                          Requires the <strong>Pillager</strong> aboard to breach
                          the shutters. Drive to{' '}
                          <strong>Rustbelt Switchyard (980 m)</strong> during an
                          intermission to recruit him.
                        </span>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 text-sm font-semibold text-[#F6F2EA]">
                      <UserIcon className="h-4 w-4 text-[#6BE694]" />
                      <span>{selected.npcName}</span>
                    </div>
                    <div className="text-xs text-[#AFA598]">
                      {selected.npcRole}
                    </div>
                    <p className="text-xs leading-relaxed text-[#CFC6B8]">
                      {selected.npcId === 'survivor'
                        ? hud.crew.survivorAboard
                          ? 'Eli is riding in your E2 cab plotting live railway positions and waypoints.'
                          : 'Drive to Ashford Signal Box (320 m) and pull Eli aboard to unlock the Rail Map.'
                        : selected.npcId === 'pillager'
                          ? hud.crew.pillagerAboard
                            ? 'Krag is aboard your footplate and ready to breach any stocked warehouse you pull up to.'
                            : 'Drive to Rustbelt Switchyard (980 m) and recruit Krag to unlock Warehouse Raiding.'
                          : 'Pull alongside Signalman\'s Shed (1,320 m) during intermission for 50%-off hull repairs and a free Steam Boiler tune.'}
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Action Area: Set Waypoint / Interact (No Teleporting!) */}
            <div className="mt-6 space-y-2.5 border-t border-[#F2EDE4]/10 pt-5">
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
                    Close the chart and drive your E2{' '}
                    {deltaMeters > 0 ? 'East (Hold D)' : 'West (Hold A)'} to
                    reach this stop.
                  </p>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Bottom Crew Status Footer */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#F2EDE4]/10 bg-[#161514] px-6 py-3 text-xs">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-[#BDB4A6]">
            <span className="font-semibold text-[#E5DFD5]">E2 Cab Crew</span>
            <span>
              Survivor (Eli):{' '}
              <strong className="text-[#6BE694]">
                {hud.crew.survivorAboard
                  ? 'Aboard · Live Map Active'
                  : 'Ashford Signal Box (320 m)'}
              </strong>
            </span>
            <span aria-hidden="true" className="text-[#565048]">
              ·
            </span>
            <span>
              Pillager (Krag):{' '}
              <strong
                className={
                  hud.crew.pillagerAboard ? 'text-[#F5BE49]' : 'text-[#AFA598]'
                }
              >
                {hud.crew.pillagerAboard
                  ? 'Aboard · Raiding Active'
                  : 'Rustbelt Switchyard (980 m)'}
              </strong>
            </span>
          </div>
          <div className="font-mono text-[#F5BE49] tabular-nums">
            {hud.coins.toLocaleString()} Coins
          </div>
        </div>
      </div>
    </div>
  );
}
