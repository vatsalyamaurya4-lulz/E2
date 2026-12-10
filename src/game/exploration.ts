import { LOCATIONS } from './catalog';
import type { LocationId } from './types';

export interface ExploreObstacle {
  x: number;
  y: number;
  w: number;
  h: number;
  kind:
    | 'house'
    | 'shop'
    | 'hall'
    | 'mill'
    | 'greenhouse'
    | 'stall'
    | 'fountain'
    | 'crate'
    | 'shelf'
    | 'container'
    | 'pillar'
    | 'tree'
    | 'wagon'
    | 'fence';
  label?: string;
  roofColor?: string;
  wallColor?: string;
  solid: boolean;
  blocksBullets?: boolean;
}

export interface ExplorePathRect {
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
}

export interface ExploreFlowerBed {
  x: number;
  y: number;
  w: number;
  h: number;
  accentColor: string;
}

export interface ExploreNpc {
  id: string;
  name: string;
  role: string;
  x: number;
  y: number;
  homeX: number;
  homeY: number;
  shirtColor: string;
  hatColor: string;
  dialogue: string;
  actionKind?: 'open_freight' | 'heal_player' | 'open_foundry' | 'open_workshop' | 'none';
  actionLabel?: string;
}

export interface ExplorePaperItem {
  townId: LocationId;
  x: number;
  y: number;
  fragmentText: string;
  locationHint: string;
}

export interface TownLayout {
  locationId: LocationId;
  name: string;
  width: number;
  height: number;
  spawnX: number;
  spawnY: number;
  exitRect: { x: number; y: number; w: number; h: number };
  grassColor: string;
  meadowHighlight: string;
  paths: ExplorePathRect[];
  flowerBeds: ExploreFlowerBed[];
  obstacles: ExploreObstacle[];
  npcs: ExploreNpc[];
  paperItem: ExplorePaperItem;
}

export interface RaidLayout {
  locationId: LocationId;
  name: string;
  tier: 1 | 2 | 3;
  width: number;
  height: number;
  spawnX: number;
  spawnY: number;
  kragSpawnX: number;
  kragSpawnY: number;
  exitRect: { x: number; y: number; w: number; h: number };
  floorRect: { x: number; y: number; w: number; h: number };
  spawnDoors: Array<{ x: number; y: number; label: string }>;
  obstacles: ExploreObstacle[];
}

export type ForestNodeKind = 'pine' | 'oak' | 'stone' | 'iron_vein' | 'gold_vein';

export interface ForestResourceNode {
  id: number;
  kind: ForestNodeKind;
  x: number;
  y: number;
  radius: number;
  hp: number;
  maxHp: number;
  hitFlash: number;
  depleted: boolean;
  respawnTimer: number;
}

export interface ForestLayout {
  name: string;
  width: number;
  height: number;
  spawnX: number;
  spawnY: number;
  exitRect: { x: number; y: number; w: number; h: number };
  axeStump: { x: number; y: number };
  spawnEdges: Array<{ x: number; y: number }>;
  nodes: ForestResourceNode[];
  obstacles: ExploreObstacle[];
}

export interface FoundryPadSpot {
  padIndex: number;
  x: number;
  y: number;
  w: number;
  h: number;
  label: string;
}

export interface HopeTownFoundryLayout {
  name: string;
  width: number;
  height: number;
  spawnX: number;
  spawnY: number;
  exitRect: { x: number; y: number; w: number; h: number };
  anvilSpot: { x: number; y: number; radius: number };
  pads: FoundryPadSpot[];
  paths: ExplorePathRect[];
  obstacles: ExploreObstacle[];
  npcs: ExploreNpc[];
}

export function buildTownLayout(locId: LocationId): TownLayout {
  const loc = LOCATIONS[locId];
  const width = 1560;
  const height = 1120;
  const spawnX = 780;
  const spawnY = 955;

  const paletteByTown: Record<
    string,
    {
      grass: string;
      highlight: string;
      roofA: string;
      roofB: string;
      roofC: string;
      flower: string;
      specialtyLabel: string;
      specialtyKind: ExploreObstacle['kind'];
      paperPos: { x: number; y: number; hint: string };
      localNpcs: Array<{
        name: string;
        role: string;
        x: number;
        y: number;
        shirt: string;
        hat: string;
        dialogue: string;
        actionKind?: 'heal_player' | 'none';
        actionLabel?: string;
      }>;
    }
  > = {
    millbrook_town: {
      grass: '#61994B',
      highlight: '#76B25C',
      roofA: '#B8543B',
      roofB: '#486B52',
      roofC: '#8E5B3A',
      flower: '#F6D55C',
      specialtyLabel: 'Millbrook Sawmill',
      specialtyKind: 'mill',
      paperPos: {
        x: 245,
        y: 235,
        hint: 'near the timber stacks up by the northern sawmill trees',
      },
      localNpcs: [
        {
          name: 'Bram Miller',
          role: 'Sawmill Carpenter',
          x: 410,
          y: 350,
          shirt: '#7E5432',
          hat: '#D9A74E',
          dialogue:
            '"Morning, engineer! The pine forests just north of Millbrook are thick with oak and cedar—folks say someone left a torn scrap of paper up by the northwest timber yard."',
        },
        {
          name: 'Martha Penny',
          role: 'Village Baker',
          x: 1095,
          y: 525,
          shirt: '#D8C8B0',
          hat: '#C45A45',
          dialogue:
            '"Fresh bread and herbal tea right off the hearth! Take a warm loaf before you head back down the line—it will keep your strength up."',
          actionKind: 'heal_player',
          actionLabel: 'Rest & Heal (+50 Personal HP)',
        },
        {
          name: 'Old Silas',
          role: 'Town Watchman',
          x: 645,
          y: 590,
          shirt: '#3E5E7A',
          hat: '#2F4152',
          dialogue:
            '"The countryside is still green and thriving, even with the infected roaming the rails. Gather the six torn notes from all six trading towns—they piece together a real clue!"',
        },
      ],
    },
    redwater_town: {
      grass: '#669B4D',
      highlight: '#7BB35F',
      roofA: '#C24D3A',
      roofB: '#536A78',
      roofC: '#A66A3E',
      flower: '#F58A73',
      specialtyLabel: 'Waterworks Guildhall',
      specialtyKind: 'hall',
      paperPos: {
        x: 1300,
        y: 250,
        hint: 'tucked beside the eastern garden terrace near the Waterworks Guildhall',
      },
      localNpcs: [
        {
          name: 'Cora Vance',
          role: 'Pump Engineer',
          x: 1120,
          y: 365,
          shirt: '#346D8A',
          hat: '#E3B454',
          dialogue:
            '"Our waterwheels pull clean river water straight up into the market fountain. I spotted a fluttering bit of parchment over in the northeast garden corner."',
        },
        {
          name: 'Doc Bernard',
          role: 'Town Apothecary',
          x: 445,
          y: 660,
          shirt: '#E2DFD5',
          hat: '#3B6E5C',
          dialogue:
            '"Keep your bandages fresh if you plan to raid warehouses with Krag. Step over here and I will patch any scrapes free of charge."',
          actionKind: 'heal_player',
          actionLabel: 'Bandage Up (+50 Personal HP)',
        },
        {
          name: 'Pippa Reed',
          role: 'Market Florist',
          x: 880,
          y: 595,
          shirt: '#C96858',
          hat: '#F0D58C',
          dialogue:
            '"Redwater blooms bright every spring! Have you visited HopeTown yet? They still need steel plates for their broken outer fence."',
        },
      ],
    },
    coalridge_town: {
      grass: '#5F934B',
      highlight: '#75AB5E',
      roofA: '#8F4D3D',
      roofB: '#4E5D66',
      roofC: '#7D6344',
      flower: '#F2B84B',
      specialtyLabel: 'Coalridge Mine Office',
      specialtyKind: 'mill',
      paperPos: {
        x: 780,
        y: 195,
        hint: 'pinned behind the northern Town Hall garden path',
      },
      localNpcs: [
        {
          name: 'Hector Flint',
          role: 'Lead Miner',
          x: 560,
          y: 375,
          shirt: '#4A4E54',
          hat: '#E5B94C',
          dialogue:
            '"We haul top-grade anthracite right out of these green hills—keeps every steam engine humming! Look behind the northern Town Hall if you are collecting those mystery papers."',
        },
        {
          name: 'Nora Bell',
          role: 'Innkeeper',
          x: 1110,
          y: 650,
          shirt: '#8C4E3C',
          hat: '#E6D6BC',
          dialogue:
            '"Sit by the porch and catch your breath, driver. A hot stew will have you fighting fit in no time."',
          actionKind: 'heal_player',
          actionLabel: 'Eat Hot Stew (+50 Personal HP)',
        },
        {
          name: 'Young Toby',
          role: 'Messenger Boy',
          x: 865,
          y: 475,
          shirt: '#3C7A57',
          hat: '#B87A3A',
          dialogue:
            '"Whoa, is that your locomotive parked at the siding?! My uncle works at the Grand Iron Trainyard—he says the Pannier Tank can haul four whole freight cars!"',
        },
      ],
    },
    bramblewood_town: {
      grass: '#55964C',
      highlight: '#6CB061',
      roofA: '#3D7E68',
      roofB: '#A65B3E',
      roofC: '#6B7D42',
      flower: '#E98CE0',
      specialtyLabel: 'Sunlit Glasshouses',
      specialtyKind: 'greenhouse',
      paperPos: {
        x: 245,
        y: 675,
        hint: 'lying among the western herb beds outside the glasshouse',
      },
      localNpcs: [
        {
          name: 'Iris Meadow',
          role: 'Master Botanist',
          x: 415,
          y: 530,
          shirt: '#3E7A55',
          hat: '#EED684',
          dialogue:
            '"Our glasshouses grow sweet herbs and clean water lilies year-round. I think a torn note blew into the flowerbeds over on the southwest side."',
        },
        {
          name: 'Brother Rowan',
          role: 'Herbal Healer',
          x: 1095,
          y: 495,
          shirt: '#5A7352',
          hat: '#D8C79B',
          dialogue:
            '"Take a soothing mint tonic before heading back onto the iron line. The green valley looks after its own."',
          actionKind: 'heal_player',
          actionLabel: 'Drink Herb Tonic (+50 Personal HP)',
        },
        {
          name: 'Faye Linden',
          role: 'Seed Trader',
          x: 845,
          y: 625,
          shirt: '#B5703E',
          hat: '#F2E5C4',
          dialogue:
            '"Every trading town along the loop has one piece of that old woodsman note. Collect all six to read the whole message!"',
        },
      ],
    },
    saltflats_town: {
      grass: '#6E9E4C',
      highlight: '#84B55F',
      roofA: '#C77A34',
      roofB: '#3F6F78',
      roofC: '#A8523E',
      flower: '#FFE169',
      specialtyLabel: 'Sunmeadow Bazaar',
      specialtyKind: 'shop',
      paperPos: {
        x: 1325,
        y: 725,
        hint: 'dropped behind the southeast market stalls near the hay wagons',
      },
      localNpcs: [
        {
          name: 'Soren Holt',
          role: 'Bazaar Merchant',
          x: 1125,
          y: 625,
          shirt: '#B5632E',
          hat: '#E8C56E',
          dialogue:
            '"Welcome to Sunmeadow Market! Best spices, cured provisions, and brass trade on the western bend. Check behind the southeast market wagons—a scrap of paper blew back there."',
        },
        {
          name: 'Amina Farouk',
          role: 'Tea & Spice Vendor',
          x: 455,
          y: 490,
          shirt: '#8E3E52',
          hat: '#F2D27E',
          dialogue:
            '"Step over to my stall for spiced honey tea! Nothing beats it after fighting off a wave on the rails."',
          actionKind: 'heal_player',
          actionLabel: 'Drink Spiced Tea (+50 Personal HP)',
        },
        {
          name: 'Garrett Pike',
          role: 'Freight Teamster',
          x: 695,
          y: 440,
          shirt: '#4C6478',
          hat: '#9E7348',
          dialogue:
            '"Word is Silver Rapids Vault just up the line is packed with brass bullion—just make sure Krag has your back before you step inside!"',
        },
      ],
    },
    pinecrest_town: {
      grass: '#518D4B',
      highlight: '#67A65E',
      roofA: '#8A4834',
      roofB: '#375E49',
      roofC: '#7A5F3E',
      flower: '#8CE0FF',
      specialtyLabel: 'Ridge Machine Works',
      specialtyKind: 'mill',
      paperPos: {
        x: 1295,
        y: 230,
        hint: 'resting near the northeast pine clearing beside the lumber stack',
      },
      localNpcs: [
        {
          name: 'Callum Pine',
          role: 'Highland Woodsman',
          x: 1110,
          y: 350,
          shirt: '#9E3E32',
          hat: '#473628',
          dialogue:
            '"Fresh pine air up here on the ridge! If you are hunting for that old woodcutter note, I saw a torn corner up by the northeast evergreens."',
        },
        {
          name: 'Greta Stone',
          role: 'Lodge Keeper',
          x: 445,
          y: 645,
          shirt: '#4A6E5C',
          hat: '#E5CFA0',
          dialogue:
            '"Warm yourself by the lodge porch and let me patch you up before you steam out toward St. Jude Clinic."',
          actionKind: 'heal_player',
          actionLabel: 'Rest at Lodge (+50 Personal HP)',
        },
        {
          name: 'Arthur Webb',
          role: 'Toolsmith',
          x: 685,
          y: 590,
          shirt: '#545B63',
          hat: '#C48A3B',
          dialogue:
            '"People keep whispering about a lost woodcutter axe hidden somewhere near Millbrook. Once you combine all six town notes, you will see the full message!"',
        },
      ],
    },
  };

  const cfg = paletteByTown[locId] ?? paletteByTown.millbrook_town;

  // Cobblestone Main Street + Cross Avenue + Central Plaza + Garden Lanes
  const paths: ExplorePathRect[] = [
    // Southern railway station promenade
    { x: 180, y: 880, w: 1200, h: 110, color: '#C6B79B' },
    // Main North-South Cobblestone Avenue
    { x: 705, y: 230, w: 150, h: 660, color: '#B7AA93' },
    // East-West Market Boulevard
    { x: 220, y: 505, w: 1120, h: 125, color: '#B7AA93' },
    // Central Town Square Plaza around fountain
    { x: 605, y: 420, w: 350, h: 295, color: '#C8BDA8' },
    // Northwest lane to specialty shop/paper
    { x: 210, y: 210, w: 505, h: 72, color: '#BFA988' },
    // Northeast lane to guildhall/paper
    { x: 845, y: 210, w: 495, h: 72, color: '#BFA988' },
  ];

  const flowerBeds: ExploreFlowerBed[] = [
    { x: 625, y: 438, w: 68, h: 42, accentColor: cfg.flower },
    { x: 867, y: 438, w: 68, h: 42, accentColor: cfg.flower },
    { x: 625, y: 656, w: 68, h: 42, accentColor: cfg.flower },
    { x: 867, y: 656, w: 68, h: 42, accentColor: cfg.flower },
    { x: 260, y: 745, w: 130, h: 52, accentColor: cfg.flower },
    { x: 1165, y: 745, w: 130, h: 52, accentColor: cfg.flower },
  ];

  const obstacles: ExploreObstacle[] = [
    // Central Village Stone Fountain (centerpiece of the town square)
    {
      x: 780,
      y: 565,
      w: 88,
      h: 88,
      kind: 'fountain',
      label: 'Town Fountain',
      solid: true,
    },
    // Northern Town Hall with clock tower
    {
      x: 780,
      y: 280,
      w: 220,
      h: 115,
      kind: 'hall',
      label: 'Town Hall',
      roofColor: cfg.roofB,
      wallColor: '#DDD2BE',
      solid: true,
    },
    // Northwest Specialty Building (Sawmill / Glasshouse / Mine Office / Bazaar)
    {
      x: 420,
      y: 355,
      w: 210,
      h: 120,
      kind: cfg.specialtyKind,
      label: cfg.specialtyLabel,
      roofColor: cfg.roofA,
      wallColor: '#D6C6AD',
      solid: true,
    },
    // Northeast Inn / Guildhall
    {
      x: 1140,
      y: 355,
      w: 210,
      h: 120,
      kind: 'shop',
      label: 'Town Inn & Bakery',
      roofColor: cfg.roofC,
      wallColor: '#E0D5C1',
      solid: true,
    },
    // Southwest General Store & Cottages
    {
      x: 345,
      y: 720,
      w: 185,
      h: 112,
      kind: 'house',
      label: 'General Store',
      roofColor: cfg.roofA,
      wallColor: '#DFD4C0',
      solid: true,
    },
    {
      x: 560,
      y: 755,
      w: 130,
      h: 95,
      kind: 'house',
      label: 'Cottage',
      roofColor: cfg.roofC,
      wallColor: '#E3D9C7',
      solid: true,
    },
    // Southeast Freight Office (right next to the Stationmaster!)
    {
      x: 1030,
      y: 755,
      w: 175,
      h: 105,
      kind: 'shop',
      label: 'Freight Office',
      roofColor: cfg.roofB,
      wallColor: '#D9CDB8',
      solid: true,
    },
    {
      x: 1245,
      y: 720,
      w: 145,
      h: 98,
      kind: 'house',
      label: 'Craftsman House',
      roofColor: cfg.roofA,
      wallColor: '#E3D8C5',
      solid: true,
    },
    // Market Stalls along East-West Boulevard
    {
      x: 495,
      y: 486,
      w: 74,
      h: 34,
      kind: 'stall',
      roofColor: '#C94B3A',
      solid: true,
    },
    {
      x: 1065,
      y: 486,
      w: 74,
      h: 34,
      kind: 'stall',
      roofColor: '#3A7B69',
      solid: true,
    },
    {
      x: 495,
      y: 644,
      w: 74,
      h: 34,
      kind: 'stall',
      roofColor: '#D68E2C',
      solid: true,
    },
    {
      x: 1065,
      y: 644,
      w: 74,
      h: 34,
      kind: 'stall',
      roofColor: '#3D6A96',
      solid: true,
    },
    // Parked wooden farm wagons
    { x: 255, y: 565, w: 72, h: 36, kind: 'wagon', solid: true },
    { x: 1320, y: 565, w: 72, h: 36, kind: 'wagon', solid: true },
    // Lush perimeter oak & pine trees framing the village
    { x: 120, y: 160, w: 56, h: 56, kind: 'tree', solid: true },
    { x: 160, y: 340, w: 54, h: 54, kind: 'tree', solid: true },
    { x: 125, y: 560, w: 58, h: 58, kind: 'tree', solid: true },
    { x: 140, y: 790, w: 54, h: 54, kind: 'tree', solid: true },
    { x: 1440, y: 170, w: 58, h: 58, kind: 'tree', solid: true },
    { x: 1410, y: 380, w: 54, h: 54, kind: 'tree', solid: true },
    { x: 1435, y: 610, w: 56, h: 56, kind: 'tree', solid: true },
    { x: 1420, y: 810, w: 54, h: 54, kind: 'tree', solid: true },
    { x: 350, y: 140, w: 56, h: 56, kind: 'tree', solid: true },
    { x: 615, y: 130, w: 54, h: 54, kind: 'tree', solid: true },
    { x: 950, y: 130, w: 54, h: 54, kind: 'tree', solid: true },
    { x: 1185, y: 140, w: 58, h: 58, kind: 'tree', solid: true },
  ];

  // Stationmaster stands right by the Freight Office so player can also trade freight directly in town!
  const npcs: ExploreNpc[] = [
    {
      id: `${locId}_stationmaster`,
      name: loc.npcName ?? 'Stationmaster',
      role: loc.npcRole ?? 'Freight Broker',
      x: 925,
      y: 835,
      homeX: 925,
      homeY: 835,
      shirtColor: '#9A692C',
      hatColor: '#F0C55B',
      dialogue: `"Good to see you stretching your legs in ${loc.name}! Ready to couple freight cars or turn in a delivery for 800–1,000 brass coins?"`,
      actionKind: 'open_freight',
      actionLabel: 'Open Freight Desk & Contracts',
    },
    ...cfg.localNpcs.map((n, idx) => ({
      id: `${locId}_npc_${idx}`,
      name: n.name,
      role: n.role,
      x: n.x,
      y: n.y,
      homeX: n.x,
      homeY: n.y,
      shirtColor: n.shirt,
      hatColor: n.hat,
      dialogue: n.dialogue,
      actionKind: n.actionKind ?? 'none',
      actionLabel: n.actionLabel,
    })),
  ];

  return {
    locationId: locId,
    name: loc.name,
    width,
    height,
    spawnX,
    spawnY,
    exitRect: { x: 670, y: 985, w: 220, h: 80 },
    grassColor: cfg.grass,
    meadowHighlight: cfg.highlight,
    paths,
    flowerBeds,
    obstacles,
    npcs,
    paperItem: {
      townId: locId,
      x: cfg.paperPos.x,
      y: cfg.paperPos.y,
      fragmentText: loc.paperFragment ?? '',
      locationHint: cfg.paperPos.hint,
    },
  };
}

export function buildRaidLayout(locId: LocationId): RaidLayout {
  const loc = LOCATIONS[locId];
  const tier = loc.warehouseTier ?? 1;
  const width = 1480;
  const height = 1040;

  const obstacles: ExploreObstacle[] = [
    // Heavy cargo shipping containers creating tactical cover lanes
    {
      x: 420,
      y: 350,
      w: 155,
      h: 58,
      kind: 'container',
      roofColor: '#3A6378',
      solid: true,
      blocksBullets: true,
    },
    {
      x: 1060,
      y: 350,
      w: 155,
      h: 58,
      kind: 'container',
      roofColor: '#8A4436',
      solid: true,
      blocksBullets: true,
    },
    {
      x: 740,
      y: 525,
      w: 170,
      h: 64,
      kind: 'container',
      roofColor: '#486B49',
      solid: true,
      blocksBullets: true,
    },
    // Warehouse pallet & wooden crate clusters
    { x: 350, y: 650, w: 72, h: 72, kind: 'crate', solid: true, blocksBullets: true },
    { x: 435, y: 675, w: 54, h: 54, kind: 'crate', solid: true, blocksBullets: true },
    { x: 1120, y: 655, w: 74, h: 74, kind: 'crate', solid: true, blocksBullets: true },
    { x: 1035, y: 680, w: 52, h: 52, kind: 'crate', solid: true, blocksBullets: true },
    // Steel warehouse storage shelves
    { x: 740, y: 255, w: 200, h: 42, kind: 'shelf', solid: true, blocksBullets: true },
    { x: 245, y: 505, w: 46, h: 155, kind: 'shelf', solid: true, blocksBullets: true },
    { x: 1235, y: 505, w: 46, h: 155, kind: 'shelf', solid: true, blocksBullets: true },
    // Structural steel roof pillars
    { x: 560, y: 455, w: 30, h: 30, kind: 'pillar', solid: true, blocksBullets: true },
    { x: 920, y: 455, w: 30, h: 30, kind: 'pillar', solid: true, blocksBullets: true },
    { x: 560, y: 745, w: 30, h: 30, kind: 'pillar', solid: true, blocksBullets: true },
    { x: 920, y: 745, w: 30, h: 30, kind: 'pillar', solid: true, blocksBullets: true },
  ];

  return {
    locationId: locId,
    name: loc.name,
    tier,
    width,
    height,
    spawnX: 740,
    spawnY: 850,
    kragSpawnX: 660,
    kragSpawnY: 815,
    exitRect: { x: 645, y: 925, w: 190, h: 68 },
    floorRect: { x: 110, y: 110, w: width - 220, h: height - 200 },
    spawnDoors: [
      { x: 350, y: 125, label: 'North Bay A' },
      { x: 740, y: 125, label: 'North Bay B' },
      { x: 1130, y: 125, label: 'North Bay C' },
      { x: 130, y: 420, label: 'West Shutter' },
      { x: 1350, y: 420, label: 'East Shutter' },
      { x: 130, y: 730, label: 'Southwest Gate' },
      { x: 1350, y: 730, label: 'Southeast Gate' },
    ],
    obstacles,
  };
}

export function buildMillbrookForestLayout(): ForestLayout {
  const width = 1920;
  const height = 1380;
  const nodes: ForestResourceNode[] = [];
  let nid = 1;

  // Lush Pine & Oak timber groves across the lower & mid woodland
  const treeSpots: Array<[number, number, 'pine' | 'oak']> = [
    [240, 1020, 'pine'], [360, 940, 'oak'], [290, 810, 'pine'], [460, 850, 'pine'],
    [560, 990, 'oak'], [650, 860, 'pine'], [210, 650, 'oak'], [370, 620, 'pine'],
    [520, 680, 'oak'], [690, 690, 'pine'], [820, 930, 'pine'], [1140, 940, 'oak'],
    [1280, 1020, 'pine'], [1420, 910, 'oak'], [1580, 980, 'pine'], [1690, 850, 'oak'],
    [1310, 770, 'pine'], [1480, 740, 'pine'], [1660, 690, 'oak'], [1190, 660, 'oak'],
    [770, 560, 'pine'], [1150, 540, 'pine'], [270, 480, 'pine'], [430, 490, 'oak'],
    [1460, 510, 'oak'], [1660, 500, 'pine'], [610, 510, 'pine'], [1310, 480, 'pine'],
  ];

  for (const [x, y, kind] of treeSpots) {
    nodes.push({
      id: nid++,
      kind,
      x,
      y,
      radius: kind === 'oak' ? 28 : 25,
      hp: kind === 'oak' ? 90 : 75,
      maxHp: kind === 'oak' ? 90 : 75,
      hitFlash: 0,
      depleted: false,
      respawnTimer: 0,
    });
  }

  // Northern Rocky Ridge: Stone Boulders, Iron Ore Veins, and Deep Gold Ore Veins!
  const rockSpots: Array<[number, number, 'stone' | 'iron_vein' | 'gold_vein']> = [
    [320, 340, 'stone'], [470, 300, 'stone'], [640, 355, 'stone'], [820, 340, 'stone'],
    [1080, 345, 'stone'], [1250, 320, 'stone'], [1450, 350, 'stone'], [1620, 310, 'stone'],
    [250, 210, 'iron_vein'], [550, 225, 'iron_vein'], [770, 200, 'iron_vein'],
    [1160, 215, 'iron_vein'], [1390, 225, 'iron_vein'], [1670, 195, 'iron_vein'],
    [400, 145, 'gold_vein'], [960, 155, 'gold_vein'], [1520, 145, 'gold_vein'],
    [960, 270, 'iron_vein'],
  ];

  for (const [x, y, kind] of rockSpots) {
    const maxHp = kind === 'gold_vein' ? 150 : kind === 'iron_vein' ? 115 : 85;
    nodes.push({
      id: nid++,
      kind,
      x,
      y,
      radius: kind === 'gold_vein' ? 30 : 27,
      hp: maxHp,
      maxHp,
      hitFlash: 0,
      depleted: false,
      respawnTimer: 0,
    });
  }

  return {
    name: 'Millbrook Pine Forest',
    width,
    height,
    spawnX: 960,
    spawnY: 1185,
    exitRect: { x: 850, y: 1245, w: 220, h: 80 },
    axeStump: { x: 960, y: 740 },
    spawnEdges: [
      { x: 110, y: 360 },
      { x: 110, y: 740 },
      { x: 110, y: 1080 },
      { x: 1810, y: 360 },
      { x: 1810, y: 740 },
      { x: 1810, y: 1080 },
      { x: 520, y: 95 },
      { x: 960, y: 95 },
      { x: 1400, y: 95 },
    ],
    nodes,
    obstacles: [
      // Old abandoned logger cabin & timber wagon for forest storytelling & tactical cover
      {
        x: 680,
        y: 1085,
        w: 110,
        h: 72,
        kind: 'house',
        label: 'Old Logger Shack',
        roofColor: '#7A4C32',
        wallColor: '#C4A67C',
        solid: true,
        blocksBullets: true,
      },
      {
        x: 1235,
        y: 1090,
        w: 84,
        h: 40,
        kind: 'wagon',
        solid: true,
        blocksBullets: false,
      },
    ],
  };
}

export function buildHopeTownFoundryLayout(): HopeTownFoundryLayout {
  const width = 1600;
  const height = 1160;

  const paths: ExplorePathRect[] = [
    // Main approach from HopeTown railway gate through shelters into the industrial back yard
    { x: 720, y: 690, w: 160, h: 370, color: '#B7AA92' },
    // Wide cobblestone back foundry plaza behind HopeTown shelters
    { x: 190, y: 180, w: 1220, h: 520, color: '#9F9689' },
    // Side ore cart rails leading to the molding anvil
    { x: 720, y: 180, w: 160, h: 520, color: '#AEA496' },
  ];

  const pads: FoundryPadSpot[] = [
    { padIndex: 0, x: 380, y: 310, w: 220, h: 155, label: 'Foundry Pad 1' },
    { padIndex: 1, x: 1220, y: 310, w: 220, h: 155, label: 'Foundry Pad 2' },
    { padIndex: 2, x: 380, y: 545, w: 220, h: 155, label: 'Foundry Pad 3' },
    { padIndex: 3, x: 1220, y: 545, w: 220, h: 155, label: 'Foundry Pad 4' },
  ];

  const obstacles: ExploreObstacle[] = [
    // Front HopeTown Concrete Shelters flanking the passage into the Back Foundry Yard
    {
      x: 410,
      y: 845,
      w: 240,
      h: 112,
      kind: 'hall',
      label: 'HopeTown Shelter West',
      roofColor: '#56646B',
      wallColor: '#8B959B',
      solid: true,
    },
    {
      x: 1190,
      y: 845,
      w: 240,
      h: 112,
      kind: 'hall',
      label: 'HopeTown Shelter East',
      roofColor: '#56646B',
      wallColor: '#8B959B',
      solid: true,
    },
    // Backlot coal hoppers & supply crates
    { x: 170, y: 730, w: 58, h: 58, kind: 'crate', solid: true },
    { x: 1430, y: 730, w: 58, h: 58, kind: 'crate', solid: true },
    { x: 130, y: 240, w: 46, h: 46, kind: 'tree', solid: true },
    { x: 1470, y: 240, w: 46, h: 46, kind: 'tree', solid: true },
  ];

  const npcs: ExploreNpc[] = [
    {
      id: 'hopetown_smelter',
      name: 'Garrett Cole',
      role: 'Master Foundry Smelter',
      x: 880,
      y: 445,
      homeX: 880,
      homeY: 445,
      shirtColor: '#8B3E28',
      hatColor: '#4A3B31',
      dialogue:
        '"Welcome to HopeTown\'s Back Foundry Yard! Build up to four furnaces on the stone pads behind the shelters, feed them Millbrook Wood, Stone, Iron Ore, and Gold Ore, then pour molten metal into dreadnought molds at my anvil."',
      actionKind: 'open_foundry',
      actionLabel: 'Open Foundry & Molding Console',
    },
    {
      id: 'hopetown_mayor_back',
      name: 'Mayor Evelyn Brooks',
      role: 'HopeTown Warden',
      x: 685,
      y: 745,
      homeX: 685,
      homeY: 745,
      shirtColor: '#2E6B7E',
      hatColor: '#D6B97A',
      dialogue:
        '"We cleared the entire rear yard behind the concrete shelters for your heavy foundries. With molten iron and steel flowing here, your locomotive will become an unstoppable armored fortress!"',
      actionKind: 'open_foundry',
      actionLabel: 'Manage Foundries & Molds',
    },
  ];

  return {
    name: 'HopeTown Back Foundry Yard',
    width,
    height,
    spawnX: 800,
    spawnY: 965,
    exitRect: { x: 690, y: 1030, w: 220, h: 78 },
    anvilSpot: { x: 800, y: 420, radius: 52 },
    pads,
    paths,
    obstacles,
    npcs,
  };
}

/**
 * Resolves a moving circle entity against solid rectangular obstacles and world bounds.
 */
export function resolveCircleWorldCollision(
  entity: { x: number; y: number },
  radius: number,
  obstacles: ExploreObstacle[],
  minX: number,
  maxX: number,
  minY: number,
  maxY: number
) {
  for (const obs of obstacles) {
    if (!obs.solid) continue;
    const halfW = obs.w * 0.5;
    const halfH = obs.h * 0.5;
    const closestX = Math.max(obs.x - halfW, Math.min(entity.x, obs.x + halfW));
    const closestY = Math.max(obs.y - halfH, Math.min(entity.y, obs.y + halfH));
    const dx = entity.x - closestX;
    const dy = entity.y - closestY;
    const distSq = dx * dx + dy * dy;
    if (distSq < radius * radius) {
      const dist = Math.sqrt(distSq);
      if (dist > 0.0001) {
        const push = radius - dist;
        entity.x += (dx / dist) * push;
        entity.y += (dy / dist) * push;
      } else {
        // Inside obstacle center: push out along nearest axis
        const penLeft = Math.abs(entity.x - (obs.x - halfW));
        const penRight = Math.abs(obs.x + halfW - entity.x);
        const penTop = Math.abs(entity.y - (obs.y - halfH));
        const penBottom = Math.abs(obs.y + halfH - entity.y);
        const minPen = Math.min(penLeft, penRight, penTop, penBottom);
        if (minPen === penLeft) entity.x = obs.x - halfW - radius;
        else if (minPen === penRight) entity.x = obs.x + halfW + radius;
        else if (minPen === penTop) entity.y = obs.y - halfH - radius;
        else entity.y = obs.y + halfH + radius;
      }
    }
  }

  entity.x = Math.max(minX + radius, Math.min(maxX - radius, entity.x));
  entity.y = Math.max(minY + radius, Math.min(maxY - radius, entity.y));
}

export function pointHitsBulletObstacle(
  x: number,
  y: number,
  obstacles: ExploreObstacle[]
): boolean {
  for (const obs of obstacles) {
    if (!obs.blocksBullets) continue;
    if (
      Math.abs(x - obs.x) <= obs.w * 0.5 &&
      Math.abs(y - obs.y) <= obs.h * 0.5
    ) {
      return true;
    }
  }
  return false;
}
