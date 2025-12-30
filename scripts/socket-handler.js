/**
 * Socket Handler for Angry GM Tension Pool
 * Manages all socket communication between GM and players
 */

import { MODULE_ID, getSetting } from './settings.js';
import { TensionPoolManager } from './TensionPoolManager.js';
import { TensionAddDiceOverlay } from './TensionAddDiceOverlay.js';
import { TensionDiceOverlay } from './TensionDiceOverlay.js';

/**
 * Check if a pool is visible to the current user
 */
function isPoolVisibleToUser(pool) {
    // GM always sees everything
    if (game.user.isGM) return true;
    // Check pool visibility flag (default to true if not set)
    return pool?.visible !== false;
}

export const SOCKET_EVENTS = {
    // Pool state changes
    POOL_CREATED: 'poolCreated',
    POOL_UPDATED: 'poolUpdated',
    POOL_DELETED: 'poolDeleted',

    // Dice operations
    DICE_ADDED: 'diceAdded',
    DICE_REMOVED: 'diceRemoved',

    // Roll operations
    ROLL_STARTED: 'rollStarted',
    ROLL_RESULT: 'rollResult',

    // State sync
    REQUEST_STATE: 'requestState',
    SYNC_STATE: 'syncState'
};

/**
 * Emit a socket message to all connected clients
 */
export function emitSocket(data) {
    game.socket?.emit(`module.${MODULE_ID}`, {
        ...data,
        senderId: game.user.id
    });

    // Also handle locally for the sender
    handleLocalMessage(data);
}

/**
 * Handle socket messages received from other clients
 */
export function handleSocketMessage(data) {
    // Ignore messages from self (already handled locally)
    if (data.senderId === game.user.id) {
        return;
    }

    console.log(`${MODULE_ID} | Received socket message:`, data.type);

    switch (data.type) {
        case SOCKET_EVENTS.POOL_CREATED:
        case SOCKET_EVENTS.POOL_UPDATED:
        case SOCKET_EVENTS.POOL_DELETED:
            handlePoolStateChange(data);
            break;

        case SOCKET_EVENTS.DICE_ADDED:
            handleDiceAdded(data);
            break;

        case SOCKET_EVENTS.DICE_REMOVED:
            handleDiceRemoved(data);
            break;

        case SOCKET_EVENTS.ROLL_STARTED:
            handleRollStarted(data);
            break;

        case SOCKET_EVENTS.REQUEST_STATE:
            handleStateRequest(data);
            break;

        case SOCKET_EVENTS.SYNC_STATE:
            handleStateSync(data);
            break;

        default:
            console.warn(`${MODULE_ID} | Unknown socket event:`, data.type);
    }
}

/**
 * Handle messages locally (for sender)
 */
function handleLocalMessage(data) {
    switch (data.type) {
        case SOCKET_EVENTS.DICE_ADDED:
            showAddDiceAnimation(data);
            break;

        case SOCKET_EVENTS.DICE_REMOVED:
            showRemoveDiceAnimation(data);
            break;

        case SOCKET_EVENTS.ROLL_STARTED:
            showRollOverlay(data);
            break;
    }
}

// ═══════════════════════════════════════════════════════════════════════════
// Event Handlers
// ═══════════════════════════════════════════════════════════════════════════

function handlePoolStateChange(data) {
    const manager = TensionPoolManager.getInstance();
    manager.syncFromSocket(data);
}

function handleDiceAdded(data) {
    // Sync state
    const manager = TensionPoolManager.getInstance();
    if (data.pool) {
        manager.syncFromSocket({ pools: { [data.poolId]: data.pool } });
    }

    // Show animation
    showAddDiceAnimation(data);
}

function handleDiceRemoved(data) {
    // Sync state
    const manager = TensionPoolManager.getInstance();
    if (data.pool) {
        manager.syncFromSocket({ pools: { [data.poolId]: data.pool } });
    }

    // Show animation
    showRemoveDiceAnimation(data);
}

function handleRollStarted(data) {
    // Sync state (pool is now empty)
    const manager = TensionPoolManager.getInstance();
    if (data.pool) {
        manager.syncFromSocket({ pools: { [data.poolId]: data.pool } });
    }

    // Show roll overlay
    showRollOverlay(data);
}

function handleStateRequest(data) {
    // Only GM responds to state requests
    if (!game.user.isGM) return;

    const manager = TensionPoolManager.getInstance();
    const state = manager.getFullState();

    game.socket?.emit(`module.${MODULE_ID}`, {
        type: SOCKET_EVENTS.SYNC_STATE,
        senderId: game.user.id,
        targetId: data.senderId,
        ...state
    });
}

function handleStateSync(data) {
    // Only process if this message is for us
    if (data.targetId && data.targetId !== game.user.id) return;

    const manager = TensionPoolManager.getInstance();
    manager.syncFromSocket(data);
}

// ═══════════════════════════════════════════════════════════════════════════
// Animation Triggers
// ═══════════════════════════════════════════════════════════════════════════

function showAddDiceAnimation(data) {
    // Check if pool is visible to this user
    if (!isPoolVisibleToUser(data.pool)) {
        return;
    }

    // Check if overlay is enabled for this client
    if (!getSetting('enableAddRemoveOverlay')) {
        // Still update HUD even if overlay is disabled
        if (ui.tensionHUD) {
            ui.tensionHUD.render();
            ui.tensionHUD.animateDiceChange(data.poolId, true);
        }
        return;
    }

    const overlay = new TensionAddDiceOverlay({
        action: 'add',
        poolName: data.poolName,
        poolColor: data.poolColor,
        diceType: data.diceType,
        count: data.addedCount,
        newTotal: data.newCount,
        maxDice: data.pool?.maxDice || 6,
        reason: data.reason,
        customSound: data.pool?.sounds?.add || getSetting('customAddSound')
    });
    overlay.show();

    // Update HUD with animation
    if (ui.tensionHUD) {
        ui.tensionHUD.render();
        ui.tensionHUD.animateDiceChange(data.poolId, true);
    }
}

function showRemoveDiceAnimation(data) {
    // Check if pool is visible to this user
    if (!isPoolVisibleToUser(data.pool)) {
        return;
    }

    // Check if overlay is enabled for this client
    if (!getSetting('enableAddRemoveOverlay')) {
        // Still update HUD even if overlay is disabled
        if (ui.tensionHUD) {
            ui.tensionHUD.render();
            ui.tensionHUD.animateDiceChange(data.poolId, false);
        }
        return;
    }

    const overlay = new TensionAddDiceOverlay({
        action: 'remove',
        poolName: data.poolName,
        poolColor: data.poolColor,
        diceType: data.diceType,
        count: data.removedCount,
        newTotal: data.newCount,
        maxDice: data.pool?.maxDice || 6,
        customSound: data.pool?.sounds?.remove || getSetting('customRemoveSound')
    });
    overlay.show();

    // Update HUD with animation
    if (ui.tensionHUD) {
        ui.tensionHUD.render();
        ui.tensionHUD.animateDiceChange(data.poolId, false);
    }
}

function showRollOverlay(data) {
    // Check if pool is visible to this user
    if (!isPoolVisibleToUser(data.pool)) {
        return;
    }

    // Check if roll overlay is enabled for this client
    if (!getSetting('enableRollOverlay')) {
        // Still update HUD even if overlay is disabled
        if (ui.tensionHUD) {
            ui.tensionHUD.render();
        }
        return;
    }

    const overlay = new TensionDiceOverlay({
        poolName: data.poolName,
        poolColor: data.poolColor,
        results: data.results,
        performerName: data.userName,
        customRollSound: data.pool?.sounds?.roll || getSetting('customRollSound'),
        customComplicationSound: data.pool?.sounds?.complication || getSetting('customComplicationSound')
    });
    overlay.show();

    // Update HUD (pool is now empty)
    if (ui.tensionHUD) {
        ui.tensionHUD.render();
    }
}

// ═══════════════════════════════════════════════════════════════════════════
// Initialization
// ═══════════════════════════════════════════════════════════════════════════

export function initializeSocket() {
    game.socket?.on(`module.${MODULE_ID}`, handleSocketMessage);
    console.log(`${MODULE_ID} | Socket listener initialized`);
}

export function requestStateSync() {
    if (!game.user.isGM) {
        emitSocket({
            type: SOCKET_EVENTS.REQUEST_STATE
        });
    }
}
