/**
 * TensionControlPanel - GM dialog for pool management
 * Uses ApplicationV2 pattern for modern Foundry v13 UI
 */

import { MODULE_ID, getSetting } from './settings.js';
import { TensionPoolManager } from './TensionPoolManager.js';

const { ApplicationV2 } = foundry.applications.api;

export class TensionControlPanel extends ApplicationV2 {
    static DEFAULT_OPTIONS = {
        id: 'tension-control-panel',
        classes: ['tension-control-panel'],
        tag: 'div',
        window: {
            title: 'TENSION_POOL.controlPanel.title',
            icon: 'fas fa-dice-d6',
            resizable: true,
            minimizable: true
        },
        position: {
            width: 480,
            height: 'auto'
        }
    };

    constructor(options = {}) {
        super(options);
        this.editingPoolId = null;
    }

    get title() {
        return game.i18n.localize('TENSION_POOL.controlPanel.title');
    }

    async _prepareContext(options) {
        const context = await super._prepareContext(options);
        const manager = TensionPoolManager.getInstance();

        context.pools = manager.getAllPools().map(pool => ({
            ...pool,
            isActive: pool.id === manager.getActivePool()?.id,
            isFull: pool.currentDice >= pool.maxDice,
            isEmpty: pool.currentDice === 0
        }));

        context.hasPools = context.pools.length > 0;
        context.diceTypes = ['d4', 'd6', 'd8', 'd10', 'd12', 'd20'];
        context.defaultDiceType = getSetting('defaultDiceType');
        context.defaultMaxDice = getSetting('defaultMaxDice');

        // Editing state
        context.editingPool = this.editingPoolId ? manager.getPool(this.editingPoolId) : null;

        return context;
    }

    async _renderHTML(context, options) {
        const container = document.createElement('div');
        container.classList.add('tension-panel-container');

        container.innerHTML = `
            <!-- Header Section -->
            <div class="tension-panel-header">
                <h2 class="tension-panel-title">
                    <i class="fas fa-dice-d6"></i>
                    ${game.i18n.localize('TENSION_POOL.controlPanel.title')}
                </h2>
                <p class="tension-panel-subtitle">
                    ${game.i18n.localize('TENSION_POOL.controlPanel.subtitle')}
                </p>
            </div>

            <!-- Pool List -->
            <div class="tension-panel-pools">
                ${context.hasPools ? this._renderPoolList(context.pools) : this._renderEmptyState()}
            </div>

            <!-- Create New Pool Section -->
            <div class="tension-panel-create">
                <div class="tension-create-header">
                    <h3>${game.i18n.localize('TENSION_POOL.controlPanel.createNew')}</h3>
                </div>
                <div class="tension-create-form">
                    <div class="tension-form-row">
                        <label>${game.i18n.localize('TENSION_POOL.controlPanel.poolName')}</label>
                        <input type="text" name="newPoolName" placeholder="${game.i18n.localize('TENSION_POOL.defaults.poolName')}" class="tension-input">
                    </div>
                    <div class="tension-form-row tension-form-row-split">
                        <div class="tension-form-field">
                            <label>${game.i18n.localize('TENSION_POOL.controlPanel.diceType')}</label>
                            <select name="newPoolDiceType" class="tension-select">
                                ${context.diceTypes.map(dt => `
                                    <option value="${dt}" ${dt === context.defaultDiceType ? 'selected' : ''}>${dt}</option>
                                `).join('')}
                            </select>
                        </div>
                        <div class="tension-form-field">
                            <label>${game.i18n.localize('TENSION_POOL.controlPanel.maxDice')}</label>
                            <input type="number" name="newPoolMaxDice" value="${context.defaultMaxDice}" min="1" max="12" class="tension-input tension-input-small">
                        </div>
                        <div class="tension-form-field">
                            <label>${game.i18n.localize('TENSION_POOL.controlPanel.color')}</label>
                            <input type="color" name="newPoolColor" value="#c42b2b" class="tension-color-picker">
                        </div>
                    </div>
                    <button type="button" class="tension-btn tension-btn-primary" data-action="create-pool">
                        <i class="fas fa-plus"></i>
                        ${game.i18n.localize('TENSION_POOL.controlPanel.createPool')}
                    </button>
                </div>
            </div>

            <!-- Quick Actions -->
            <div class="tension-panel-actions">
                <button type="button" class="tension-btn tension-btn-secondary" data-action="roll-all" ${!context.hasPools ? 'disabled' : ''}>
                    <i class="fas fa-dice"></i>
                    ${game.i18n.localize('TENSION_POOL.controlPanel.rollAll')}
                </button>
                <button type="button" class="tension-btn tension-btn-danger" data-action="clear-all" ${!context.hasPools ? 'disabled' : ''}>
                    <i class="fas fa-trash"></i>
                    ${game.i18n.localize('TENSION_POOL.controlPanel.clearAll')}
                </button>
            </div>
        `;

        return container;
    }

    _renderPoolList(pools) {
        return pools.map(pool => `
            <div class="tension-pool-item ${pool.isActive ? 'active' : ''} ${pool.visible === false ? 'hidden-pool' : ''}" data-pool-id="${pool.id}" style="--pool-color: ${pool.color}">
                <div class="tension-pool-info">
                    <div class="tension-pool-name-row">
                        <span class="tension-pool-color-dot" style="background: ${pool.color}"></span>
                        <span class="tension-pool-name">${pool.name}</span>
                        <span class="tension-pool-badge">${pool.diceType}</span>
                        ${pool.visible === false ? `<span class="tension-pool-visibility-icon" title="${game.i18n.localize('TENSION_POOL.controlPanel.hiddenFromPlayers')}"><i class="fas fa-eye-slash"></i></span>` : ''}
                    </div>
                    <div class="tension-pool-stats">
                        <div class="tension-pool-dice-display">
                            ${this._renderMiniDice(pool)}
                        </div>
                        <span class="tension-pool-count">${pool.currentDice}/${pool.maxDice}</span>
                    </div>
                </div>
                <div class="tension-pool-actions">
                    <button class="tension-pool-btn minus" data-action="remove-die" data-pool-id="${pool.id}" ${pool.isEmpty ? 'disabled' : ''}>
                        <i class="fas fa-minus"></i>
                    </button>
                    <button class="tension-pool-btn plus" data-action="add-die" data-pool-id="${pool.id}" ${pool.isFull ? 'disabled' : ''}>
                        <i class="fas fa-plus"></i>
                    </button>
                    <button class="tension-pool-btn roll" data-action="roll-pool" data-pool-id="${pool.id}" ${pool.isEmpty ? 'disabled' : ''}>
                        <i class="fas fa-dice"></i>
                    </button>
                    <button class="tension-pool-btn edit" data-action="edit-pool" data-pool-id="${pool.id}">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="tension-pool-btn delete" data-action="delete-pool" data-pool-id="${pool.id}">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
        `).join('');
    }

    _renderMiniDice(pool) {
        let html = '';
        for (let i = 0; i < pool.maxDice; i++) {
            const filled = i < pool.currentDice;
            html += `<div class="tension-mini-die ${filled ? 'filled' : 'empty'}" style="--pool-color: ${pool.color}"></div>`;
        }
        return html;
    }

    _renderEmptyState() {
        return `
            <div class="tension-empty-state">
                <i class="fas fa-dice-d6"></i>
                <p>${game.i18n.localize('TENSION_POOL.controlPanel.noPools')}</p>
            </div>
        `;
    }

    _replaceHTML(result, content, options) {
        const windowContent = this.element.querySelector('.window-content');
        if (windowContent) {
            windowContent.innerHTML = '';
            windowContent.appendChild(result);
        }
    }

    _onRender(context, options) {
        super._onRender(context, options);

        const html = this.element;
        if (!html) return;

        // Create pool
        html.querySelector('[data-action="create-pool"]')?.addEventListener('click', () => this._onCreatePool());

        // Pool actions
        html.querySelectorAll('[data-action="add-die"]').forEach(btn => {
            btn.addEventListener('click', (e) => this._onAddDie(e));
        });

        html.querySelectorAll('[data-action="remove-die"]').forEach(btn => {
            btn.addEventListener('click', (e) => this._onRemoveDie(e));
        });

        html.querySelectorAll('[data-action="roll-pool"]').forEach(btn => {
            btn.addEventListener('click', (e) => this._onRollPool(e));
        });

        html.querySelectorAll('[data-action="edit-pool"]').forEach(btn => {
            btn.addEventListener('click', (e) => this._onEditPool(e));
        });

        html.querySelectorAll('[data-action="delete-pool"]').forEach(btn => {
            btn.addEventListener('click', (e) => this._onDeletePool(e));
        });

        // Bulk actions
        html.querySelector('[data-action="roll-all"]')?.addEventListener('click', () => this._onRollAll());
        html.querySelector('[data-action="clear-all"]')?.addEventListener('click', () => this._onClearAll());
    }

    // ═══════════════════════════════════════════════════════════════════════════
    // Event Handlers
    // ═══════════════════════════════════════════════════════════════════════════

    async _onCreatePool() {
        const html = this.element;
        const name = html.querySelector('[name="newPoolName"]')?.value || '';
        const diceType = html.querySelector('[name="newPoolDiceType"]')?.value || 'd6';
        const maxDice = parseInt(html.querySelector('[name="newPoolMaxDice"]')?.value) || 6;
        const color = html.querySelector('[name="newPoolColor"]')?.value || '#c42b2b';

        await TensionPoolManager.getInstance().createPool({
            name: name || game.i18n.localize('TENSION_POOL.defaults.poolName'),
            diceType,
            maxDice,
            color
        });

        // Clear form
        const nameInput = html.querySelector('[name="newPoolName"]');
        if (nameInput) nameInput.value = '';

        this.render();
    }

    async _onAddDie(event) {
        const poolId = event.currentTarget.dataset.poolId;
        await TensionPoolManager.getInstance().addDice(poolId, 1);
        this.render();
    }

    async _onRemoveDie(event) {
        const poolId = event.currentTarget.dataset.poolId;
        await TensionPoolManager.getInstance().removeDice(poolId, 1);
        this.render();
    }

    async _onRollPool(event) {
        const poolId = event.currentTarget.dataset.poolId;
        await TensionPoolManager.getInstance().rollPool(poolId);
        this.render();
    }

    async _onEditPool(event) {
        const poolId = event.currentTarget.dataset.poolId;
        const pool = TensionPoolManager.getInstance().getPool(poolId);

        if (!pool) return;

        // Show edit dialog
        new TensionPoolEditDialog(pool, async (updates) => {
            await TensionPoolManager.getInstance().updatePool(poolId, updates);
            this.render();
        }).render(true);
    }

    async _onDeletePool(event) {
        const poolId = event.currentTarget.dataset.poolId;
        const pool = TensionPoolManager.getInstance().getPool(poolId);

        if (!pool) return;

        const confirmed = await Dialog.confirm({
            title: game.i18n.localize('TENSION_POOL.controlPanel.deleteConfirmTitle'),
            content: `<p>${game.i18n.format('TENSION_POOL.controlPanel.deleteConfirmContent', { name: pool.name })}</p>`,
            yes: () => true,
            no: () => false
        });

        if (confirmed) {
            await TensionPoolManager.getInstance().deletePool(poolId);
            this.render();
        }
    }

    async _onRollAll() {
        const pools = TensionPoolManager.getInstance().getAllPools();
        for (const pool of pools) {
            if (pool.currentDice > 0) {
                await TensionPoolManager.getInstance().rollPool(pool.id);
            }
        }
        this.render();
    }

    async _onClearAll() {
        const confirmed = await Dialog.confirm({
            title: game.i18n.localize('TENSION_POOL.controlPanel.clearAllTitle'),
            content: `<p>${game.i18n.localize('TENSION_POOL.controlPanel.clearAllContent')}</p>`,
            yes: () => true,
            no: () => false
        });

        if (confirmed) {
            const pools = TensionPoolManager.getInstance().getAllPools();
            for (const pool of pools) {
                await TensionPoolManager.getInstance().clearPool(pool.id);
            }
            this.render();
        }
    }
}

/**
 * Simple edit dialog for individual pool configuration
 */
class TensionPoolEditDialog extends FormApplication {
    constructor(pool, callback) {
        super({});
        this.pool = pool;
        this.callback = callback;
    }

    static get defaultOptions() {
        return foundry.utils.mergeObject(super.defaultOptions, {
            id: 'tension-pool-edit',
            classes: ['tension-pool-edit'],
            title: 'Edit Pool',
            template: 'modules/angry-gm-tension-pool/templates/pool-edit.hbs',
            width: 400,
            height: 'auto'
        });
    }

    getData() {
        return {
            pool: this.pool,
            diceTypes: ['d4', 'd6', 'd8', 'd10', 'd12', 'd20']
        };
    }

    activateListeners(html) {
        super.activateListeners(html);

        // File picker buttons
        html.find('[data-action="file-picker"]').click(async (event) => {
            event.preventDefault();
            const button = event.currentTarget;
            const target = button.dataset.target;
            const input = html.find(`[name="${target}"]`)[0];

            const fp = new FilePicker({
                type: 'audio',
                current: input?.value || '',
                callback: (path) => {
                    if (input) input.value = path;
                }
            });
            fp.browse();
        });
    }

    async _updateObject(event, formData) {
        if (this.callback) {
            // Transform flat form data with dot notation into nested object
            const updates = {};
            for (const [key, value] of Object.entries(formData)) {
                if (key.startsWith('sounds.')) {
                    if (!updates.sounds) updates.sounds = {};
                    const soundKey = key.replace('sounds.', '');
                    updates.sounds[soundKey] = value || null;
                } else {
                    updates[key] = value;
                }
            }
            await this.callback(updates);
        }
    }
}
