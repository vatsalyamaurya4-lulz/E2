import { useState } from 'react';
import {
  getWarehouseRestockRemaining,
  isWarehouseStocked,
  LOCATION_ORDER,
  LOCATIONS,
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
  onTravel: (targetId: LocationId) => void;
  onInteractHere: () => void;
}

export function WorldMapModal({
  hud,
  onClose,
  onTravel,
  onInteractHere,
}: WorldMapModalProps) {
  const [selectedId, setSelectedId] = useState<LocationId>(hud.currentLocationId);
  const selected = LOCATIONS[selectedId];
  const isCurrent = selectedId === hud.currentLocationId;
  const isIntermission = hud.wavePhase === 'COOLDOWN';

  // Deduplicate undirected rail connections for SVG tracks
  const railEdges: Array<{ from: LocationId; to: LocationId; key: string }> = [];
  const seenEdges = new Set<string>();
  for (const id of LOCATION_ORDER) {
    const loc = LOCATIONS[id];
    for (const target of loc.connections) {
      const pairKey = [id, target].sort().join('--');
      if (!seenEdges.has(pairKey)) {
        seenEdges.add(pairKey);
        railEdges.push({ from: id, to: target, key: pairKey });
      }
    }
  }

  const selectedStocked =
    selected.kind === 'warehouse'
      ? isWarehouseStocked(selected.id, hud.warehouses, hud.wave)
      : false;
  const selectedRestockLeft =
    selected.kind === 'warehouse'
      ? getWarehouseRestockRemaining(selected.id, hud.warehouses, hud.wave)
      : 0;
  const waveLootBonus = Math.max(0, hud.wave - 1) * 18;

  const canDepart = isIntermission && !isCurrent && hud.crew.survivorAboard;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#0D0C0B]/82 p-4 md:p-8 backdrop-blur-xs">
      <div className="flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-lg border border-[#F2EDE4]/14 bg-[#1B1918] text-[#F2EDE4] shadow-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#F2EDE4]/10 px-6 py-4">
          <div>
            <h2 className="font-display text-3xl font-bold tracking-tight text-[#F6F2EA]">
              Wasteland Railway Chart
            </h2>
            <p className="mt-0.5 text-sm text-[#AFA598]">
              {isIntermission
                ? 'Intermission active · Select any station or warehouse on the network to travel freely.'
                : 'Wave in progress · Clear all zombies to switch tracks and depart.'}
            </p>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-right">
              <div className="text-xs text-[#AFA598]">Current Location</div>
              <div className="text-sm font-semibold text-[#F5BE49]">
                {hud.currentLocationName}
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-2 rounded-md border border-[#F2EDE4]/15 bg-[#242220] px-4 py-2 text-sm font-semibold text-[#F2EDE4] transition-colors hover:border-[#E89020]/50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Close</span>
              <CloseIcon className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Main 2-Column Body: Interactive SVG Rail Map + Selected Location Dossier */}
        <div className="grid flex-1 grid-cols-1 overflow-y-auto lg:grid-cols-12">
          {/* Left: Interactive SVG Railway Chart */}
          <div className="relative border-b border-[#F2EDE4]/10 bg-[#151412] p-5 lg:col-span-7 lg:border-r lg:border-b-0">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#A99F91]">
              <span>Click any location node to inspect and plot travel</span>
              <div className="flex items-center gap-3 font-mono">
                <span className="text-[#E89020]">E2 Current</span>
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
                aria-label="Interactive railway network map with outposts and warehouses"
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

                {/* Topographic ash ridge contours */}
                <g
                  fill="none"
                  stroke="rgba(214, 198, 174, 0.07)"
                  strokeWidth="0.35"
                >
                  <path d="M -5 18 Q 22 10 42 22 T 92 14" />
                  <path d="M -4 34 Q 25 28 48 42 T 105 32" />
                  <path d="M -6 72 Q 28 62 56 80 T 106 68" />
                  <path d="M 8 92 Q 38 82 68 94 T 104 86" />
                </g>

                {/* Dry Ash Creek ravine */}
                <path
                  d="M 52 0 C 56 26, 48 52, 58 76 C 62 86, 56 95, 60 102"
                  fill="none"
                  stroke="rgba(53, 110, 118, 0.24)"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                />

                {/* Railway lines connecting stations */}
                {railEdges.map((edge) => {
                  const a = LOCATIONS[edge.from];
                  const b = LOCATIONS[edge.to];
                  const touchesSelected =
                    edge.from === selectedId || edge.to === selectedId;
                  const touchesCurrent =
                    edge.from === hud.currentLocationId ||
                    edge.to === hud.currentLocationId;
                  return (
                    <g key={edge.key}>
                      {/* Gravel bed */}
                      <line
                        x1={a.mapX}
                        y1={a.mapY}
                        x2={b.mapX}
                        y2={b.mapY}
                        stroke="rgba(14, 12, 11, 0.75)"
                        strokeWidth="2.4"
                        strokeLinecap="round"
                      />
                      {/* Crosstie dashes */}
                      <line
                        x1={a.mapX}
                        y1={a.mapY}
                        x2={b.mapX}
                        y2={b.mapY}
                        stroke={
                          touchesSelected
                            ? 'rgba(232, 144, 32, 0.55)'
                            : touchesCurrent
                              ? 'rgba(242, 237, 228, 0.35)'
                              : 'rgba(180, 168, 150, 0.24)'
                        }
                        strokeWidth="1.4"
                        strokeDasharray="0.9 1.3"
                      />
                      {/* Steel rail centerline */}
                      <line
                        x1={a.mapX}
                        y1={a.mapY}
                        x2={b.mapX}
                        y2={b.mapY}
                        stroke={
                          touchesSelected
                            ? '#E89020'
                            : touchesCurrent
                              ? '#C7BEB0'
                              : '#6D655B'
                        }
                        strokeWidth="0.5"
                      />
                    </g>
                  );
                })}

                {/* Clickable Location Nodes */}
                {LOCATION_ORDER.map((id) => {
                  const loc = LOCATIONS[id];
                  const here = id === hud.currentLocationId;
                  const active = id === selectedId;
                  const isWarehouse = loc.kind === 'warehouse';
                  const stocked = isWarehouse
                    ? isWarehouseStocked(id, hud.warehouses, hud.wave)
                    : false;

                  const fill = here
                    ? '#E89020'
                    : isWarehouse
                      ? stocked
                        ? '#D9A036'
                        : '#4E4943'
                      : '#3C9A6E';

                  const labelY = loc.mapY > 70 ? loc.mapY - 6.8 : loc.mapY + 7.6;

                  return (
                    <g
                      key={id}
                      onClick={() => setSelectedId(id)}
                      className="cursor-pointer"
                    >
                      {/* Selection ring */}
                      {active && (
                        <circle
                          cx={loc.mapX}
                          cy={loc.mapY}
                          r={6.1}
                          fill="none"
                          stroke="#F6F2EA"
                          strokeWidth="0.55"
                          strokeDasharray="1.6 1.1"
                        />
                      )}

                      {/* Current train ring */}
                      {here && (
                        <circle
                          cx={loc.mapX}
                          cy={loc.mapY}
                          r={4.8}
                          fill="rgba(232, 144, 32, 0.2)"
                          stroke="#E89020"
                          strokeWidth="0.6"
                        />
                      )}

                      {/* Node Marker: square for Warehouses, circle for Outposts */}
                      {isWarehouse ? (
                        <rect
                          x={loc.mapX - 3.1}
                          y={loc.mapY - 3.1}
                          width={6.2}
                          height={6.2}
                          rx={0.9}
                          fill={fill}
                          stroke="#141312"
                          strokeWidth="0.7"
                        />
                      ) : (
                        <circle
                          cx={loc.mapX}
                          cy={loc.mapY}
                          r={3.3}
                          fill={fill}
                          stroke="#141312"
                          strokeWidth="0.7"
                        />
                      )}

                      {/* Center dot / tier numeral */}
                      {isWarehouse ? (
                        <text
                          x={loc.mapX}
                          y={loc.mapY + 1.05}
                          textAnchor="middle"
                          fontSize="3.1"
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
                          r={1.1}
                          fill="#141312"
                        />
                      )}

                      {/* Location Name Label */}
                      <text
                        x={loc.mapX}
                        y={labelY}
                        textAnchor="middle"
                        fontSize="3.1"
                        fontWeight={active || here ? '700' : '600'}
                        fill={
                          active
                            ? '#F6F2EA'
                            : here
                              ? '#F5BE49'
                              : '#CFC6B8'
                        }
                      >
                        {loc.name}
                      </text>

                      {/* Quiet secondary status label under station name */}
                      <text
                        x={loc.mapX}
                        y={labelY + 3.4}
                        textAnchor="middle"
                        fontSize="2.35"
                        fill={
                          here
                            ? '#E89020'
                            : isWarehouse
                              ? stocked
                                ? '#F5BE49'
                                : '#8B8378'
                              : '#84BFA2'
                        }
                      >
                        {here
                          ? 'Train Here'
                          : isWarehouse
                            ? stocked
                              ? 'Stocked'
                              : 'Restocking'
                            : loc.npcId === 'survivor'
                              ? hud.crew.survivorAboard
                                ? 'Survivor Aboard'
                                : 'Survivor'
                              : loc.npcId === 'pillager'
                                ? hud.crew.pillagerAboard
                                  ? 'Pillager Aboard'
                                  : 'Pillager'
                                : 'Mechanic'}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>

          {/* Right: Location Dossier & Travel Controls */}
          <div className="flex flex-col justify-between p-6 lg:col-span-5">
            <div>
              <div className="flex items-center gap-2 text-xs text-[#AFA598]">
                <span>{selected.subtitle}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono">
                  {isCurrent ? 'Current Station' : 'Free Travel Available'}
                </span>
              </div>

              <h3 className="mt-1 font-display text-3xl font-bold text-[#F6F2EA]">
                {selected.name}
              </h3>

              <p className="mt-2.5 text-sm leading-relaxed text-[#BFB6A8]">
                {selected.description}
              </p>

              {/* Site Details Block */}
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
                          {(selected.warehouseLootMin ?? 150) + waveLootBonus} –{' '}
                          {(selected.warehouseLootMax ?? 200) + waveLootBonus} Coins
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
                          the shutters. Visit <strong>Rustbelt Switchyard</strong>{' '}
                          to recruit him first.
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
                          ? 'Eli is riding in your E2 cab keeping the railway network charts updated.'
                          : 'Take Eli aboard your train to unlock full navigation across the railway map.'
                        : selected.npcId === 'pillager'
                          ? hud.crew.pillagerAboard
                            ? 'Krag is aboard your footplate and ready to crack any stocked warehouse vault.'
                            : 'Recruit Krag onto your locomotive to unlock Warehouse Raids — your main source of brass coins.'
                          : 'Hilda offers 50%-discounted field hull repairs and a free once-per-wave steam boiler tune.'}
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Action Area */}
            <div className="mt-6 space-y-3 border-t border-[#F2EDE4]/10 pt-5">
              {isCurrent ? (
                <div className="flex flex-col gap-2.5">
                  <div className="flex items-center gap-2 text-xs font-medium text-[#6BE694]">
                    <CheckIcon className="h-3.5 w-3.5" />
                    <span>Your E2 locomotive is stationed here</span>
                  </div>
                  {isIntermission && (
                    <button
                      type="button"
                      onClick={onInteractHere}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-[#E89020] px-4 py-3 text-sm font-semibold text-[#161412] transition-colors hover:bg-[#F3A033] whitespace-nowrap cursor-pointer"
                    >
                      <span>{hud.interactPromptLabel}</span>
                    </button>
                  )}
                </div>
              ) : (
                <button
                  type="button"
                  disabled={!canDepart}
                  onClick={() => onTravel(selectedId)}
                  className={`inline-flex w-full items-center justify-center gap-2 rounded-md px-4 py-3 text-sm font-semibold transition-colors whitespace-nowrap ${
                    canDepart
                      ? 'bg-[#E89020] text-[#161412] hover:bg-[#F3A033] cursor-pointer'
                      : 'bg-[#282624] text-[#8E867B] cursor-not-allowed'
                  }`}
                >
                  <CompassIcon className="h-4 w-4" />
                  <span>
                    {isIntermission
                      ? `Travel to ${selected.name}`
                      : 'Clear Current Wave to Travel'}
                  </span>
                </button>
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
                {hud.crew.survivorAboard ? 'Aboard · Map Unlocked' : 'At Ashford Siding'}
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
                  ? 'Aboard · Raiding Unlocked'
                  : 'At Rustbelt Switchyard'}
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
