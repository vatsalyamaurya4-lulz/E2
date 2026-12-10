import {
  Component,
  type ErrorInfo,
  type ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import { CopyIcon, RotateCcwIcon } from './components/Icons';
import { GameHud } from './components/GameHud';
import {
  GameOverModal,
  PauseOverlay,
  VictoryModal,
} from './components/GameOverlays';
import {
  type LoadFileEntry,
  type LoadedGameBundle,
  LoadingScreen,
} from './components/LoadingScreen';
import { TitleScreen } from './components/TitleScreen';
import { WorkshopModal } from './components/WorkshopModal';
import { WorldMapModal } from './components/WorldMapModal';
import { LocationInteractModal } from './components/LocationInteractModal';
import { NotesModal } from './components/NotesModal';
import { FoundryModal } from './components/FoundryModal';
import { soundEngine } from './game/audio';
import type { IronLineEngine } from './game/engine';
import {
  deleteSaveSlot,
  listSaveSlots,
  writeSaveSlot,
} from './game/saves';
import type {
  ExploreToolMode,
  FoundryRecipeId,
  GameState,
  HudSnapshot,
  LocationId,
  LocomotiveId,
  MoldProductId,
  SaveGameData,
  SaveSlotSummary,
  TrainUpgradeId,
  WeaponId,
} from './game/types';

interface CrashDetails {
  title: string;
  message: string;
  stack: string;
}

function CrashDebugOverlay({
  crash,
  loadLog,
  onReset,
}: {
  crash: CrashDetails;
  loadLog: LoadFileEntry[];
  onReset: () => void;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    const report = [
      `Iron Line E2 — Runtime Debug Report`,
      `Error: ${crash.title}: ${crash.message}`,
      `Timestamp: ${new Date().toISOString()}`,
      '',
      'Stack Trace:',
      crash.stack,
      '',
      'Loaded Files:',
      ...loadLog.map(
        (e) =>
          `- [${e.status.toUpperCase()}] ${e.filePath} (${e.durationMs ?? 0}ms): ${e.detail}`
      ),
    ].join('\n');
    navigator.clipboard
      ?.writeText(report)
      .then(() => {
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2000);
      })
      .catch(() => {});
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#121110]/95 p-6 text-[#F2EDE4]">
      <div className="w-full max-w-2xl rounded-lg border border-[#DC3B3B]/45 bg-[#1B1918] p-7 shadow-2xl">
        <div className="text-sm font-medium text-[#F28B82]">{crash.title}</div>
        <h1 className="mt-1 font-display text-4xl font-bold text-[#F6F2EA]">
          Runtime Failure Detected
        </h1>
        <p className="mt-2 text-sm text-[#CFC6B8]">{crash.message}</p>

        <pre className="mt-4 max-h-56 overflow-auto rounded-md border border-[#F2EDE4]/10 bg-[#121110] p-4 font-mono text-xs leading-relaxed text-[#E2D6C8] whitespace-pre-wrap break-words">
          {crash.stack || crash.message}
        </pre>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-2 rounded-md bg-[#E89020] px-5 py-2.5 text-sm font-semibold text-[#161412] transition-colors hover:bg-[#F3A033] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcwIcon className="h-4 w-4" />
            <span>Reload Game</span>
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-2 rounded-md border border-[#F2EDE4]/15 bg-[#242220] px-4 py-2.5 text-sm font-medium text-[#E5DFD5] transition-colors hover:border-[#E89020]/50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <CopyIcon className="h-4 w-4" />
            <span>{copied ? 'Copied Report' : 'Copy Debug Report'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

class GameErrorBoundary extends Component<
  { children: ReactNode; loadLog: LoadFileEntry[] },
  { crash: CrashDetails | null }
> {
  constructor(props: { children: ReactNode; loadLog: LoadFileEntry[] }) {
    super(props);
    this.state = { crash: null };
  }

  static getDerivedStateFromError(error: Error) {
    return {
      crash: {
        title: 'React Render Error',
        message: error?.message || 'Unexpected rendering error',
        stack: error?.stack || '',
      },
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    this.setState({
      crash: {
        title: 'React Render Error',
        message: error?.message || 'Unexpected rendering error',
        stack: `${error?.stack || ''}\n${info?.componentStack || ''}`.trim(),
      },
    });
  }

  render() {
    if (this.state.crash) {
      return (
        <CrashDebugOverlay
          crash={this.state.crash}
          loadLog={this.props.loadLog}
          onReset={() => window.location.reload()}
        />
      );
    }
    return this.props.children;
  }
}

function IronLineGame({
  bundle,
  onRuntimeError,
}: {
  bundle: LoadedGameBundle;
  onRuntimeError: (crash: CrashDetails) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<IronLineEngine | null>(null);

  if (!engineRef.current) {
    engineRef.current = new bundle.EngineClass();
  }

  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [muted, setMuted] = useState(false);
  const [saveSlots, setSaveSlots] = useState<SaveSlotSummary[]>(() =>
    listSaveSlots()
  );
  const [hud, setHud] = useState<HudSnapshot>(() =>
    engineRef.current!.getHudSnapshot()
  );

  useEffect(() => {
    const engine = new bundle.EngineClass({
      onStateChange: (next) => {
        setGameState(next);
        if (next === 'TITLE_MENU') {
          setSaveSlots(listSaveSlots());
        }
      },
      onHudSync: (snapshot) => setHud(snapshot),
    });
    engineRef.current = engine;
    setHud(engine.getHudSnapshot());

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      onRuntimeError({
        title: 'Canvas Error',
        message: 'Could not acquire 2D Canvas rendering context.',
        stack: 'canvas.getContext("2d") returned null',
      });
      return;
    }

    const handleResize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(320, window.innerWidth || 1280);
      const h = Math.max(240, window.innerHeight || 720);
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      engine.setViewport(w, h);
    };

    handleResize();
    window.addEventListener('resize', handleResize);

    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.code === 'Space' ||
        e.code === 'Tab' ||
        e.code === 'ArrowUp' ||
        e.code === 'ArrowDown' ||
        e.code === 'ArrowLeft' ||
        e.code === 'ArrowRight'
      ) {
        e.preventDefault();
      }
      engine.handleKeyDown(e.code);
    };

    const onKeyUp = (e: KeyboardEvent) => {
      engine.handleKeyUp(e.code);
    };

    const onMouseMove = (e: MouseEvent) => {
      engine.handlePointerMove(e.clientX, e.clientY);
    };

    const onMouseDown = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && target.closest('button')) return;
      engine.handlePointerDown(e.button);
    };

    const onMouseUp = (e: MouseEvent) => {
      engine.handlePointerUp(e.button);
    };

    const onBlur = () => {
      engine.handlePointerUp(0);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mouseup', onMouseUp);
    window.addEventListener('blur', onBlur);

    let rafId = 0;
    let lastTime = performance.now();
    let stopped = false;

    const frame = (now: number) => {
      if (stopped) return;
      try {
        const dt = (now - lastTime) / 1000;
        lastTime = now;
        engine.stepAndRender(ctx, dt);
        rafId = window.requestAnimationFrame(frame);
      } catch (err) {
        stopped = true;
        const e = err instanceof Error ? err : new Error(String(err));
        onRuntimeError({
          title: 'Game Loop Exception',
          message: e.message,
          stack: e.stack || e.message,
        });
      }
    };

    rafId = window.requestAnimationFrame(frame);

    return () => {
      stopped = true;
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [bundle, onRuntimeError]);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      soundEngine.muted = next;
      return next;
    });
  }, []);

  const handleStart = useCallback(() => {
    engineRef.current?.startNewGame();
  }, []);

  const handleLoadSave = useCallback((data: SaveGameData) => {
    engineRef.current?.loadFromSave(data);
  }, []);

  const handleSaveSlot = useCallback((slotId: string, label: string) => {
    engineRef.current?.saveToSlot(slotId, label);
    setSaveSlots(listSaveSlots());
  }, []);

  const handleDeleteSave = useCallback((slotId: string) => {
    setSaveSlots(deleteSaveSlot(slotId));
  }, []);

  const handleImportSave = useCallback((data: SaveGameData) => {
    setSaveSlots(writeSaveSlot('imported', data.slotLabel || 'Imported Save', data));
    engineRef.current?.loadFromSave(data);
  }, []);

  const handleReturnToTitle = useCallback(() => {
    if (engineRef.current && engineRef.current.gameState !== 'GAME_OVER') {
      engineRef.current.autosave('Autosave · Returned to Title');
    }
    engineRef.current?.returnToTitleMenu();
    setSaveSlots(listSaveSlots());
  }, []);

  const handleTogglePause = useCallback(() => {
    engineRef.current?.togglePause();
  }, []);

  const handleOpenWorkshop = useCallback(() => {
    engineRef.current?.setGameState('WORKSHOP');
  }, []);

  const handleCloseWorkshop = useCallback(() => {
    engineRef.current?.setGameState('PLAYING');
  }, []);

  const handleSelectWeapon = useCallback((id: WeaponId) => {
    engineRef.current?.selectWeapon(id);
  }, []);

  const handleBuyOrUpgradeWeapon = useCallback(
    (id: WeaponId, count = 1) => {
      engineRef.current?.buyOrUpgradeWeapon(id, count);
    },
    []
  );

  const handleBuyTrainUpgrade = useCallback(
    (id: TrainUpgradeId, count = 1) => {
      engineRef.current?.buyTrainUpgrade(id, count);
    },
    []
  );

  const handleBuyOrSelectLocomotive = useCallback((id: LocomotiveId) => {
    engineRef.current?.buyOrSelectLocomotive(id);
    setSaveSlots(listSaveSlots());
  }, []);

  const handleRepairTrain = useCallback(() => {
    engineRef.current?.repairTrain();
  }, []);

  const handleTriggerSteam = useCallback(() => {
    engineRef.current?.triggerSteamBlast();
  }, []);

  const handleSkipCooldown = useCallback(() => {
    engineRef.current?.skipWaveCooldown();
  }, []);

  const handleOpenMap = useCallback(() => {
    engineRef.current?.openMap();
  }, []);

  const handleOpenInteract = useCallback(() => {
    engineRef.current?.openInteract();
  }, []);

  const handleSetWaypoint = useCallback((targetId: LocationId | null) => {
    engineRef.current?.setWaypoint(targetId);
  }, []);

  const handleRecruitSurvivor = useCallback(() => {
    engineRef.current?.recruitSurvivor();
  }, []);

  const handleRecruitPillager = useCallback(() => {
    engineRef.current?.recruitPillager();
  }, []);

  const handleRecruitOrdnance = useCallback(() => {
    engineRef.current?.recruitOrdnance();
  }, []);

  const handleOrdnanceResupply = useCallback(() => {
    engineRef.current?.useOrdnanceResupply();
  }, []);

  const handleRecruitMedic = useCallback(() => {
    engineRef.current?.recruitMedic();
  }, []);

  const handleMedicPatch = useCallback(() => {
    engineRef.current?.useMedicEmergencyPatch();
  }, []);

  const handleClaimHopeTownDaily = useCallback((choice: 'coins' | 'goods') => {
    engineRef.current?.claimHopeTownDaily(choice);
  }, []);

  const handleFortifyHopeTown = useCallback(() => {
    engineRef.current?.fortifyHopeTown();
  }, []);

  const handleAcceptCargo = useCallback((contractId: string) => {
    engineRef.current?.acceptCargoContract(contractId);
  }, []);

  const handleDeliverCargo = useCallback(() => {
    engineRef.current?.deliverCargoAtNearbyTown();
    setSaveSlots(listSaveSlots());
  }, []);

  const handleAbandonCargo = useCallback((contractId: string) => {
    engineRef.current?.abandonCargo(contractId);
  }, []);

  const handleRaidWarehouse = useCallback(() => {
    engineRef.current?.raidCurrentWarehouse();
  }, []);

  const handleMechanicRepair = useCallback(() => {
    engineRef.current?.useMechanicDiscountRepair();
  }, []);

  const handleMechanicSteamTune = useCallback(() => {
    engineRef.current?.useMechanicSteamTune();
  }, []);

  const handleOpenNotes = useCallback(() => {
    engineRef.current?.openNotes();
  }, []);

  const handleCloseNotes = useCallback(() => {
    engineRef.current?.closeNotes();
  }, []);

  const handleEnterTown = useCallback(() => {
    engineRef.current?.enterTownExploration();
  }, []);

  const handleEnterMillbrookForest = useCallback(() => {
    engineRef.current?.enterMillbrookForest();
  }, []);

  const handleEnterHopeTownFoundry = useCallback(() => {
    engineRef.current?.enterHopeTownFoundry();
  }, []);

  const handleOpenFoundry = useCallback(() => {
    engineRef.current?.openFoundryModal();
  }, []);

  const handleCloseFoundry = useCallback(() => {
    engineRef.current?.closeFoundryModal();
  }, []);

  const handleSelectToolMode = useCallback((mode: ExploreToolMode) => {
    engineRef.current?.selectExploreToolMode(mode);
  }, []);

  const handleCraftOrUpgradeTool = useCallback((tool: 'axe' | 'pickaxe') => {
    engineRef.current?.craftOrUpgradeTool(tool);
  }, []);

  const handleBuildOrUpgradeFoundry = useCallback((padIndex: number) => {
    engineRef.current?.buildOrUpgradeFoundry(padIndex);
  }, []);

  const handleStartFoundrySmelt = useCallback(
    (padIndex: number, recipeId: FoundryRecipeId) => {
      engineRef.current?.startFoundrySmelt(padIndex, recipeId);
    },
    []
  );

  const handleCollectFoundryOutput = useCallback((padIndex: number) => {
    engineRef.current?.collectFoundryOutput(padIndex);
  }, []);

  const handleMoldFoundryProduct = useCallback((productId: MoldProductId) => {
    engineRef.current?.moldFoundryProduct(productId);
  }, []);

  const handleExitExploration = useCallback(() => {
    if (engineRef.current?.getHudSnapshot().playMode === 'OCEAN_LINE') {
      engineRef.current.returnToPinecrestFromOcean();
    } else {
      engineRef.current?.exitExploration();
    }
    setSaveSlots(listSaveSlots());
  }, []);

  const handleEnterOceanLine = useCallback(() => {
    engineRef.current?.enterOceanLine();
  }, []);

  const handleReturnToPinecrest = useCallback(() => {
    engineRef.current?.returnToPinecrestFromOcean();
    setSaveSlots(listSaveSlots());
  }, []);

  const handleLayOceanTrack = useCallback((count = 1) => {
    engineRef.current?.layOceanTrack(count);
  }, []);

  const handleClaimOceanCure = useCallback(() => {
    engineRef.current?.claimOceanCure();
  }, []);

  const handleBuildReturnLoop = useCallback((count = 1) => {
    engineRef.current?.buildOceanReturnLoopSection(count);
  }, []);

  const handleDeliverCure = useCallback(() => {
    engineRef.current?.deliverCureToHopeTown();
    setSaveSlots(listSaveSlots());
  }, []);

  const handleContinueAfterVictory = useCallback(() => {
    engineRef.current?.continueAfterVictory();
  }, []);

  const handleCloseDialogue = useCallback(() => {
    engineRef.current?.closeDialogue();
  }, []);

  const handleTriggerDialogueAction = useCallback(() => {
    engineRef.current?.triggerDialogueAction();
  }, []);

  const handleToggleLights = useCallback(() => {
    engineRef.current?.toggleTrainLights();
  }, []);

  const hideCursor =
    gameState === 'PLAYING' &&
    (hud.playMode === 'TRAIN' ||
      hud.playMode === 'OCEAN_LINE' ||
      (hud.playMode === 'RAID_EXPLORE' && hud.raidOutcome === 'ACTIVE') ||
      hud.playMode === 'FOREST_EXPLORE');

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#2E4B2B]">
      <canvas
        ref={canvasRef}
        className={`block h-full w-full ${
          hideCursor ? 'cursor-none' : 'cursor-default'
        }`}
      />

      {gameState === 'TITLE_MENU' && (
        <TitleScreen
          highScore={hud.highScore}
          muted={muted}
          saveSlots={saveSlots}
          onToggleMute={handleToggleMute}
          onStartNew={handleStart}
          onLoadSave={handleLoadSave}
          onDeleteSave={handleDeleteSave}
          onImportSave={handleImportSave}
        />
      )}

      {gameState !== 'TITLE_MENU' && (
        <GameHud
          hud={hud}
          muted={muted}
          onToggleMute={handleToggleMute}
          onToggleLights={handleToggleLights}
          onOpenWorkshop={handleOpenWorkshop}
          onOpenFoundry={handleOpenFoundry}
          onOpenMap={handleOpenMap}
          onOpenNotes={handleOpenNotes}
          onOpenInteract={handleOpenInteract}
          onTogglePause={handleTogglePause}
          onSelectWeapon={handleSelectWeapon}
          onSelectToolMode={handleSelectToolMode}
          onTriggerSteam={handleTriggerSteam}
          onSkipCooldown={handleSkipCooldown}
          onExitExploration={handleExitExploration}
          onCloseDialogue={handleCloseDialogue}
          onTriggerDialogueAction={handleTriggerDialogueAction}
          onLayOceanTrack={handleLayOceanTrack}
          onClaimOceanCure={handleClaimOceanCure}
          onBuildReturnLoop={handleBuildReturnLoop}
          onReturnToPinecrest={handleReturnToPinecrest}
        />
      )}

      {gameState === 'WORKSHOP' && (
        <WorkshopModal
          hud={hud}
          onClose={handleCloseWorkshop}
          onSelectWeapon={handleSelectWeapon}
          onBuyOrUpgradeWeapon={handleBuyOrUpgradeWeapon}
          onBuyTrainUpgrade={handleBuyTrainUpgrade}
          onRepairTrain={handleRepairTrain}
          onCraftOrUpgradeTool={handleCraftOrUpgradeTool}
        />
      )}

      {gameState === 'FOUNDRY' && (
        <FoundryModal
          hud={hud}
          onClose={handleCloseFoundry}
          onBuildOrUpgradeFoundry={handleBuildOrUpgradeFoundry}
          onStartFoundrySmelt={handleStartFoundrySmelt}
          onCollectFoundryOutput={handleCollectFoundryOutput}
          onMoldProduct={handleMoldFoundryProduct}
          onCraftOrUpgradeTool={handleCraftOrUpgradeTool}
        />
      )}

      {gameState === 'MAP' && (
        <WorldMapModal
          hud={hud}
          onClose={handleCloseWorkshop}
          onSetWaypoint={handleSetWaypoint}
          onInteractHere={handleOpenInteract}
        />
      )}

      {gameState === 'NOTES' && (
        <NotesModal
          hud={hud}
          onClose={handleCloseNotes}
          onOpenMap={handleOpenMap}
          onSetWaypoint={handleSetWaypoint}
        />
      )}

      {gameState === 'INTERACT' && hud.nearbyLocationId && (
        <LocationInteractModal
          hud={hud}
          onClose={handleCloseWorkshop}
          onBuyOrSelectLocomotive={handleBuyOrSelectLocomotive}
          onRecruitSurvivor={handleRecruitSurvivor}
          onRecruitPillager={handleRecruitPillager}
          onRecruitOrdnance={handleRecruitOrdnance}
          onOrdnanceResupply={handleOrdnanceResupply}
          onRecruitMedic={handleRecruitMedic}
          onMedicPatch={handleMedicPatch}
          onClaimHopeTownDaily={handleClaimHopeTownDaily}
          onFortifyHopeTown={handleFortifyHopeTown}
          onAcceptCargo={handleAcceptCargo}
          onDeliverCargo={handleDeliverCargo}
          onAbandonCargo={handleAbandonCargo}
          onRaidWarehouse={handleRaidWarehouse}
          onMechanicRepair={handleMechanicRepair}
          onMechanicSteamTune={handleMechanicSteamTune}
          onOpenMap={handleOpenMap}
          onOpenWorkshop={handleOpenWorkshop}
          onEnterTown={handleEnterTown}
          onEnterMillbrookForest={handleEnterMillbrookForest}
          onEnterHopeTownFoundry={handleEnterHopeTownFoundry}
          onOpenFoundry={handleOpenFoundry}
          onEnterOceanLine={handleEnterOceanLine}
          onDeliverCure={handleDeliverCure}
        />
      )}

      {gameState === 'PAUSED' && (
        <PauseOverlay
          hud={hud}
          onResume={handleTogglePause}
          onOpenWorkshop={handleOpenWorkshop}
          onSaveSlot={handleSaveSlot}
          onReturnToTitle={handleReturnToTitle}
          onRestart={handleStart}
          onExitExploration={handleExitExploration}
        />
      )}

      {gameState === 'GAME_OVER' && (
        <GameOverModal
          hud={hud}
          onPlayAgain={handleStart}
          onReturnToTitle={handleReturnToTitle}
        />
      )}

      {gameState === 'VICTORY' && (
        <VictoryModal
          hud={hud}
          onContinue={handleContinueAfterVictory}
          onNewGame={handleStart}
          onReturnToTitle={handleReturnToTitle}
        />
      )}
    </main>
  );
}

export default function App() {
  const [bundle, setBundle] = useState<LoadedGameBundle | null>(null);
  const [runtimeCrash, setRuntimeCrash] = useState<CrashDetails | null>(null);

  useEffect(() => {
    const onError = (e: ErrorEvent) => {
      if (!e.message) return;
      setRuntimeCrash({
        title: 'Unhandled Window Error',
        message: e.message,
        stack:
          (e.error && e.error.stack) ||
          `${e.filename || 'unknown'}:${e.lineno}:${e.colno}`,
      });
    };
    const onRejection = (e: PromiseRejectionEvent) => {
      const reason = e.reason;
      const err = reason instanceof Error ? reason : new Error(String(reason));
      setRuntimeCrash({
        title: 'Unhandled Promise Rejection',
        message: err.message,
        stack: err.stack || err.message,
      });
    };
    window.addEventListener('error', onError);
    window.addEventListener('unhandledrejection', onRejection);
    return () => {
      window.removeEventListener('error', onError);
      window.removeEventListener('unhandledrejection', onRejection);
    };
  }, []);

  const handleLoaded = useCallback((loaded: LoadedGameBundle) => {
    setBundle(loaded);
  }, []);

  const handleRuntimeError = useCallback((crash: CrashDetails) => {
    setRuntimeCrash(crash);
  }, []);

  const loadLog = bundle?.entries ?? [];

  return (
    <GameErrorBoundary loadLog={loadLog}>
      {runtimeCrash ? (
        <CrashDebugOverlay
          crash={runtimeCrash}
          loadLog={loadLog}
          onReset={() => window.location.reload()}
        />
      ) : !bundle ? (
        <LoadingScreen onLoaded={handleLoaded} />
      ) : (
        <IronLineGame bundle={bundle} onRuntimeError={handleRuntimeError} />
      )}
    </GameErrorBoundary>
  );
}
