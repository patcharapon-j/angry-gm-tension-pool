/**
 * TensionPoolManager - Central data store and CRUD operations for tension pools
 */

import { MODULE_ID, getSetting, setSetting } from './settings.js';
import { emitSocket, SOCKET_EVENTS } from './socket-handler.js';

export class TensionPoolManager {
    static instance = null;

    static getInstance() {
        if (!this.instance) {
            this.instance = new TensionPoolManager();
        }
        return this.instance;
    }

    constructor() {
        this._pools = new Map();
        this._activePoolId = null;
    }

    // ═══════════════════════════════════════════════════════════════════════════
    // State Management
    // ═══════════════════════════════════════════════════════════════════════════

    async loadFromSettings() {
        const data = getSetting('poolData');
        this._pools.clear();

        if (data?.pools) {
            for (const [id, pool] of Object.entries(data.pools)) {
                this._pools.set(id, pool);
            }
        }

        this._activePoolId = data?.activePoolId || null;

        // If no active pool but pools exist, set first one as active
        if (!this._activePoolId && this._pools.size > 0) {
            this._activePoolId = this._pools.keys().next().value;
        }

        console.log(`${MODULE_ID} | Loaded ${this._pools.size} tension pools`);
    }

    async saveToSettings() {
        const data = {
            pools: Object.fromEntries(this._pools),
            activePoolId: this._activePoolId
        };
        await setSetting('poolData', data);
    }

    syncFromSocket(data) {
        if (data.pools) {
            this._pools.clear();
            for (const [id, pool] of Object.entries(data.pools)) {
                this._pools.set(id, pool);
            }
        }
        if (data.activePoolId !== undefined) {
            this._activePoolId = data.activePoolId;
        }

        // Re-render HUD
        if (ui.tensionHUD) {
            ui.tensionHUD.render();
        }
    }

    // ═══════════════════════════════════════════════════════════════════════════
    // Pool CRUD Operations
    // ═══════════════════════════════════════════════════════════════════════════

    async createPool(config = {}) {
        if (!game.user.isGM) {
            ui.notifications.warn(game.i18n.localize('TENSION_POOL.errors.gmOnly'));
            return null;
        }

        const id = foundry.utils.randomID();
        const defaultDiceType = getSetting('defaultDiceType');
        const defaultMaxDice = getSetting('defaultMaxDice');

        const pool = {
            id,
            name: config.name || game.i18n.localize('TENSION_POOL.defaults.poolName'),
            diceType: config.diceType || defaultDiceType,
            currentDice: config.currentDice || 0,
            maxDice: config.maxDice || defaultMaxDice,
            color: config.color || '#c42b2b',
            sounds: {
                add: config.sounds?.add || null,
                remove: config.sounds?.remove || null,
                roll: config.sounds?.roll || null,
                complication: config.sounds?.complication || null
            },
            visible: config.visible !== undefined ? config.visible : true,
            createdAt: Date.now()
        };

        this._pools.set(id, pool);

        // Set as active if first pool
        if (this._pools.size === 1) {
            this._activePoolId = id;
        }

        await this.saveToSettings();

        // Broadcast to all clients
        emitSocket({
            type: SOCKET_EVENTS.POOL_CREATED,
            pool,
            pools: Object.fromEntries(this._pools),
            activePoolId: this._activePoolId
        });

        // Re-render HUD
        if (ui.tensionHUD) {
            ui.tensionHUD.render();
        }

        return pool;
    }

    async updatePool(poolId, updates) {
        if (!game.user.isGM) {
            ui.notifications.warn(game.i18n.localize('TENSION_POOL.errors.gmOnly'));
            return null;
        }

        const pool = this._pools.get(poolId);
        if (!pool) {
            console.warn(`${MODULE_ID} | Pool ${poolId} not found`);
            return null;
        }

        // Merge updates
        const updatedPool = {
            ...pool,
            ...updates,
            sounds: { ...pool.sounds, ...updates.sounds }
        };

        this._pools.set(poolId, updatedPool);
        await this.saveToSettings();

        // Broadcast to all clients
        emitSocket({
            type: SOCKET_EVENTS.POOL_UPDATED,
            poolId,
            pool: updatedPool,
            pools: Object.fromEntries(this._pools)
        });

        // Re-render HUD
        if (ui.tensionHUD) {
            ui.tensionHUD.render();
        }

        return updatedPool;
    }

    async deletePool(poolId) {
        if (!game.user.isGM) {
            ui.notifications.warn(game.i18n.localize('TENSION_POOL.errors.gmOnly'));
            return false;
        }

        if (!this._pools.has(poolId)) {
            return false;
        }

        this._pools.delete(poolId);

        // Update active pool if needed
        if (this._activePoolId === poolId) {
            this._activePoolId = this._pools.size > 0 ? this._pools.keys().next().value : null;
        }

        await this.saveToSettings();

        // Broadcast to all clients
        emitSocket({
            type: SOCKET_EVENTS.POOL_DELETED,
            poolId,
            pools: Object.fromEntries(this._pools),
            activePoolId: this._activePoolId
        });

        // Re-render HUD
        if (ui.tensionHUD) {
            ui.tensionHUD.render();
        }

        return true;
    }

    getPool(poolId) {
        return this._pools.get(poolId);
    }

    getAllPools() {
        return Array.from(this._pools.values()).sort((a, b) => a.createdAt - b.createdAt);
    }

    getActivePool() {
        return this._activePoolId ? this._pools.get(this._activePoolId) : null;
    }

    setActivePool(poolId) {
        if (this._pools.has(poolId)) {
            this._activePoolId = poolId;
            this.saveToSettings();
        }
    }

    // ═══════════════════════════════════════════════════════════════════════════
    // Dice Operations
    // ═══════════════════════════════════════════════════════════════════════════

    async addDice(poolId, count = 1, reason = '') {
        if (!game.user.isGM) {
            ui.notifications.warn(game.i18n.localize('TENSION_POOL.errors.gmOnly'));
            return null;
        }

        const pool = this._pools.get(poolId);
        if (!pool) {
            console.warn(`${MODULE_ID} | Pool ${poolId} not found`);
            return null;
        }

        const previousCount = pool.currentDice;
        const newCount = Math.min(pool.currentDice + count, pool.maxDice);
        const actualAdded = newCount - previousCount;

        if (actualAdded <= 0) {
            ui.notifications.info(game.i18n.localize('TENSION_POOL.notifications.poolFull'));
            return pool;
        }

        pool.currentDice = newCount;
        this._pools.set(poolId, pool);
        await this.saveToSettings();

        // Broadcast to all clients (including self for animation)
        emitSocket({
            type: SOCKET_EVENTS.DICE_ADDED,
            userId: game.user.id,
            poolId,
            poolName: pool.name,
            poolColor: pool.color,
            diceType: pool.diceType,
            previousCount,
            newCount,
            addedCount: actualAdded,
            reason,
            pool
        });

        return pool;
    }

    async removeDice(poolId, count = 1) {
        if (!game.user.isGM) {
            ui.notifications.warn(game.i18n.localize('TENSION_POOL.errors.gmOnly'));
            return null;
        }

        const pool = this._pools.get(poolId);
        if (!pool) {
            console.warn(`${MODULE_ID} | Pool ${poolId} not found`);
            return null;
        }

        const previousCount = pool.currentDice;
        const newCount = Math.max(pool.currentDice - count, 0);
        const actualRemoved = previousCount - newCount;

        if (actualRemoved <= 0) {
            return pool;
        }

        pool.currentDice = newCount;
        this._pools.set(poolId, pool);
        await this.saveToSettings();

        // Broadcast to all clients
        emitSocket({
            type: SOCKET_EVENTS.DICE_REMOVED,
            userId: game.user.id,
            poolId,
            poolName: pool.name,
            poolColor: pool.color,
            diceType: pool.diceType,
            previousCount,
            newCount,
            removedCount: actualRemoved,
            pool
        });

        return pool;
    }

    async rollPool(poolId) {
        if (!game.user.isGM) {
            ui.notifications.warn(game.i18n.localize('TENSION_POOL.errors.gmOnly'));
            return null;
        }

        const pool = this._pools.get(poolId);
        if (!pool) {
            console.warn(`${MODULE_ID} | Pool ${poolId} not found`);
            return null;
        }

        if (pool.currentDice === 0) {
            ui.notifications.info(game.i18n.localize('TENSION_POOL.notifications.poolEmpty'));
            return null;
        }

        // Generate roll results
        const diceCount = pool.currentDice;
        const diceType = pool.diceType;
        const faces = parseInt(diceType.substring(1));

        const rolls = [];
        for (let i = 0; i < diceCount; i++) {
            rolls.push(Math.floor(Math.random() * faces) + 1);
        }

        const complicationTarget = getSetting('complicationTarget');
        const complications = rolls.filter(r => r <= complicationTarget);
        const hasComplication = complications.length > 0;
        const total = rolls.reduce((sum, r) => sum + r, 0);

        const results = {
            rolls,
            total,
            hasComplication,
            complicationCount: complications.length,
            diceType,
            diceCount
        };

        // Store pre-roll count for potential restoration
        const preRollCount = pool.currentDice;

        // Clear the pool after rolling
        pool.currentDice = 0;
        this._pools.set(poolId, pool);
        await this.saveToSettings();

        // Broadcast roll to all clients
        emitSocket({
            type: SOCKET_EVENTS.ROLL_STARTED,
            userId: game.user.id,
            userName: game.user.name,
            poolId,
            poolName: pool.name,
            poolColor: pool.color,
            results,
            pool
        });

        // Send chat message if enabled - delay until animation completes
        if (getSetting('showChatMessages')) {
            const animationSpeed = getSetting('animationSpeed');
            const suspenseTime = getSetting('suspenseTime');
            // Total time: initial wait (500ms) + animation + stagger delays + landing + suspense + result display
            const diceCount = results.diceCount;
            const staggerDelay = (diceCount - 1) * 250;
            const totalAnimationTime = 500 + animationSpeed + staggerDelay + 400 + suspenseTime + (results.hasComplication ? 2000 : 500);

            setTimeout(() => {
                this._sendRollChatMessage(pool, results);
            }, totalAnimationTime);
        }

        return results;
    }

    async clearPool(poolId) {
        if (!game.user.isGM) {
            ui.notifications.warn(game.i18n.localize('TENSION_POOL.errors.gmOnly'));
            return null;
        }

        const pool = this._pools.get(poolId);
        if (!pool) return null;

        pool.currentDice = 0;
        this._pools.set(poolId, pool);
        await this.saveToSettings();

        emitSocket({
            type: SOCKET_EVENTS.POOL_UPDATED,
            poolId,
            pool,
            pools: Object.fromEntries(this._pools)
        });

        if (ui.tensionHUD) {
            ui.tensionHUD.render();
        }

        return pool;
    }

    // ═══════════════════════════════════════════════════════════════════════════
    // Chat Integration
    // ═══════════════════════════════════════════════════════════════════════════

    async _sendRollChatMessage(pool, results) {
        const complicationTarget = getSetting('complicationTarget');

        const diceHTML = results.rolls.map((roll, i) => {
            const isComplication = roll <= complicationTarget;
            return `
                <div class="tension-chat-die ${isComplication ? 'complication' : ''}" style="--die-index: ${i}">
                    <div class="tension-chat-die-face">
                        <span class="tension-chat-die-value">${roll}</span>
                    </div>
                </div>`;
        }).join('');

        const resultClass = results.hasComplication ? 'complication' : 'safe';
        const resultText = results.hasComplication
            ? game.i18n.localize('TENSION_POOL.chat.complication')
            : game.i18n.localize('TENSION_POOL.chat.safe');

        const content = `
            <div class="tension-chat-card ${resultClass}" style="--pool-color: ${pool.color}; --dice-count: ${results.diceCount}">
                <div class="tension-chat-inner">
                    <div class="tension-chat-header">
                        <div class="tension-chat-icon">
                            <i class="fas fa-dice-d6"></i>
                        </div>
                        <div class="tension-chat-title-group">
                            <span class="tension-chat-title">${pool.name}</span>
                            <span class="tension-chat-subtitle">${results.diceCount}${results.diceType}</span>
                        </div>
                    </div>

                    <div class="tension-chat-dice-tray">
                        <div class="tension-chat-dice">
                            ${diceHTML}
                        </div>
                    </div>

                    <div class="tension-chat-outcome">
                        <div class="tension-chat-result-badge ${resultClass}">
                            <span class="tension-chat-result-text">${resultText}</span>
                        </div>
                        <div class="tension-chat-total">
                            <span class="tension-chat-total-label">${game.i18n.localize('TENSION_POOL.overlay.total')}</span>
                            <span class="tension-chat-total-value">${results.total}</span>
                        </div>
                        ${results.hasComplication ? `
                        <div class="tension-chat-complications">
                            ${results.complicationCount} ${game.i18n.localize('TENSION_POOL.chat.ones')}
                        </div>` : ''}
                    </div>
                </div>
            </div>
        `;

        await ChatMessage.create({
            content,
            speaker: ChatMessage.getSpeaker(),
            type: CONST.CHAT_MESSAGE_STYLES.OTHER
        });
    }

    // ═══════════════════════════════════════════════════════════════════════════
    // State Export (for socket sync)
    // ═══════════════════════════════════════════════════════════════════════════

    getFullState() {
        return {
            pools: Object.fromEntries(this._pools),
            activePoolId: this._activePoolId
        };
    }
}
