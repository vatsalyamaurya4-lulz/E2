import type {
  ActiveObjective,
  ForgedBuffsState,
  FoundryRecipeId,
  FoundryUnitState,
  LocationId,
  MoldProductId,
  OceanQuestState,
  ResourceId,
  ResourcesState,
  ToolState,
} from './types';

export const OCEAN_TOTAL_METERS = 30000;
export const OCEAN_START_PIER_METERS = 600;
export const OCEAN_SEGMENT_METERS = 1000;
export const OCEAN_RETURN_LOOP_SECTIONS = 6;

export function createInitialOceanQuest(): OceanQuestState {
  return {
    trackBuiltMeters: OCEAN_START_PIER_METERS,
    cureClaimed: false,
    returnLoopBuilt: 0,
    cureDelivered: false,
    gameWon: false,
  };
}

export interface OceanTrackSegmentCost {
  zoneName: string;
  resources: Partial<ResourcesState>;
  coinCost: number;
}

export function getOceanSegmentCost(builtMeters: number): OceanTrackSegmentCost {
  if (builtMeters < 10000) {
    return {
      zoneName: 'Coastal Shallows (0–10,000 m)',
      resources: { wood: 3, stone: 3, ironIngot: 1 },
      coinCost: 0,
    };
  }
  if (builtMeters < 20000) {
    return {
      zoneName: 'Deep Ocean Strait (10,000–20,000 m)',
      resources: { wood: 4, stone: 3, ironIngot: 1, steelPlate: 1 },
      coinCost: 0,
    };
  }
  return {
    zoneName: 'Abyssal Storm Crossing (20,000–30,000 m)',
    resources: { wood: 4, stone: 4, steelPlate: 1, goldAlloy: 1 },
    coinCost: 0,
  };
}

export const OCEAN_RETURN_LOOP_SECTION_COST: Partial<ResourcesState> = {
  wood: 4,
  stone: 4,
  ironIngot: 1,
  steelPlate: 1,
};

export const RESOURCE_ORDER: ResourceId[] = [
  'wood',
  'stone',
  'ironOre',
  'goldOre',
  'ironIngot',
  'steelPlate',
  'goldAlloy',
  'dreadCore',
];

export interface ResourceMeta {
  id: ResourceId;
  name: string;
  shortName: string;
  color: string;
  category: 'raw' | 'refined';
}

export const RESOURCE_META: Record<ResourceId, ResourceMeta> = {
  wood: {
    id: 'wood',
    name: 'Timber Wood',
    shortName: 'Wood',
    color: '#D49B57',
    category: 'raw',
  },
  stone: {
    id: 'stone',
    name: 'Quarry Stone',
    shortName: 'Stone',
    color: '#B8C0C6',
    category: 'raw',
  },
  ironOre: {
    id: 'ironOre',
    name: 'Raw Iron Ore',
    shortName: 'Iron Ore',
    color: '#D68964',
    category: 'raw',
  },
  goldOre: {
    id: 'goldOre',
    name: 'Raw Gold Ore',
    shortName: 'Gold Ore',
    color: '#F5CA54',
    category: 'raw',
  },
  ironIngot: {
    id: 'ironIngot',
    name: 'Cast Iron Ingot',
    shortName: 'Iron Ingot',
    color: '#D8DFE6',
    category: 'refined',
  },
  steelPlate: {
    id: 'steelPlate',
    name: 'Tempered Steel Plate',
    shortName: 'Steel Plate',
    color: '#9BE0F5',
    category: 'refined',
  },
  goldAlloy: {
    id: 'goldAlloy',
    name: 'Molded Gold Alloy',
    shortName: 'Gold Alloy',
    color: '#FFE07A',
    category: 'refined',
  },
  dreadCore: {
    id: 'dreadCore',
    name: 'Dreadnought Core',
    shortName: 'Dread Core',
    color: '#FF8547',
    category: 'refined',
  },
};

export function createEmptyResources(): ResourcesState {
  return {
    wood: 0,
    stone: 0,
    ironOre: 0,
    goldOre: 0,
    ironIngot: 0,
    steelPlate: 0,
    goldAlloy: 0,
    dreadCore: 0,
  };
}

export function createInitialFoundries(): FoundryUnitState[] {
  return [0, 1, 2, 3].map((padIndex) => ({
    padIndex,
    built: false,
    tier: 0,
    activeRecipe: null,
    progress: 0,
    duration: 0,
    readyOutput: null,
    readyCount: 0,
  }));
}

export function createEmptyForgedBuffs(): ForgedBuffsState {
  return {
    armorPlates: 0,
    forgedBarrels: 0,
    overclockCores: 0,
  };
}

export interface ToolTierDefinition {
  level: number;
  name: string;
  bladeColor: string;
  handleColor: string;
  chopPower: number;
  woodYield: number;
  stoneYield: number;
  ironOreYield: number;
  goldOreYield: number;
  canMineStone: boolean;
  canMineIron: boolean;
  canMineGold: boolean;
  meleeDamage: number;
  cost: Partial<ResourcesState>;
  coinCost: number;
  description: string;
}

export const AXE_TIERS: ToolTierDefinition[] = [
  {
    level: 1,
    name: "Woodsman's Axe",
    bladeColor: '#A9B2B8',
    handleColor: '#8B5A2B',
    chopPower: 28,
    woodYield: 4,
    stoneYield: 0,
    ironOreYield: 0,
    goldOreYield: 0,
    canMineStone: false,
    canMineIron: false,
    canMineGold: false,
    meleeDamage: 48,
    cost: {},
    coinCost: 0,
    description: 'Found embedded in a stump in Millbrook Forest. Chops pines & oaks for Wood.',
  },
  {
    level: 2,
    name: 'Stone-Edged Hatchet',
    bladeColor: '#C4CCD1',
    handleColor: '#9C6937',
    chopPower: 44,
    woodYield: 7,
    stoneYield: 0,
    ironOreYield: 0,
    goldOreYield: 0,
    canMineStone: false,
    canMineIron: false,
    canMineGold: false,
    meleeDamage: 74,
    cost: { wood: 12, stone: 10 },
    coinCost: 150,
    description: 'Heavy honed stone head. Fells timber 60% faster and yields +7 Wood per tree.',
  },
  {
    level: 3,
    name: 'Forged Iron Lumber Axe',
    bladeColor: '#DCE3E8',
    handleColor: '#7A4A23',
    chopPower: 66,
    woodYield: 10,
    stoneYield: 0,
    ironOreYield: 0,
    goldOreYield: 0,
    canMineStone: false,
    canMineIron: false,
    canMineGold: false,
    meleeDamage: 115,
    cost: { wood: 18, ironIngot: 6 },
    coinCost: 450,
    description: 'Cast in HopeTown Foundries. Slices through massive trunks in 2 swings (+10 Wood).',
  },
  {
    level: 4,
    name: 'Tempered Steel Broadaxe',
    bladeColor: '#8ED8F2',
    handleColor: '#5C3A1E',
    chopPower: 95,
    woodYield: 15,
    stoneYield: 0,
    ironOreYield: 0,
    goldOreYield: 0,
    canMineStone: false,
    canMineIron: false,
    canMineGold: false,
    meleeDamage: 175,
    cost: { wood: 24, steelPlate: 6 },
    coinCost: 1200,
    description: 'Razor-edged foundry steel broadaxe. Clears timber groves rapidly (+15 Wood).',
  },
  {
    level: 5,
    name: 'Molten Dreadnought Cleaver',
    bladeColor: '#FF9844',
    handleColor: '#3A281A',
    chopPower: 145,
    woodYield: 22,
    stoneYield: 0,
    ironOreYield: 0,
    goldOreYield: 0,
    canMineStone: false,
    canMineIron: false,
    canMineGold: false,
    meleeDamage: 280,
    cost: { wood: 30, goldAlloy: 4, dreadCore: 2 },
    coinCost: 3000,
    description: 'Superheated crucible-forged cleaver. Fells any tree in one blow (+22 Wood).',
  },
];

export const PICKAXE_TIERS: ToolTierDefinition[] = [
  {
    level: 1,
    name: 'Wooden Pickaxe',
    bladeColor: '#B8844A',
    handleColor: '#7A4E28',
    chopPower: 26,
    woodYield: 0,
    stoneYield: 5,
    ironOreYield: 2,
    goldOreYield: 0,
    canMineStone: true,
    canMineIron: true,
    canMineGold: false,
    meleeDamage: 40,
    cost: { wood: 12 },
    coinCost: 0,
    description: 'Starter timber pickaxe. Lets you quarry Stone boulders & surface Iron Ore in Millbrook Forest.',
  },
  {
    level: 2,
    name: 'Stone Quarry Pickaxe',
    bladeColor: '#B5BFC7',
    handleColor: '#8C5B2C',
    chopPower: 44,
    woodYield: 0,
    stoneYield: 8,
    ironOreYield: 5,
    goldOreYield: 0,
    canMineStone: true,
    canMineIron: true,
    canMineGold: false,
    meleeDamage: 68,
    cost: { wood: 12, stone: 16 },
    coinCost: 220,
    description: 'Heavy quarry pickaxe. Cracks Stone & Iron Ore veins rapidly with rich yields.',
  },
  {
    level: 3,
    name: 'Forged Iron Pickaxe',
    bladeColor: '#DFE6EC',
    handleColor: '#6E4220',
    chopPower: 68,
    woodYield: 0,
    stoneYield: 12,
    ironOreYield: 8,
    goldOreYield: 5,
    canMineStone: true,
    canMineIron: true,
    canMineGold: true,
    meleeDamage: 105,
    cost: { wood: 16, ironIngot: 6 },
    coinCost: 600,
    description: 'Smelted at HopeTown! Unlocks deep Gold Ore seams and boosts Iron & Stone mining.',
  },
  {
    level: 4,
    name: 'Tempered Steel Pickaxe',
    bladeColor: '#8CE0FA',
    handleColor: '#4E311A',
    chopPower: 98,
    woodYield: 0,
    stoneYield: 17,
    ironOreYield: 12,
    goldOreYield: 8,
    canMineStone: true,
    canMineIron: true,
    canMineGold: true,
    meleeDamage: 165,
    cost: { wood: 22, steelPlate: 6 },
    coinCost: 1500,
    description: 'Industrial steel quarry pick. Shatters dense ore veins in 2 strikes.',
  },
  {
    level: 5,
    name: 'Molten Dreadnought Drill-Pick',
    bladeColor: '#FF9E44',
    handleColor: '#2E2016',
    chopPower: 150,
    woodYield: 0,
    stoneYield: 24,
    ironOreYield: 18,
    goldOreYield: 13,
    canMineStone: true,
    canMineIron: true,
    canMineGold: true,
    meleeDamage: 260,
    cost: { wood: 28, goldAlloy: 4, dreadCore: 2 },
    coinCost: 3500,
    description: 'Masterwork thermal drill-pick. Pulverizes Stone, Iron, and Gold seams effortlessly.',
  },
];

export interface FoundryBuildTierDef {
  tier: number;
  name: string;
  speedMult: number;
  bonusOutputChance: number;
  cost: Partial<ResourcesState>;
  coinCost: number;
  description: string;
}

export const FOUNDRY_BUILD_TIERS: FoundryBuildTierDef[] = [
  {
    tier: 1,
    name: 'Stone Smelting Foundry',
    speedMult: 1.0,
    bonusOutputChance: 0,
    cost: { wood: 14, stone: 18 },
    coinCost: 250,
    description: 'Brick-and-stone kiln behind HopeTown capable of melting Iron Ore & casting Steel.',
  },
  {
    tier: 2,
    name: 'Twin-Bellows Blast Furnace',
    speedMult: 1.7,
    bonusOutputChance: 0.25,
    cost: { stone: 24, ironIngot: 8 },
    coinCost: 900,
    description: '1.7x faster ore smelting + 25% chance to mold +1 bonus bar per batch.',
  },
  {
    tier: 3,
    name: 'Dreadnought Crucible Foundry',
    speedMult: 2.6,
    bonusOutputChance: 0.5,
    cost: { steelPlate: 8, goldAlloy: 4 },
    coinCost: 2400,
    description: '2.6x molten speed + 50% chance for bonus molded ingots & rapid Dreadnought Cores.',
  },
];

export interface FoundryRecipeDef {
  id: FoundryRecipeId;
  name: string;
  outputResource: ResourceId;
  outputAmount: number;
  durationSec: number;
  minFoundryTier: number;
  inputs: Partial<ResourcesState>;
  description: string;
}

export const FOUNDRY_RECIPES: FoundryRecipeDef[] = [
  {
    id: 'iron_ingot',
    name: 'Melt Iron Ore -> Iron Ingots',
    outputResource: 'ironIngot',
    outputAmount: 2,
    durationSec: 7,
    minFoundryTier: 1,
    inputs: { ironOre: 3, wood: 2 },
    description: 'Smelt raw Millbrook Iron Ore with timber fuel and pour into twin cast-iron bar molds.',
  },
  {
    id: 'steel_plate',
    name: 'Forge Tempered Steel Plates',
    outputResource: 'steelPlate',
    outputAmount: 2,
    durationSec: 10,
    minFoundryTier: 1,
    inputs: { ironIngot: 2, stone: 4, wood: 3 },
    description: 'Refine Iron Ingots with flux stone into high-tensile Tempered Steel Plates.',
  },
  {
    id: 'gold_alloy',
    name: 'Melt Gold Ore -> Gold Alloy',
    outputResource: 'goldAlloy',
    outputAmount: 2,
    durationSec: 12,
    minFoundryTier: 1,
    inputs: { goldOre: 3, ironIngot: 2, wood: 3 },
    description: 'Liquefy raw Gold Ore and mold heavy railway bullion & conductive alloy bars.',
  },
  {
    id: 'dread_core',
    name: 'Cast Molten Dreadnought Core',
    outputResource: 'dreadCore',
    outputAmount: 1,
    durationSec: 15,
    minFoundryTier: 2,
    inputs: { steelPlate: 3, goldAlloy: 2, wood: 4 },
    description: 'Requires Tier 2+ Blast Furnace. Molds a glowing dreadnought reactor core for apex gear.',
  },
];

export interface MoldProductDef {
  id: MoldProductId;
  name: string;
  inputs: Partial<ResourcesState>;
  coinCost: number;
  maxStacks: number | null;
  effectText: string;
  description: string;
}

export const MOLD_PRODUCTS: MoldProductDef[] = [
  {
    id: 'armor_plate',
    name: 'Mold Dreadnought Armor Bulkhead',
    inputs: { ironIngot: 4, stone: 4 },
    coinCost: 200,
    maxStacks: 15,
    effectText: '+120 Permanent Max Hull HP & Full Repair',
    description: 'Cast solid slag-free iron armor bulkheads and bolt them directly onto your locomotive.',
  },
  {
    id: 'forged_barrel',
    name: 'Mold Rifled Steel Gun Barrels',
    inputs: { steelPlate: 3, ironIngot: 2 },
    coinCost: 450,
    maxStacks: 10,
    effectText: '+12% Permanent Damage (All Personal Guns & Train Turrets)',
    description: 'Precision-molded steel barrels that permanently amplify every gun and turret on your train.',
  },
  {
    id: 'bullion_bar',
    name: 'Mint Royal Bullion Trade Bars',
    inputs: { goldAlloy: 2 },
    coinCost: 0,
    maxStacks: null,
    effectText: '+3,000 Brass Coins Instantly',
    description: 'Stamp molded Gold Alloy into high-value valley bullion bars to fund Lv 25 dreadnought upgrades.',
  },
  {
    id: 'overclock_core',
    name: 'Mold Dreadnought Overclock Core',
    inputs: { dreadCore: 1, steelPlate: 2 },
    coinCost: 1200,
    maxStacks: 5,
    effectText: '+18% Fire Rate (All Turrets & Guns) + +250 Max Hull HP',
    description: 'Apex HopeTown crucible core that pushes your locomotive weaponry into monstrous overdrive.',
  },
];

export function hasResources(
  resources: ResourcesState,
  cost: Partial<ResourcesState>
): boolean {
  for (const key of Object.keys(cost) as ResourceId[]) {
    const req = cost[key] ?? 0;
    if ((resources[key] ?? 0) < req) return false;
  }
  return true;
}

export function spendResources(
  resources: ResourcesState,
  cost: Partial<ResourcesState>
) {
  for (const key of Object.keys(cost) as ResourceId[]) {
    const req = cost[key] ?? 0;
    if (req > 0) {
      resources[key] = Math.max(0, (resources[key] ?? 0) - req);
    }
  }
}

export function formatResourceCost(
  cost: Partial<ResourcesState>,
  coinCost = 0
): string {
  const parts: string[] = [];
  for (const id of RESOURCE_ORDER) {
    const amt = cost[id];
    if (amt && amt > 0) {
      parts.push(`${amt} ${RESOURCE_META[id].shortName}`);
    }
  }
  if (coinCost > 0) {
    parts.push(`${coinCost.toLocaleString()} Coins`);
  }
  return parts.length > 0 ? parts.join(' + ') : 'Free';
}

export function computeActiveObjective(params: {
  collectedPaperCount: number;
  totalPaperCount: number;
  tools: ToolState;
  resources: ResourcesState;
  foundries: FoundryUnitState[];
  totalSmeltedCount: number;
  totalMoldedCount: number;
  oceanQuest: OceanQuestState;
}): ActiveObjective {
  const {
    collectedPaperCount,
    totalPaperCount,
    tools,
    resources,
    foundries,
    totalSmeltedCount,
    oceanQuest,
  } = params;

  if (oceanQuest.gameWon || oceanQuest.cureDelivered) {
    return {
      stage: 'victory_sandbox',
      title: 'HopeTown Cured · Valley Restored',
      detail:
        'You delivered the Zombie Virus Cure to HopeTown! Continue exploring, upgrading to Lv 25/26, and running the Northern Ocean Line.',
      targetLocationId: null,
      progressText: 'Victory Complete',
    };
  }

  if (oceanQuest.cureClaimed && oceanQuest.returnLoopBuilt >= OCEAN_RETURN_LOOP_SECTIONS) {
    return {
      stage: 'deliver_cure',
      title: 'Deliver the Cure to HopeTown Sanctuary',
      detail:
        'Take the completed Return Loop back to Pinecrest Depot, then drive the coupled Cure Tank Car to HopeTown (7,480 m) to win!',
      targetLocationId: 'hopetown',
      progressText: 'Cure Aboard -> HopeTown',
    };
  }

  if (oceanQuest.cureClaimed) {
    return {
      stage: 'build_return_loop',
      title: 'Build the Return Loop Back to Pinecrest',
      detail:
        'Construct all 6 steel turnaround viaduct sections around Cure Sanctuary Island (30,000 m) to loop your train back to Pinecrest.',
      targetLocationId: 'pinecrest_town',
      progressText: `${oceanQuest.returnLoopBuilt}/${OCEAN_RETURN_LOOP_SECTIONS} Loop Sections`,
    };
  }

  if (oceanQuest.trackBuiltMeters >= OCEAN_TOTAL_METERS) {
    return {
      stage: 'claim_cure',
      title: 'Claim the Cure at Sanctuary Island (30,000 m)',
      detail:
        'Drive north across your completed 30,000 m ocean railroad to Horizon Bio-Sanctuary Island and secure the Zombie Virus Cure.',
      targetLocationId: 'pinecrest_town',
      progressText: '30,000 m Built · Claim Cure',
    };
  }

  if (collectedPaperCount < totalPaperCount) {
    return {
      stage: 'collect_notes',
      title: 'Assemble the 6 Torn Town Notes',
      detail:
        'Explore the 6 valley trading towns on foot and pick up 1 torn paper scrap in each town.',
      targetLocationId: null,
      progressText: `${collectedPaperCount}/${totalPaperCount} Notes`,
    };
  }

  if (tools.axeLevel < 1) {
    return {
      stage: 'find_axe',
      title: "Find the Axe in Millbrook Forest",
      detail:
        "Drive to Millbrook Crossing (1,560 m) and enter Millbrook Forest with your train crew to claim the Woodsman's Axe.",
      targetLocationId: 'millbrook_town',
      progressText: 'Millbrook Forest',
    };
  }

  if (tools.pickaxeLevel < 1 && resources.wood < 12) {
    return {
      stage: 'chop_wood',
      title: 'Chop Timber Wood in Millbrook Forest',
      detail:
        'Swing your Axe at forest trees while your invincible crew fends off zombies. Gather 12 Wood to craft a Pickaxe.',
      targetLocationId: 'millbrook_town',
      progressText: `${resources.wood}/12 Wood`,
    };
  }

  if (tools.pickaxeLevel < 1) {
    return {
      stage: 'craft_pickaxe',
      title: 'Craft a Wooden Pickaxe',
      detail:
        'Open Workshop (B) -> Tools & Materials to craft your Wooden Pickaxe (12 Wood) so you can mine Stone & Iron Ore.',
      targetLocationId: null,
      progressText: 'Workshop -> Tools',
    };
  }

  const builtCount = foundries.filter((f) => f.built).length;
  if (builtCount === 0 && (resources.stone < 18 || resources.wood < 14)) {
    return {
      stage: 'mine_stone_ore',
      title: 'Mine Stone & Iron Ore in Millbrook Forest',
      detail:
        "Use your Pickaxe in northern Millbrook Forest to quarry Stone (18) and Iron Ore while chopping 14 Wood for HopeTown's first Foundry.",
      targetLocationId: 'millbrook_town',
      progressText: `${resources.wood}/14 Wood · ${resources.stone}/18 Stone`,
    };
  }

  if (builtCount === 0) {
    return {
      stage: 'build_foundry',
      title: 'Build a Foundry at the Back of HopeTown',
      detail:
        "Drive to HopeTown (7,480 m), walk into HopeTown's Back Yard, and build your first Smelting Foundry on a foundation pad.",
      targetLocationId: 'hopetown',
      progressText: '0/4 Foundries Built',
    };
  }

  if (totalSmeltedCount < 2 && oceanQuest.trackBuiltMeters <= OCEAN_START_PIER_METERS) {
    return {
      stage: 'smelt_and_mold',
      title: 'Melt Ores at HopeTown Foundries',
      detail:
        'Smelt Millbrook Iron & Gold Ore into Iron Ingots, Steel Plates & Gold Alloy to construct the 30,000 m Northern Ocean Railroad from Pinecrest.',
      targetLocationId: 'hopetown',
      progressText: `${builtCount}/4 Foundries · ${totalSmeltedCount} Melted`,
    };
  }

  return {
    stage: 'build_ocean_railway',
    title: 'Build 30,000 m Ocean Railroad North from Pinecrest',
    detail:
      'Drive to Pinecrest Depot (12,880 m), launch onto the Northern Ocean Line, and lay track by track across the 30,000 m ocean to find the Cure!',
    targetLocationId: 'pinecrest_town',
    progressText: `${oceanQuest.trackBuiltMeters.toLocaleString()} / 30,000 m`,
  };
}
