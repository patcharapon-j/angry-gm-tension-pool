/**
 * Angry GM Tension Pool
 * A dramatic tension pool system for Foundry VTT v13
 * Inspired by the Angry GM's tension pool mechanic
 */

import { MODULE_ID, registerSettings, getSetting } from './settings.js';
import { TensionPoolManager } from './TensionPoolManager.js';
import { TensionHUD } from './TensionHUD.js';
import { TensionControlPanel } from './TensionControlPanel.js';
import { TensionDiceOverlay } from './TensionDiceOverlay.js';
import { TensionAddDiceOverlay } from './TensionAddDiceOverlay.js';
import { initializeSocket, requestStateSync } from './socket-handler.js';

// ═══════════════════════════════════════════════════════════════════════════
// Module Initialization
// ═══════════════════════════════════════════════════════════════════════════

Hooks.once('init', () => {
    console.log(`${MODULE_ID} | Initializing Angry GM Tension Pool`);
    registerSettings();
});

Hooks.once('ready', () => {
    console.log(`${MODULE_ID} | Tension Pool Ready`);

    // Initialize the pool manager and load data
    const manager = TensionPoolManager.getInstance();
    manager.loadFromSettings();

    // Register global API for external access
    CONFIG.TensionPool = {
        TensionPoolManager,
        TensionHUD,
        TensionControlPanel,
        TensionDiceOverlay,
        TensionAddDiceOverlay,
        MODULE_ID
    };

    // Create and render the HUD
    ui.tensionHUD = new TensionHUD();
    ui.tensionHUD.render(true);

    // Initialize socket communication
    initializeSocket();

    // Request state sync if not GM (for late joiners)
    if (!game.user.isGM) {
        setTimeout(() => {
            requestStateSync();
        }, 1000);
    }

    // Add scene control button (GM only)
    Hooks.on('getSceneControlButtons', (controls) => {
        if (!game.user.isGM) return;

        const tokenControls = controls.find(c => c.name === 'token');
        if (tokenControls) {
            tokenControls.tools.push({
                name: 'tension-pool',
                title: game.i18n.localize('TENSION_POOL.controlButton'),
                icon: 'fas fa-dice-d6',
                button: true,
                onClick: () => new TensionControlPanel().render(true)
            });
        }
    });

    console.log(`${MODULE_ID} | Module fully initialized`);
});

// ═══════════════════════════════════════════════════════════════════════════
// Global API for Macros and External Access
// ═══════════════════════════════════════════════════════════════════════════

globalThis.TensionPool = {
    /**
     * Open the tension pool control panel
     */
    open: () => {
        new TensionControlPanel().render(true);
    },

    /**
     * Add dice to a pool
     * @param {string} poolId - The pool ID (or null for active pool)
     * @param {number} count - Number of dice to add
     * @param {string} reason - Optional reason text
     */
    addDie: async (poolId = null, count = 1, reason = '') => {
        const manager = TensionPoolManager.getInstance();
        const targetPoolId = poolId || manager.getActivePool()?.id;
        if (targetPoolId) {
            return manager.addDice(targetPoolId, count, reason);
        }
        ui.notifications.warn('No tension pool available');
        return null;
    },

    /**
     * Remove dice from a pool
     * @param {string} poolId - The pool ID (or null for active pool)
     * @param {number} count - Number of dice to remove
     */
    removeDie: async (poolId = null, count = 1) => {
        const manager = TensionPoolManager.getInstance();
        const targetPoolId = poolId || manager.getActivePool()?.id;
        if (targetPoolId) {
            return manager.removeDice(targetPoolId, count);
        }
        ui.notifications.warn('No tension pool available');
        return null;
    },

    /**
     * Roll a pool
     * @param {string} poolId - The pool ID (or null for active pool)
     */
    roll: async (poolId = null) => {
        const manager = TensionPoolManager.getInstance();
        const targetPoolId = poolId || manager.getActivePool()?.id;
        if (targetPoolId) {
            return manager.rollPool(targetPoolId);
        }
        ui.notifications.warn('No tension pool available');
        return null;
    },

    /**
     * Create a new pool
     * @param {Object} config - Pool configuration
     */
    createPool: async (config = {}) => {
        return TensionPoolManager.getInstance().createPool(config);
    },

    /**
     * Get a pool by ID
     * @param {string} poolId - The pool ID
     */
    getPool: (poolId) => {
        return TensionPoolManager.getInstance().getPool(poolId);
    },

    /**
     * Get all pools
     */
    getAllPools: () => {
        return TensionPoolManager.getInstance().getAllPools();
    },

    /**
     * Get the active pool
     */
    getActivePool: () => {
        return TensionPoolManager.getInstance().getActivePool();
    },

    /**
     * Set the active pool
     * @param {string} poolId - The pool ID to make active
     */
    setActivePool: (poolId) => {
        return TensionPoolManager.getInstance().setActivePool(poolId);
    }
};

// ═══════════════════════════════════════════════════════════════════════════
// Chat Command Support
// ═══════════════════════════════════════════════════════════════════════════

Hooks.on('chatMessage', (chatLog, message, chatData) => {
    // Only GM can use tension commands
    if (!game.user.isGM) return;

    // Match /tension commands
    const tensionRegex = /^\/tension\s+(\w+)(?:\s+(.+))?$/i;
    const match = message.match(tensionRegex);

    if (match) {
        const [, action, args] = match;
        handleChatCommand(action.toLowerCase(), args);
        return false; // Prevent message from being sent
    }
});

/**
 * Handle chat commands
 */
function handleChatCommand(action, args) {
    const manager = TensionPoolManager.getInstance();
    const activePool = manager.getActivePool();

    switch (action) {
        case 'add':
        case '+': {
            const count = parseInt(args) || 1;
            if (activePool) {
                manager.addDice(activePool.id, count, '');
            } else {
                ui.notifications.warn('No active tension pool. Create one first!');
            }
            break;
        }

        case 'remove':
        case '-': {
            const count = parseInt(args) || 1;
            if (activePool) {
                manager.removeDice(activePool.id, count);
            } else {
                ui.notifications.warn('No active tension pool.');
            }
            break;
        }

        case 'roll': {
            if (activePool) {
                manager.rollPool(activePool.id);
            } else {
                ui.notifications.warn('No active tension pool.');
            }
            break;
        }

        case 'create':
        case 'new': {
            const name = args || game.i18n.localize('TENSION_POOL.defaults.poolName');
            manager.createPool({ name });
            break;
        }

        case 'clear': {
            if (activePool) {
                manager.clearPool(activePool.id);
            }
            break;
        }

        case 'delete': {
            if (activePool) {
                manager.deletePool(activePool.id);
            }
            break;
        }

        case 'open':
        case 'config': {
            new TensionControlPanel().render(true);
            break;
        }

        case 'help': {
            ChatMessage.create({
                content: `
                    <div style="padding: 10px; background: rgba(0,0,0,0.1); border-radius: 4px;">
                        <h3 style="margin: 0 0 10px 0;">Tension Pool Commands</h3>
                        <ul style="margin: 0; padding-left: 20px;">
                            <li><code>/tension add [count]</code> - Add dice</li>
                            <li><code>/tension remove [count]</code> - Remove dice</li>
                            <li><code>/tension roll</code> - Roll the pool</li>
                            <li><code>/tension create [name]</code> - Create new pool</li>
                            <li><code>/tension clear</code> - Clear all dice</li>
                            <li><code>/tension delete</code> - Delete active pool</li>
                            <li><code>/tension open</code> - Open control panel</li>
                        </ul>
                    </div>
                `,
                whisper: [game.user.id]
            });
            break;
        }

        default:
            ui.notifications.warn(`Unknown tension command: ${action}. Use /tension help for available commands.`);
    }
}

// ═══════════════════════════════════════════════════════════════════════════
// Keybindings (Optional)
// ═══════════════════════════════════════════════════════════════════════════

Hooks.once('ready', () => {
    // Register keybindings if the game supports it
    if (game.keybindings) {
        game.keybindings.register(MODULE_ID, 'openControlPanel', {
            name: 'Open Tension Pool Control Panel',
            hint: 'Opens the GM control panel for managing tension pools',
            editable: [{ key: 'KeyT', modifiers: ['Control', 'Shift'] }],
            onDown: () => {
                if (game.user.isGM) {
                    new TensionControlPanel().render(true);
                }
                return true;
            },
            restricted: true
        });

        game.keybindings.register(MODULE_ID, 'quickAddDie', {
            name: 'Quick Add Tension Die',
            hint: 'Quickly add a die to the active tension pool',
            editable: [{ key: 'KeyT', modifiers: ['Shift'] }],
            onDown: () => {
                if (game.user.isGM) {
                    const activePool = TensionPoolManager.getInstance().getActivePool();
                    if (activePool) {
                        TensionPoolManager.getInstance().addDice(activePool.id, 1, '');
                    }
                }
                return true;
            },
            restricted: true
        });

        game.keybindings.register(MODULE_ID, 'quickRoll', {
            name: 'Quick Roll Tension Pool',
            hint: 'Quickly roll the active tension pool',
            editable: [{ key: 'KeyR', modifiers: ['Control', 'Shift'] }],
            onDown: () => {
                if (game.user.isGM) {
                    const activePool = TensionPoolManager.getInstance().getActivePool();
                    if (activePool) {
                        TensionPoolManager.getInstance().rollPool(activePool.id);
                    }
                }
                return true;
            },
            restricted: true
        });
    }
});

console.log(`${MODULE_ID} | Module script loaded`);
