import { ResponsiveCanvas } from './core/canvas.js';
import { GameEngine } from './core/engine.js';
import { StateManager, SCREEN_MODES } from './core/state.js';
import { SceneManager } from './core/sceneManager.js';
import { TweenManager } from './core/animation.js';
import { AssetLoader } from './core/loader.js';
import { toggleFullscreen } from './core/fullscreen.js';
import { Renderer } from './systems/renderer.js';
import { StorageManager } from './systems/storage.js';
import { AudioManager } from './audio/audioManager.js';
import { MenuUI } from './ui/menuUI.js';
import { LoadingScene } from './scenes/loadingScene.js';
import { TitleScene } from './scenes/titleScene.js';
import { LevelSelectScene } from './scenes/levelSelectScene.js';
import { PlayScene } from './scenes/playScene.js';
import { VictoryScene } from './scenes/victoryScene.js';

function bootstrap() {
  const canvas = document.getElementById('game-canvas');
  const uiLayer = document.getElementById('ui-layer');
  if (!(canvas instanceof HTMLCanvasElement) || !uiLayer) {
    throw new Error('Could not find required #game-canvas or #ui-layer element.');
  }

  const viewport = new ResponsiveCanvas(canvas);
  const stateManager = new StateManager();
  const tweens = new TweenManager();
  const loader = new AssetLoader();
  const renderer = new Renderer();
  const storage = new StorageManager();
  const audio = new AudioManager();

  // Apply persisted audio preferences
  const savedSettings = storage.getSettings();
  audio.setSfxEnabled(savedSettings.sfxEnabled);
  audio.setAmbientEnabled(savedSettings.ambientEnabled);

  const scenes = new SceneManager({
    viewport,
    stateManager,
    tweens,
    loader,
    renderer,
    storage,
    audio,
    menuUI: null,
  });

  const menuUI = new MenuUI({
    container: uiLayer,
    storage,
    audio,
    onPlay: () => {
      scenes.switchTo(SCREEN_MODES.LEVEL_SELECT, {}, { duration: 0.35 });
    },
    onContinue: () => {
      const data = storage.getData();
      scenes.switchTo(
        SCREEN_MODES.PLAYING,
        { level: data.currentLevel, puzzle: data.currentPuzzle },
        { duration: 0.35 }
      );
    },
  });

  scenes.context.menuUI = menuUI;

  scenes.register(SCREEN_MODES.LOADING, new LoadingScene());
  scenes.register(SCREEN_MODES.TITLE, new TitleScene());
  scenes.register(SCREEN_MODES.LEVEL_SELECT, new LevelSelectScene());
  scenes.register(SCREEN_MODES.PLAYING, new PlayScene());
  scenes.register(SCREEN_MODES.RESULTS, new VictoryScene());

  const engine = new GameEngine({
    viewport,
    onUpdate: (dt, elapsed) => {
      tweens.update(dt);
      scenes.update(dt, elapsed);
    },
    onRender: (ctx, elapsed, eng) => {
      scenes.render(ctx, elapsed);
      renderer.drawDebugOverlay(ctx, eng, scenes.currentName);
    },
  });

  // Forward pointer & keyboard events into active scene
  canvas.addEventListener('pointermove', (e) => {
    scenes.onPointerMove(viewport.toVirtualPoint(e.clientX, e.clientY));
  });

  canvas.addEventListener('pointerdown', (e) => {
    audio.unlock();
    canvas.focus({ preventScroll: true });
    if (canvas.setPointerCapture) {
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch {
        // Ignore if pointer cannot be captured
      }
    }
    scenes.onPointerDown(viewport.toVirtualPoint(e.clientX, e.clientY));
  });

  const handlePointerEnd = (e) => {
    scenes.onPointerUp(viewport.toVirtualPoint(e.clientX, e.clientY));
  };

  window.addEventListener('pointerup', handlePointerEnd);
  window.addEventListener('pointercancel', handlePointerEnd);

  window.addEventListener('keydown', (e) => {
    if (e.key === '`') {
      renderer.toggleDebug();
      return;
    }
    if (e.key === 'f' || e.key === 'F') {
      toggleFullscreen();
      return;
    }
    scenes.onKeyDown(e);
  });

  // Kick off at the animated nautical loading scene
  scenes.switchTo(SCREEN_MODES.LOADING, {}, { instant: true });
  engine.start();

  // Expose debug handle for inspection during development
  window.__COMPASS_ABACUS__ = {
    viewport,
    stateManager,
    scenes,
    tweens,
    loader,
    renderer,
    storage,
    audio,
    menuUI,
    engine,
  };
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap, { once: true });
} else {
  bootstrap();
}
