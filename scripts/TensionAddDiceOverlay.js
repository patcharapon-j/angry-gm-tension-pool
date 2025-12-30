/**
 * TensionAddDiceOverlay - Quick animation when dice are added/removed
 * Shows a dramatic red gradient rising from bottom with particles
 */

import { MODULE_ID, getSetting } from './settings.js';

export class TensionAddDiceOverlay {
    constructor(options = {}) {
        this.action = options.action || 'add'; // 'add' or 'remove'
        this.poolName = options.poolName || 'Tension Pool';
        this.poolColor = options.poolColor || '#c42b2b';
        this.diceType = options.diceType || 'd6';
        this.count = options.count || 1;
        this.newTotal = options.newTotal || 0;
        this.maxDice = options.maxDice || 6;
        this.reason = options.reason || '';
        this.customSound = options.customSound || '';
        this.element = null;
        this.particles = [];
    }

    async show() {
        // Create overlay element
        this.element = document.createElement('div');
        this.element.classList.add('tension-add-overlay');
        this.element.classList.add(this.action === 'add' ? 'adding' : 'removing');
        this.element.innerHTML = this._buildHTML();

        // Add to DOM
        document.body.appendChild(this.element);

        // Play sound
        await this._playSound();

        // Start animations
        this._animateGradient();
        this._animateContent();
        this._spawnParticles();

        // Auto-close after animation
        setTimeout(() => this.close(), 2500);
    }

    _buildHTML() {
        const isAdd = this.action === 'add';
        const icon = this._getDiceIcon(this.diceType);
        const changeText = isAdd ? `+${this.count}` : `-${this.count}`;
        const actionText = isAdd
            ? game.i18n.localize('TENSION_POOL.overlay.tensionRises')
            : game.i18n.localize('TENSION_POOL.overlay.tensionFades');

        return `
            <!-- Backdrop gradient -->
            <div class="tension-add-backdrop" style="--pool-color: ${this.poolColor}"></div>

            <!-- Vignette -->
            <div class="tension-add-vignette"></div>

            <!-- Particle container -->
            <div class="tension-add-particles"></div>

            <!-- Main content -->
            <div class="tension-add-content">
                <!-- Dice icon with change -->
                <div class="tension-add-icon-container">
                    <div class="tension-add-icon" style="--pool-color: ${this.poolColor}">
                        <i class="${icon}"></i>
                    </div>
                    <div class="tension-add-change ${isAdd ? 'positive' : 'negative'}">
                        ${changeText}
                    </div>
                </div>

                <!-- Action text -->
                <div class="tension-add-action-text">${actionText}</div>

                <!-- Pool name -->
                <div class="tension-add-pool-name">${this.poolName}</div>

                <!-- New count display -->
                <div class="tension-add-count-display">
                    <div class="tension-add-dice-row">
                        ${this._renderDiceRow()}
                    </div>
                    <div class="tension-add-count-text">
                        ${this.newTotal} / ${this.maxDice}
                    </div>
                </div>

                <!-- Reason if provided -->
                ${this.reason ? `<div class="tension-add-reason">${this.reason}</div>` : ''}
            </div>
        `;
    }

    _getDiceIcon(diceType) {
        const icons = {
            'd4': 'fas fa-caret-up',
            'd6': 'fas fa-dice-d6',
            'd8': 'fas fa-gem',
            'd10': 'fas fa-dice-d10',
            'd12': 'fas fa-dice-d12',
            'd20': 'fas fa-dice-d20'
        };
        return icons[diceType] || 'fas fa-dice-d6';
    }

    _renderDiceRow() {
        let html = '';
        for (let i = 0; i < this.maxDice; i++) {
            const filled = i < this.newTotal;
            const isNew = this.action === 'add' && i >= (this.newTotal - this.count) && i < this.newTotal;
            const isRemoving = this.action === 'remove' && i >= this.newTotal && i < (this.newTotal + this.count);

            let classes = 'tension-add-die-slot';
            if (filled) classes += ' filled';
            if (isNew) classes += ' new';
            if (isRemoving) classes += ' removing';

            html += `<div class="${classes}" style="--index: ${i}; --pool-color: ${this.poolColor}"></div>`;
        }
        return html;
    }

    _animateGradient() {
        const backdrop = this.element.querySelector('.tension-add-backdrop');
        if (!backdrop) return;

        // Trigger animation
        requestAnimationFrame(() => {
            backdrop.classList.add('animate');
        });
    }

    _animateContent() {
        const content = this.element.querySelector('.tension-add-content');
        if (!content) return;

        requestAnimationFrame(() => {
            content.classList.add('animate');
        });
    }

    _spawnParticles() {
        const container = this.element.querySelector('.tension-add-particles');
        if (!container) return;

        const particleCount = this.action === 'add' ? 30 : 15;

        for (let i = 0; i < particleCount; i++) {
            setTimeout(() => {
                this._createParticle(container);
            }, i * 50);
        }
    }

    _createParticle(container) {
        const particle = document.createElement('div');
        particle.classList.add('tension-particle');

        // Random properties
        const startX = Math.random() * 100;
        const size = 4 + Math.random() * 8;
        const duration = 1500 + Math.random() * 1000;
        const drift = (Math.random() - 0.5) * 100;

        particle.style.cssText = `
            left: ${startX}%;
            width: ${size}px;
            height: ${size}px;
            --drift: ${drift}px;
            --duration: ${duration}ms;
            background: ${this.poolColor};
            box-shadow: 0 0 ${size * 2}px ${this.poolColor};
        `;

        container.appendChild(particle);

        // Remove after animation
        setTimeout(() => {
            particle.remove();
        }, duration);
    }

    async _playSound() {
        // Check master sound toggle
        if (!getSetting('enableSounds')) return;

        // Check specific sound type toggle
        const isAdd = this.action === 'add';
        if (isAdd && !getSetting('enableAddSound')) return;
        if (!isAdd && !getSetting('enableRemoveSound')) return;

        const volume = getSetting('soundVolume');

        // Use custom sound if provided, otherwise use defaults
        let soundPath;
        if (this.customSound) {
            soundPath = this.customSound;
        } else {
            soundPath = isAdd ? 'sounds/dice.wav' : 'sounds/lock.wav';
        }

        try {
            await foundry.audio.AudioHelper.play({
                src: soundPath,
                volume: volume,
                autoplay: true,
                loop: false
            }, false); // Don't broadcast, each client plays locally
        } catch (e) {
            console.warn(`${MODULE_ID} | Failed to play sound:`, e);
        }
    }

    close() {
        if (!this.element) return;

        this.element.classList.add('fading-out');

        setTimeout(() => {
            if (this.element && this.element.parentNode) {
                this.element.parentNode.removeChild(this.element);
            }
            this.element = null;
        }, 500);
    }
}
