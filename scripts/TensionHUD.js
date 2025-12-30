/**
 * TensionHUD - Persistent bottom bar showing all tension pools
 * Uses popOut: false pattern for DOM-attached rendering
 */

import { MODULE_ID, getSetting } from './settings.js';
import { TensionPoolManager } from './TensionPoolManager.js';

export class TensionHUD extends Application {
    constructor(options = {}) {
        super(options);
        this._animatingPools = new Set();
    }

    static get defaultOptions() {
        return foundry.utils.mergeObject(super.defaultOptions, {
            id: 'tension-pool-hud',
            classes: ['tension-pool-hud'],
            template: 'modules/angry-gm-tension-pool/templates/tension-hud.hbs',
            popOut: false,
            resizable: false
        });
    }

    getData() {
        const manager = TensionPoolManager.getInstance();
        let pools = manager.getAllPools();

        // Filter pools based on visibility for non-GM users
        if (!game.user.isGM) {
            pools = pools.filter(pool => pool.visible !== false);
        }

        const activePoolId = manager.getActivePool()?.id;

        return {
            pools: pools.map(pool => ({
                ...pool,
                isActive: pool.id === activePoolId,
                diceIcons: this._generateDiceIcons(pool),
                emptySlots: this._generateEmptySlots(pool)
            })),
            hasPools: pools.length > 0,
            isGM: game.user.isGM
        };
    }

    _generateDiceIcons(pool) {
        const icons = [];
        for (let i = 0; i < pool.currentDice; i++) {
            icons.push({
                index: i,
                diceType: pool.diceType,
                color: pool.color
            });
        }
        return icons;
    }

    _generateEmptySlots(pool) {
        const slots = [];
        for (let i = pool.currentDice; i < pool.maxDice; i++) {
            slots.push({ index: i });
        }
        return slots;
    }

    async _render(force = false, options = {}) {
        await super._render(force, options);
        this._attachToUI();
        this.updatePosition();
    }

    _attachToUI() {
        // Attach to document body with fixed positioning at top
        const container = document.body;

        if (container && this.element[0]) {
            // Remove from current parent if exists
            if (this.element[0].parentNode && this.element[0].parentNode !== container) {
                this.element[0].parentNode.removeChild(this.element[0]);
            }

            if (this.element[0].parentNode !== container) {
                container.appendChild(this.element[0]);
            }

            // Set fixed positioning at top center
            this.element[0].style.position = 'fixed';
            this.element[0].style.top = '10px';
            this.element[0].style.bottom = 'auto';
            this.element[0].style.left = '50%';
            this.element[0].style.right = 'auto';
            this.element[0].style.transform = 'translateX(-50%)';
            this.element[0].style.zIndex = '100';
        }
    }

    _getJustifyContent(position) {
        switch (position) {
            case 'bottom-left':
                return 'flex-start';
            case 'bottom-right':
                return 'flex-end';
            case 'bottom-center':
            default:
                return 'center';
        }
    }

    updatePosition() {
        if (!this.element[0]) return;

        const position = getSetting('hudPosition');
        this.element[0].style.justifyContent = this._getJustifyContent(position);
    }

    activateListeners(html) {
        super.activateListeners(html);

        // Pool selection
        html.find('[data-action="select-pool"]').click(this._onSelectPool.bind(this));

        // GM-only controls
        if (game.user.isGM) {
            html.find('[data-action="add-die"]').click(this._onAddDie.bind(this));
            html.find('[data-action="remove-die"]').click(this._onRemoveDie.bind(this));
            html.find('[data-action="roll-pool"]').click(this._onRollPool.bind(this));
            html.find('[data-action="open-config"]').click(this._onOpenConfig.bind(this));
            html.find('[data-action="create-pool"]').click(this._onCreatePool.bind(this));
        }

        // Tooltip initialization
        html.find('[data-tooltip]').each((i, el) => {
            el.setAttribute('title', el.dataset.tooltip);
        });
    }

    // ═══════════════════════════════════════════════════════════════════════════
    // Event Handlers
    // ═══════════════════════════════════════════════════════════════════════════

    _onSelectPool(event) {
        event.preventDefault();
        const poolId = event.currentTarget.closest('[data-pool-id]')?.dataset.poolId;
        if (poolId) {
            TensionPoolManager.getInstance().setActivePool(poolId);
            this.render();
        }
    }

    async _onAddDie(event) {
        event.preventDefault();
        event.stopPropagation();
        const poolId = event.currentTarget.closest('[data-pool-id]')?.dataset.poolId;
        if (poolId) {
            await TensionPoolManager.getInstance().addDice(poolId, 1);
        }
    }

    async _onRemoveDie(event) {
        event.preventDefault();
        event.stopPropagation();
        const poolId = event.currentTarget.closest('[data-pool-id]')?.dataset.poolId;
        if (poolId) {
            await TensionPoolManager.getInstance().removeDice(poolId, 1);
        }
    }

    async _onRollPool(event) {
        event.preventDefault();
        event.stopPropagation();
        const poolId = event.currentTarget.closest('[data-pool-id]')?.dataset.poolId;
        if (poolId) {
            await TensionPoolManager.getInstance().rollPool(poolId);
        }
    }

    _onOpenConfig(event) {
        event.preventDefault();
        event.stopPropagation();

        // Import dynamically to avoid circular dependency
        import('./TensionControlPanel.js').then(({ TensionControlPanel }) => {
            new TensionControlPanel().render(true);
        });
    }

    async _onCreatePool(event) {
        event.preventDefault();
        await TensionPoolManager.getInstance().createPool();
    }

    // ═══════════════════════════════════════════════════════════════════════════
    // Animation Methods
    // ═══════════════════════════════════════════════════════════════════════════

    animateDiceChange(poolId, isAdding) {
        if (!this.element[0]) return;

        const poolElement = this.element[0].querySelector(`[data-pool-id="${poolId}"]`);
        if (!poolElement) return;

        // Add animation class
        const animClass = isAdding ? 'dice-adding' : 'dice-removing';
        poolElement.classList.add(animClass);

        // Find the pips and animate the relevant one
        const pips = poolElement.querySelectorAll('.tension-pip.filled');
        if (pips.length > 0) {
            const targetPip = isAdding ? pips[pips.length - 1] : pips[0];
            targetPip.classList.add(isAdding ? 'pop-in' : 'pop-out');
        }

        // Remove animation class after animation completes
        setTimeout(() => {
            poolElement.classList.remove(animClass);
            pips.forEach(pip => {
                pip.classList.remove('pop-in', 'pop-out');
            });
        }, 500);

        // Highlight effect
        this.highlightPool(poolId);
    }

    highlightPool(poolId) {
        if (!this.element[0]) return;

        const poolElement = this.element[0].querySelector(`[data-pool-id="${poolId}"]`);
        if (!poolElement) return;

        poolElement.classList.add('highlighted');
        setTimeout(() => {
            poolElement.classList.remove('highlighted');
        }, 1000);
    }

    // ═══════════════════════════════════════════════════════════════════════════
    // Visibility
    // ═══════════════════════════════════════════════════════════════════════════

    show() {
        if (this.element[0]) {
            this.element[0].classList.remove('hidden');
        }
    }

    hide() {
        if (this.element[0]) {
            this.element[0].classList.add('hidden');
        }
    }
}
