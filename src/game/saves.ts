import type { SaveGameData, SaveSlotSummary } from './types';

const SAVES_STORAGE_KEY = 'iron_line_e2_saves_v2';

type SaveStoreMap = Record<string, SaveGameData>;

function readStore(): SaveStoreMap {
  try {
    const raw = localStorage.getItem(SAVES_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return {};
    return parsed as SaveStoreMap;
  } catch {
    return {};
  }
}

function writeStore(store: SaveStoreMap) {
  try {
    localStorage.setItem(SAVES_STORAGE_KEY, JSON.stringify(store));
  } catch {
    // ignore quota errors
  }
}

function toSummary(slotId: string, data: SaveGameData): SaveSlotSummary {
  return {
    slotId,
    label: data.slotLabel || slotId,
    savedAt: data.savedAt,
    day: data.day ?? 1,
    wave: data.wave ?? 1,
    coins: data.coins ?? 0,
    score: data.score ?? 0,
    locomotiveId: data.locomotiveId ?? 'e2',
    deliveriesCompleted: data.deliveriesCompleted ?? 0,
    data,
  };
}

export function listSaveSlots(): SaveSlotSummary[] {
  const store = readStore();
  const entries: SaveSlotSummary[] = [];
  for (const [slotId, data] of Object.entries(store)) {
    if (data && typeof data === 'object' && typeof data.wave === 'number') {
      entries.push(toSummary(slotId, data));
    }
  }
  entries.sort(
    (a, b) => new Date(b.savedAt).getTime() - new Date(a.savedAt).getTime()
  );
  return entries;
}

export function getLatestSave(): SaveSlotSummary | null {
  const list = listSaveSlots();
  return list.length > 0 ? list[0] : null;
}

export function writeSaveSlot(
  slotId: string,
  label: string,
  data: SaveGameData
): SaveSlotSummary[] {
  const store = readStore();
  store[slotId] = {
    ...data,
    slotLabel: label,
    savedAt: new Date().toISOString(),
  };
  writeStore(store);
  return listSaveSlots();
}

export function deleteSaveSlot(slotId: string): SaveSlotSummary[] {
  const store = readStore();
  delete store[slotId];
  writeStore(store);
  return listSaveSlots();
}

export function parseImportedSaveJson(raw: string): SaveGameData | null {
  try {
    const parsed = JSON.parse(raw);
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      typeof parsed.wave !== 'number' ||
      typeof parsed.coins !== 'number' ||
      typeof parsed.hp !== 'number'
    ) {
      return null;
    }
    return parsed as SaveGameData;
  } catch {
    return null;
  }
}
