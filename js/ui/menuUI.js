import { CONFIG } from '../core/config.js';
import { isFullscreen, toggleFullscreen } from '../core/fullscreen.js';

const ICON_SOUND_ON = `
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M11 5L6 9H3v6h3l5 4V5z"></path>
    <path d="M15.5 8.5a5 5 0 0 1 0 7"></path>
    <path d="M18.8 5.8a9 9 0 0 1 0 12.4"></path>
  </svg>`;

const ICON_SOUND_OFF = `
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M11 5L6 9H3v6h3l5 4V5z"></path>
    <path d="M22 9l-6 6"></path>
    <path d="M16 9l6 6"></path>
  </svg>`;

/**
 * Manages the interactive HTML overlay for the Home Screen:
 * logo, Play, Continue, Instructions, Settings, Sound toggle, and modals.
 */
export class MenuUI {
  /**
   * @param {object} options
   * @param {HTMLElement} options.container
   * @param {import('../systems/storage.js').StorageManager} options.storage
   * @param {import('../audio/audioManager.js').AudioManager} options.audio
   * @param {() => void} options.onPlay
   * @param {() => void} options.onContinue
   */
  constructor({ container, storage, audio, onPlay, onContinue }) {
    this.container = container;
    this.storage = storage;
    this.audio = audio;
    this.onPlay = onPlay;
    this.onContinue = onContinue;

    this.activeModal = null;
    this.confirmReset = false;

    this._buildDOM();
    this._bindEvents();
    this.syncState();
  }

  _buildDOM() {
    this.root = document.createElement('div');
    this.root.className = 'home-overlay is-hidden';
    this.root.innerHTML = `
      <div class="home-topbar">
        <div class="voyage-badge" id="menu-badge">5 Levels &middot; 20 Puzzles</div>
        <button type="button" class="sound-toggle" id="btn-sound" aria-label="Toggle sound" aria-pressed="false">
          <span id="sound-icon">${ICON_SOUND_ON}</span>
          <span id="sound-label">Sound On</span>
        </button>
      </div>

      <div class="home-hero">
        <div class="home-eyebrow">Royal Cartography Guild</div>
        <h1 class="home-logo">${CONFIG.TITLE}</h1>
        <p class="home-subtitle">${CONFIG.SUBTITLE}</p>
        <div class="home-divider" aria-hidden="true"></div>

        <nav class="menu-actions" aria-label="Main Menu">
          <button type="button" class="menu-btn menu-btn--primary" id="btn-play">Play Voyage</button>
          <button type="button" class="menu-btn" id="btn-continue" disabled>Continue</button>
          <div class="menu-btn-row">
            <button type="button" class="menu-btn menu-btn--secondary" id="btn-instructions">Instructions</button>
            <button type="button" class="menu-btn menu-btn--secondary" id="btn-settings">Settings</button>
          </div>
        </nav>
      </div>

      <div class="home-footer">Use Mouse, Touch or Keyboard &middot; Press Esc to close panels</div>
    `;

    // Instructions Modal
    this.instructionsModal = document.createElement('div');
    this.instructionsModal.className = 'modal-backdrop';
    this.instructionsModal.setAttribute('role', 'dialog');
    this.instructionsModal.setAttribute('aria-modal', 'true');
    this.instructionsModal.setAttribute('aria-labelledby', 'instructions-title');
    this.instructionsModal.innerHTML = `
      <div class="modal-card">
        <div class="modal-header">
          <h2 class="modal-title" id="instructions-title">Captain's Guide</h2>
          <button type="button" class="modal-close" data-close-modal aria-label="Close instructions">&times;</button>
        </div>
        <div class="guide-list">
          <div class="guide-item">
            <h3>Interactive Abacus</h3>
            <p>Slide the upper and lower beads along each rod to form the exact numerical value required by your current nautical puzzle.</p>
          </div>
          <div class="guide-item">
            <h3>Compass Navigation</h3>
            <p>Every accurate calculation steers the brass compass needle toward the safe ocean bearing needed to advance through all 5 levels.</p>
          </div>
          <div class="guide-item">
            <h3>Pressure Gauge</h3>
            <p>Keep the central pressure gauge balanced. Correct answers stabilize pressure; errors build tension toward critical limits.</p>
          </div>
          <div class="guide-item">
            <h3>Declination Storms</h3>
            <p>Later waters introduce magnetic declination storms that shift bearings—account for the offset before locking in your answer.</p>
          </div>
          <div class="guide-item">
            <h3>Countdown Ledger Timer</h3>
            <p>Solve each set of 4 puzzles before the ledger timer runs dry to earn speed bonuses and unlock the next sea chart.</p>
          </div>
        </div>
      </div>
    `;

    // Settings Modal
    this.settingsModal = document.createElement('div');
    this.settingsModal.className = 'modal-backdrop';
    this.settingsModal.setAttribute('role', 'dialog');
    this.settingsModal.setAttribute('aria-modal', 'true');
    this.settingsModal.setAttribute('aria-labelledby', 'settings-title');
    this.settingsModal.innerHTML = `
      <div class="modal-card">
        <div class="modal-header">
          <h2 class="modal-title" id="settings-title">Helm Settings</h2>
          <button type="button" class="modal-close" data-close-modal aria-label="Close settings">&times;</button>
        </div>

        <div class="setting-row">
          <div>
            <div class="setting-label">Sound Effects</div>
            <div class="setting-desc">Brass clicks, bead clacks, and chimes.</div>
          </div>
          <button type="button" class="toggle-switch" id="toggle-sfx">On</button>
        </div>

        <div class="setting-row">
          <div>
            <div class="setting-label">Ocean Ambience</div>
            <div class="setting-desc">Soft filtered surf while navigating.</div>
          </div>
          <button type="button" class="toggle-switch" id="toggle-ambient">On</button>
        </div>

        <div class="setting-row">
          <div>
            <div class="setting-label">Reduced Motion</div>
            <div class="setting-desc">Calms compass sway and particle drift.</div>
          </div>
          <button type="button" class="toggle-switch" id="toggle-motion">Off</button>
        </div>

        <div class="setting-row">
          <div>
            <div class="setting-label">Fullscreen</div>
            <div class="setting-desc">Expand viewport to fill the display (F).</div>
          </div>
          <button type="button" class="toggle-switch" id="toggle-fullscreen">Off</button>
        </div>

        <div class="danger-zone">
          <div>
            <div class="setting-label">Voyage Progress</div>
            <div class="setting-desc" id="save-summary">No saved voyage yet.</div>
          </div>
          <button type="button" class="btn-danger" id="btn-reset-save">Reset Save</button>
        </div>
      </div>
    `;

    this.container.appendChild(this.root);
    this.container.appendChild(this.instructionsModal);
    this.container.appendChild(this.settingsModal);

    // Cache interactive elements
    this.btnPlay = this.root.querySelector('#btn-play');
    this.btnContinue = this.root.querySelector('#btn-continue');
    this.btnInstructions = this.root.querySelector('#btn-instructions');
    this.btnSettings = this.root.querySelector('#btn-settings');
    this.btnSound = this.root.querySelector('#btn-sound');
    this.soundIcon = this.root.querySelector('#sound-icon');
    this.soundLabel = this.root.querySelector('#sound-label');
    this.badge = this.root.querySelector('#menu-badge');

    this.toggleSfx = this.settingsModal.querySelector('#toggle-sfx');
    this.toggleAmbient = this.settingsModal.querySelector('#toggle-ambient');
    this.toggleMotion = this.settingsModal.querySelector('#toggle-motion');
    this.toggleFullscreen = this.settingsModal.querySelector('#toggle-fullscreen');
    this.saveSummary = this.settingsModal.querySelector('#save-summary');
    this.btnResetSave = this.settingsModal.querySelector('#btn-reset-save');
  }

  _bindEvents() {
    const hoverBind = (el) => {
      el.addEventListener('mouseenter', () => {
        if (!el.disabled) this.audio.playHover();
      });
    };

    [
      this.btnPlay,
      this.btnContinue,
      this.btnInstructions,
      this.btnSettings,
      this.btnSound,
    ].forEach(hoverBind);

    this.btnPlay.addEventListener('click', () => {
      this.audio.unlock();
      this.audio.playClick();
      this.closeModal();
      this.onPlay();
    });

    this.btnContinue.addEventListener('click', () => {
      if (this.btnContinue.disabled) return;
      this.audio.unlock();
      this.audio.playClick();
      this.closeModal();
      this.onContinue();
    });

    this.btnInstructions.addEventListener('click', () => {
      this.audio.unlock();
      this.audio.playClick();
      this.openModal(this.instructionsModal);
    });

    this.btnSettings.addEventListener('click', () => {
      this.audio.unlock();
      this.audio.playClick();
      this.confirmReset = false;
      this.syncState();
      this.openModal(this.settingsModal);
    });

    this.btnSound.addEventListener('click', () => {
      const settings = this.storage.getSettings();
      const next = !settings.sfxEnabled;
      this.storage.updateSettings({ sfxEnabled: next });
      this.audio.setSfxEnabled(next);
      if (next) {
        this.audio.unlock();
        this.audio.playClick();
      }
      this.syncState();
    });

    // Settings toggles
    this.toggleSfx.addEventListener('click', () => {
      const next = !this.storage.getSettings().sfxEnabled;
      this.storage.updateSettings({ sfxEnabled: next });
      this.audio.setSfxEnabled(next);
      if (next) {
        this.audio.unlock();
        this.audio.playClick();
      }
      this.syncState();
    });

    this.toggleAmbient.addEventListener('click', () => {
      const next = !this.storage.getSettings().ambientEnabled;
      this.storage.updateSettings({ ambientEnabled: next });
      this.audio.setAmbientEnabled(next);
      this.audio.playClick();
      this.syncState();
    });

    this.toggleMotion.addEventListener('click', () => {
      const next = !this.storage.getSettings().reducedMotion;
      this.storage.updateSettings({ reducedMotion: next });
      this.audio.playClick();
      this.syncState();
    });

    this.toggleFullscreen.addEventListener('click', async () => {
      this.audio.playClick();
      await toggleFullscreen();
      this.syncState();
    });

    document.addEventListener('fullscreenchange', () => {
      this.syncState();
    });

    this.btnResetSave.addEventListener('click', () => {
      this.audio.playClick();
      if (!this.confirmReset) {
        this.confirmReset = true;
        this.btnResetSave.textContent = 'Confirm Reset';
        return;
      }
      this.storage.resetProgress();
      this.confirmReset = false;
      this.syncState();
    });

    // Close modal buttons & backdrop clicks
    [this.instructionsModal, this.settingsModal].forEach((modal) => {
      modal.addEventListener('click', (e) => {
        if (e.target === modal || e.target.closest('[data-close-modal]')) {
          this.audio.playClick();
          this.closeModal();
        }
      });
    });

    // Escape closes active modal
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.activeModal) {
        this.audio.playClick();
        this.closeModal();
      }
    });
  }

  openModal(modal) {
    this.closeModal();
    this.activeModal = modal;
    modal.classList.add('is-open');
    const closeBtn = modal.querySelector('[data-close-modal]');
    if (closeBtn) closeBtn.focus();
  }

  closeModal() {
    if (!this.activeModal) return;
    this.activeModal.classList.remove('is-open');
    this.activeModal = null;
    this.confirmReset = false;
    this.btnResetSave.textContent = 'Reset Save';
  }

  syncState() {
    const data = this.storage.getData();
    const settings = data.settings;

    const canContinue = this.storage.hasProgress();
    this.btnContinue.disabled = !canContinue;
    this.btnContinue.textContent = canContinue
      ? `Continue (Lv ${data.currentLevel}-${data.currentPuzzle})`
      : 'Continue';

    this.badge.textContent = canContinue
      ? `Unlocked Lv ${data.unlockedLevel}/5 · Score ${data.totalScore}`
      : '5 Levels · 20 Puzzles';

    this.btnSound.classList.toggle('is-muted', !settings.sfxEnabled);
    this.btnSound.setAttribute('aria-pressed', String(!settings.sfxEnabled));
    this.soundIcon.innerHTML = settings.sfxEnabled ? ICON_SOUND_ON : ICON_SOUND_OFF;
    this.soundLabel.textContent = settings.sfxEnabled ? 'Sound On' : 'Muted';

    this._setSwitch(this.toggleSfx, settings.sfxEnabled);
    this._setSwitch(this.toggleAmbient, settings.ambientEnabled);
    this._setSwitch(this.toggleMotion, settings.reducedMotion);
    this._setSwitch(this.toggleFullscreen, isFullscreen());

    this.saveSummary.textContent = canContinue
      ? `Level ${data.currentLevel}, Puzzle ${data.currentPuzzle} · ${data.totalScore} pts`
      : 'No saved voyage yet.';
    this.btnResetSave.disabled = !canContinue;
    this.btnResetSave.textContent = this.confirmReset ? 'Confirm Reset' : 'Reset Save';
  }

  show() {
    this.syncState();
    this.root.classList.remove('is-hidden');
    window.requestAnimationFrame(() => {
      this.root.classList.add('is-visible');
    });
  }

  hide() {
    this.closeModal();
    this.root.classList.remove('is-visible');
    this.root.classList.add('is-hidden');
  }

  _setSwitch(el, on) {
    el.classList.toggle('is-on', on);
    el.textContent = on ? 'On' : 'Off';
  }
}
