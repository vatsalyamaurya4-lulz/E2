import {
  COMPLETE_PAPER_MESSAGE,
  LOCATIONS,
  TRADING_TOWN_IDS,
} from '../game/catalog';
import type { HudSnapshot, LocationId } from '../game/types';
import {
  CheckIcon,
  CloseIcon,
  CompassIcon,
  FileTextIcon,
  MapIcon,
} from './Icons';

interface NotesModalProps {
  hud: HudSnapshot;
  onClose: () => void;
  onOpenMap?: () => void;
  onSetWaypoint?: (id: LocationId | null) => void;
}

export function NotesModal({
  hud,
  onClose,
  onOpenMap,
  onSetWaypoint,
}: NotesModalProps) {
  const collectedSet = new Set(hud.collectedPaperTowns);
  const collectedCount = TRADING_TOWN_IDS.filter((id) =>
    collectedSet.has(id)
  ).length;
  const isComplete =
    hud.paperComplete || collectedCount >= TRADING_TOWN_IDS.length;
  const obj = hud.activeObjective;
  const objTargetLoc = obj.targetLocationId
    ? LOCATIONS[obj.targetLocationId]
    : null;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#0D0C0B]/82 p-4 md:p-6 backdrop-blur-xs">
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-lg border border-[#F2EDE4]/14 bg-[#1B1918] text-[#F2EDE4] shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#F2EDE4]/10 px-6 py-5">
          <div>
            <div className="flex items-center gap-2 text-xs text-[#AFA598]">
              <FileTextIcon className="h-3.5 w-3.5 text-[#F5BE49]" />
              <span>Field Satchel · Torn Paper Pieces</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono font-semibold text-[#F5BE49] tabular-nums">
                {collectedCount} / {TRADING_TOWN_IDS.length} Collected
              </span>
            </div>
            <h2 className="mt-1 font-display text-3xl font-bold text-[#F6F2EA]">
              {isComplete ? 'Assembled Paper Note' : 'Torn Town Papers'}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#F2EDE4]/15 bg-[#242220] px-3.5 py-2 text-xs font-semibold text-[#E5DFD5] transition-colors hover:border-[#E89020]/50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Close</span>
            <CloseIcon className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Body */}
        <div className="space-y-5 overflow-y-auto p-6">
          {/* Assembled Parchment Preview */}
          <div
            className={`rounded-md border p-5 ${
              isComplete
                ? 'border-[#D9A74A]/60 bg-[#F4E7C8] text-[#2A2013] shadow-inner'
                : 'border-[#F2EDE4]/12 bg-[#23201C] text-[#D8CFC2]'
            }`}
          >
            <div
              className={`text-xs font-semibold uppercase tracking-wider ${
                isComplete ? 'text-[#7A541C]' : 'text-[#AFA598]'
              }`}
            >
              {isComplete
                ? 'All 6 Torn Pieces Joined Together'
                : 'Partial Note Reconstruction'}
            </div>

            {isComplete ? (
              <>
                <p className="mt-3 font-serif text-2xl font-bold italic leading-snug text-[#23190D]">
                  &ldquo;{COMPLETE_PAPER_MESSAGE}&rdquo;
                </p>
                <p className="mt-3 text-xs leading-relaxed text-[#5D4625]">
                  Every piece from the six valley towns fits edge-to-edge into a
                  single handwritten note pointing back toward Millbrook Forest.
                </p>
              </>
            ) : (
              <>
                <div className="mt-3 flex flex-wrap items-center gap-2 font-mono text-base font-semibold">
                  {TRADING_TOWN_IDS.map((townId, index) => {
                    const loc = LOCATIONS[townId];
                    const found = collectedSet.has(townId);
                    return (
                      <span
                        key={townId}
                        className={`rounded px-2.5 py-1 ${
                          found
                            ? 'bg-[#F4E7C8] text-[#261C0F]'
                            : 'border border-dashed border-[#F2EDE4]/20 bg-[#181614] text-[#7D7569]'
                        }`}
                      >
                        {found ? loc.paperFragment : `??? #${index + 1}`}
                      </span>
                    );
                  })}
                </div>
                <p className="mt-3 text-xs leading-relaxed text-[#AFA598]">
                  Pull alongside each of the 6 trading towns during an
                  intermission, step out to walk through the town, and pick up
                  the glowing torn paper hidden on its streets.
                </p>
              </>
            )}
          </div>

          {/* Active Objective Card after Notes Completed */}
          {isComplete && (
            <div className="rounded-md border border-[#6BE694]/40 bg-[#1B261E] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-[#6BE694]">
                  Current Objective
                </span>
                <span className="font-mono font-semibold text-[#F5BE49] tabular-nums">
                  {obj.progressText}
                </span>
              </div>
              <div className="mt-1 font-display text-xl font-bold text-[#F6F2EA]">
                {obj.title}
              </div>
              <p className="mt-1 text-xs leading-relaxed text-[#D0E3D4]">
                {obj.detail}
              </p>
              {objTargetLoc && onSetWaypoint && hud.playMode === 'TRAIN' && (
                <button
                  type="button"
                  onClick={() => {
                    onSetWaypoint(objTargetLoc.id);
                    onClose();
                  }}
                  className="mt-3 inline-flex items-center gap-1.5 rounded bg-[#E89020] px-3.5 py-2 text-xs font-bold text-[#161412] transition-colors hover:bg-[#F3A033] whitespace-nowrap cursor-pointer"
                >
                  <CompassIcon className="h-3.5 w-3.5" />
                  <span>
                    Pin Waypoint: {objTargetLoc.name} (
                    {objTargetLoc.distanceMeters.toLocaleString()} m)
                  </span>
                </button>
              )}
            </div>
          )}

          {/* 6-Town Checklist */}
          <div>
            <div className="mb-2.5 flex items-center justify-between text-xs text-[#AFA598]">
              <span className="font-semibold text-[#E5DFD5]">
                Valley Trading Towns (1 Piece Each)
              </span>
              <span>Walk through town to collect</span>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {TRADING_TOWN_IDS.map((townId, index) => {
                const loc = LOCATIONS[townId];
                const found = collectedSet.has(townId);
                return (
                  <div
                    key={townId}
                    className={`flex items-start justify-between gap-3 rounded-md border px-4 py-3 ${
                      found
                        ? 'border-[#6BE694]/35 bg-[#1B251E]'
                        : 'border-[#F2EDE4]/10 bg-[#201E1C]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-sm font-semibold text-[#F6F2EA]">
                        <span className="font-mono text-xs text-[#9E9588]">
                          #{index + 1}
                        </span>
                        <span className="truncate">{loc.name}</span>
                      </div>
                      <div className="mt-0.5 font-mono text-xs text-[#AFA598] tabular-nums">
                        {loc.distanceMeters.toLocaleString()} m
                      </div>
                      <div className="mt-1.5 text-xs">
                        {found ? (
                          <span className="font-mono font-semibold text-[#F5BE49]">
                            &ldquo;{loc.paperFragment}&rdquo;
                          </span>
                        ) : (
                          <span className="text-[#8E867B]">
                            Hidden in town — walk streets to find
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="shrink-0 pt-0.5">
                      {found ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#6BE694]">
                          <CheckIcon className="h-3.5 w-3.5" />
                          <span>Found</span>
                        </span>
                      ) : (
                        <span className="font-mono text-xs text-[#8E867B]">
                          Missing
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {hud.crew.survivorAboard && onOpenMap && hud.playMode === 'TRAIN' && (
            <div className="border-t border-[#F2EDE4]/10 pt-4">
              <button
                type="button"
                onClick={onOpenMap}
                className="inline-flex w-full items-center justify-center gap-2 rounded-md border border-[#F2EDE4]/15 bg-[#242220] px-4 py-2.5 text-xs font-semibold text-[#F2EDE4] transition-colors hover:border-[#E89020]/50 whitespace-nowrap cursor-pointer"
              >
                <MapIcon className="h-3.5 w-3.5" />
                <span>Open Route Map (M) to Pin Locations</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
