/**
 * TensionDiceOverlay - Fullscreen animated dice roll overlay
 * Slot machine style animation with numbers scrolling and slowing down dramatically
 */

import { MODULE_ID, getSetting } from './settings.js';

export class TensionDiceOverlay {
    constructor(options = {}) {
        this.poolName = options.poolName || 'Tension Pool';
        this.poolColor = options.poolColor || '#c42b2b';
        this.results = options.results || { rolls: [], hasComplication: false };
        this.diceType = options.results?.diceType || 'd6';
        this.maxValue = this._getMaxValue(this.diceType);
        this.performerName = options.performerName || game.user.name;
        this.customRollSound = options.customRollSound || '';
        this.customComplicationSound = options.customComplicationSound || '';
        this.element = null;
        this.isClosing = false;
    }

    _getMaxValue(diceType) {
        const match = diceType.match(/d(\d+)/i);
        return match ? parseInt(match[1]) : 6;
    }

    async show() {
        // Create overlay element
        this.element = document.createElement('div');
        this.element.classList.add('tension-fullscreen-overlay');
        this.element.innerHTML = this._buildHTML();

        // Add to DOM
        document.body.appendChild(this.element);

        // Start animation sequence
        await this._playRollSound();
        await this._animateSlotMachine();

        // Enable click-to-close after animation
        const animationSpeed = getSetting('animationSpeed');
        const suspenseTime = getSetting('suspenseTime');
        const totalTime = animationSpeed + suspenseTime + 2000;

        setTimeout(() => {
            if (this.element) {
                this.element.addEventListener('click', () => this.close());
                this.element.querySelector('.tension-overlay-close-hint')?.classList.add('visible');
            }
        }, totalTime);
    }

    _buildHTML() {
        const diceHTML = this.results.rolls.map((result, index) => {
            const complicationTarget = getSetting('complicationTarget');
            const isComplication = result <= complicationTarget;

            // Create number strip for slot machine effect
            // Start with some random numbers, then cycle through, ending with the result
            const numbers = [];
            const cycles = 5; // Number of full cycles before landing

            for (let repeat = 0; repeat < cycles; repeat++) {
                for (let i = 1; i <= this.maxValue; i++) {
                    numbers.push(i);
                }
            }
            // Add the final result at the end
            numbers.push(result);

            const numbersHTML = numbers.map((n, i) =>
                `<div class="slot-number" data-index="${i}">${n}</div>`
            ).join('');

            // Total numbers in strip (used to calculate scroll distance)
            const totalNumbers = numbers.length;

            return `
                <div class="tension-slot-die"
                     data-die-index="${index}"
                     data-result="${result}"
                     data-is-complication="${isComplication}"
                     data-total-numbers="${totalNumbers}"
                     style="--slot-delay: ${index * 0.2}s; --pool-color: ${this.poolColor}">
                    <div class="tension-slot-window">
                        <div class="tension-slot-strip">
                            ${numbersHTML}
                        </div>
                        <div class="tension-slot-result">${result}</div>
                    </div>
                    <div class="tension-slot-frame"></div>
                    ${isComplication ? '<div class="tension-slot-complication-glow"></div>' : ''}
                </div>
            `;
        }).join('');

        return `
            <!-- Backdrop -->
            <div class="tension-overlay-backdrop"></div>

            <!-- Noise texture -->
            <div class="tension-overlay-noise"></div>

            <!-- Vignette -->
            <div class="tension-overlay-vignette"></div>

            <!-- Complication flash (hidden by default) -->
            <div class="tension-complication-flash"></div>

            <!-- Pool name header -->
            <div class="tension-overlay-header">
                <div class="tension-overlay-pool-name">${this.poolName}</div>
                <div class="tension-overlay-dice-type">${this.results.diceType} x ${this.results.diceCount}</div>
            </div>

            <!-- Slot Machine Dice Arena -->
            <div class="tension-slot-arena">
                ${diceHTML}
            </div>

            <!-- Result display -->
            <div class="tension-overlay-result">
                <div class="tension-result-text"></div>
                <div class="tension-result-details"></div>
            </div>

            <!-- Complication text (hidden by default) -->
            <div class="tension-complication-container">
                <div class="tension-complication-text" data-text="${game.i18n.localize('TENSION_POOL.overlay.complication')}">${game.i18n.localize('TENSION_POOL.overlay.complication')}</div>
                <div class="tension-complication-subtext">${game.i18n.localize('TENSION_POOL.overlay.complicationSubtext')}</div>
            </div>

            <!-- Performer name -->
            <div class="tension-overlay-performer">
                ${game.i18n.format('TENSION_POOL.overlay.rolledBy', { name: this.performerName })}
            </div>

            <!-- Close hint -->
            <div class="tension-overlay-close-hint">
                ${game.i18n.localize('TENSION_POOL.overlay.clickToClose')}
            </div>
        `;
    }

    async _animateSlotMachine() {
        const animationSpeed = getSetting('animationSpeed');
        const suspenseTime = getSetting('suspenseTime');

        // Wait for initial appearance
        await this._wait(500);

        const slots = this.element.querySelectorAll('.tension-slot-die');

        // Height of each number slot (matches CSS .slot-number height)
        const numberHeight = 90;

        // Start all slots spinning with staggered timing
        slots.forEach((slot, index) => {
            const strip = slot.querySelector('.tension-slot-strip');
            const totalNumbers = parseInt(slot.dataset.totalNumbers);

            // Calculate final position - scroll so the last number (final result) is visible
            // Position = (totalNumbers - 1) * height to show the last item
            const finalPosition = (totalNumbers - 1) * numberHeight;

            // Add spinning class for blur effect
            slot.classList.add('spinning');

            // Animate the strip with staggered start - each die starts slightly later
            setTimeout(() => {
                strip.style.transition = `transform ${animationSpeed}ms cubic-bezier(0.1, 0.7, 0.3, 1.0)`;
                strip.style.transform = `translateY(-${finalPosition}px)`;
            }, index * 250);
        });

        // Wait for all animations to complete (including staggered delays)
        await this._wait(animationSpeed + (slots.length - 1) * 250 + 400);

        // Remove spinning class, add landed class, show the result overlay
        slots.forEach((slot, index) => {
            setTimeout(() => {
                slot.classList.remove('spinning');
                slot.classList.add('landed');

                // Show the result overlay element (this covers the strip)
                const resultOverlay = slot.querySelector('.tension-slot-result');
                if (resultOverlay) {
                    resultOverlay.classList.add('visible');
                }

                // Check if complication
                if (slot.dataset.isComplication === 'true') {
                    slot.classList.add('complication');
                }
            }, index * 100);
        });

        // Suspense pause
        await this._wait(suspenseTime);

        // Show result
        await this._showResult();
    }

    async _showResult() {
        const resultText = this.element.querySelector('.tension-result-text');
        const resultDetails = this.element.querySelector('.tension-result-details');
        const complicationFlash = this.element.querySelector('.tension-complication-flash');
        const complicationContainer = this.element.querySelector('.tension-complication-container');

        if (this.results.hasComplication) {
            // COMPLICATION!
            await this._playComplicationSound();

            // Screen shake
            this.element.classList.add('shaking');
            setTimeout(() => this.element.classList.remove('shaking'), 600);

            // Flash effect
            complicationFlash.classList.add('active');

            // Show complication text
            complicationContainer.classList.add('visible');

            // Pulse the complication dice
            const complicationDice = this.element.querySelectorAll('.tension-slot-die.complication');
            complicationDice.forEach(die => {
                die.classList.add('pulsing');
            });

            // Show total after complication reveal
            await this._wait(1500);

            resultDetails.textContent = `${game.i18n.localize('TENSION_POOL.overlay.total')}: ${this.results.total} (${this.results.complicationCount} ${game.i18n.localize('TENSION_POOL.overlay.complications')})`;
            resultDetails.classList.add('visible', 'complication');
        } else {
            // Safe roll
            resultText.textContent = game.i18n.localize('TENSION_POOL.overlay.safe');
            resultText.classList.add('visible', 'safe');

            resultDetails.textContent = `${game.i18n.localize('TENSION_POOL.overlay.total')}: ${this.results.total}`;
            resultDetails.classList.add('visible', 'safe');

            // Green overlay pulse
            this.element.classList.add('safe-result');
        }
    }

    async _playRollSound() {
        // Check master sound toggle
        if (!getSetting('enableSounds')) return;
        // Check specific roll sound toggle
        if (!getSetting('enableRollSound')) return;

        const volume = getSetting('soundVolume');

        // Use custom sound if provided, otherwise use default
        const soundPath = this.customRollSound || 'sounds/dice.wav';

        try {
            await foundry.audio.AudioHelper.play({
                src: soundPath,
                volume: volume,
                autoplay: true,
                loop: false
            }, false);
        } catch (e) {
            console.warn(`${MODULE_ID} | Failed to play roll sound:`, e);
        }
    }

    async _playComplicationSound() {
        // Check master sound toggle
        if (!getSetting('enableSounds')) return;
        // Check specific complication sound toggle
        if (!getSetting('enableComplicationSound')) return;

        const volume = getSetting('soundVolume');

        // Use custom sound if provided, otherwise use default
        const soundPath = this.customComplicationSound || 'sounds/drums.wav';

        try {
            // Play a dramatic sound for complication
            await foundry.audio.AudioHelper.play({
                src: soundPath,
                volume: volume,
                autoplay: true,
                loop: false
            }, false);
        } catch (e) {
            console.warn(`${MODULE_ID} | Failed to play complication sound:`, e);
        }
    }

    async close() {
        if (this.isClosing) return;
        this.isClosing = true;

        this.element.classList.add('fading-out');
        await this._wait(1000);

        if (this.element && this.element.parentNode) {
            this.element.parentNode.removeChild(this.element);
        }
        this.element = null;
    }

    _wait(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}
