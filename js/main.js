import { ResponsiveCanvas } from './core/canvas.js';
import { GameEngine } from './core/engine.js';
import { StateManager, SCREEN_MODES } from './core/state.js';
import { SceneManager } from './core/sceneManager.js';
import { TweenManager } from './core/animation.js';
import { AssetLoader } from './core/loader.js';
import { Renderer } from './systems/renderer.js';
import { LoadingScene } from './scenes/loadingScene.js';
import { TitleScene } from './scenes/titleScene.js';

function bootstrap() {
  const canvas = document.getElementById('game-canvas');
  if (!(canvas instanceof HTMLCanvasElement)) {
    throw new Error('Could not find #game-canvas element.');
  }

  const viewport = new ResponsiveCanvas(canvas);
  const stateManager = new StateManager();
  const tweens = new TweenManager();
  const loader = new AssetLoader();
  const renderer = new Renderer();

  const scenes = new SceneManager({
    viewport,
    stateManager,
    tweens,
    loader,
    renderer,
  });

  scenes.register(SCREEN_MODES.LOADING, new LoadingScene());
  scenes.register(SCREEN_MODES.TITLE, new TitleScene());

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
    canvas.focus({ preventScroll: true });
    scenes.onPointerDown(viewport.toVirtualPoint(e.clientX, e.clientY));
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === '`') {
      renderer.toggleDebug();
      return;
    }
    scenes.onKeyDown(e);
  });

  // Kick off at the animated nautical loading scene
  scenes.switchTo(SCREEN_MODES.LOADING, {}, { instant: true });
  engine.start();

  // Expose debug handle for inspection during development
  window.__COMPASS_ABACUS__ = { viewport, stateManager, scenes, tweens, loader, renderer, engine };
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap, { once: true });
} else {
  bootstrap();
}
