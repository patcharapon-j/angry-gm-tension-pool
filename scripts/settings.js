/**
 * Settings Registration for Angry GM Tension Pool
 */

export const MODULE_ID = 'angry-gm-tension-pool';

export function registerSettings() {
    // World-scoped: Pool data storage (hidden)
    game.settings.register(MODULE_ID, 'poolData', {
        name: 'Pool Data Storage',
        scope: 'world',
        config: false,
        type: Object,
        default: {
            pools: {},
            activePoolId: null
        }
    });

    // Animation speed for dice rolls
    game.settings.register(MODULE_ID, 'animationSpeed', {
        name: game.i18n.localize('TENSION_POOL.settings.animationSpeed.name'),
        hint: game.i18n.localize('TENSION_POOL.settings.animationSpeed.hint'),
        scope: 'client',
        config: true,
        type: Number,
        default: 2500,
        range: {
            min: 1500,
            max: 5000,
            step: 250
        }
    });

    // Suspense pause before result
    game.settings.register(MODULE_ID, 'suspenseTime', {
        name: game.i18n.localize('TENSION_POOL.settings.suspenseTime.name'),
        hint: game.i18n.localize('TENSION_POOL.settings.suspenseTime.hint'),
        scope: 'client',
        config: true,
        type: Number,
        default: 1000,
        range: {
            min: 0,
            max: 3000,
            step: 250
        }
    });

    // Sound effect volume
    game.settings.register(MODULE_ID, 'soundVolume', {
        name: game.i18n.localize('TENSION_POOL.settings.soundVolume.name'),
        hint: game.i18n.localize('TENSION_POOL.settings.soundVolume.hint'),
        scope: 'client',
        config: true,
        type: Number,
        default: 0.7,
        range: {
            min: 0,
            max: 1,
            step: 0.1
        }
    });

    // Show chat messages for rolls
    game.settings.register(MODULE_ID, 'showChatMessages', {
        name: game.i18n.localize('TENSION_POOL.settings.showChatMessages.name'),
        hint: game.i18n.localize('TENSION_POOL.settings.showChatMessages.hint'),
        scope: 'world',
        config: true,
        type: Boolean,
        default: true
    });

    // Default dice type for new pools
    game.settings.register(MODULE_ID, 'defaultDiceType', {
        name: game.i18n.localize('TENSION_POOL.settings.defaultDiceType.name'),
        hint: game.i18n.localize('TENSION_POOL.settings.defaultDiceType.hint'),
        scope: 'world',
        config: true,
        type: String,
        default: 'd6',
        choices: {
            'd4': 'd4',
            'd6': 'd6',
            'd8': 'd8',
            'd10': 'd10',
            'd12': 'd12',
            'd20': 'd20'
        }
    });

    // Default max dice for new pools
    game.settings.register(MODULE_ID, 'defaultMaxDice', {
        name: game.i18n.localize('TENSION_POOL.settings.defaultMaxDice.name'),
        hint: game.i18n.localize('TENSION_POOL.settings.defaultMaxDice.hint'),
        scope: 'world',
        config: true,
        type: Number,
        default: 6,
        range: {
            min: 1,
            max: 12,
            step: 1
        }
    });

    // HUD position
    game.settings.register(MODULE_ID, 'hudPosition', {
        name: game.i18n.localize('TENSION_POOL.settings.hudPosition.name'),
        hint: game.i18n.localize('TENSION_POOL.settings.hudPosition.hint'),
        scope: 'client',
        config: true,
        type: String,
        default: 'bottom-center',
        choices: {
            'bottom-center': game.i18n.localize('TENSION_POOL.settings.hudPosition.choices.bottomCenter'),
            'bottom-left': game.i18n.localize('TENSION_POOL.settings.hudPosition.choices.bottomLeft'),
            'bottom-right': game.i18n.localize('TENSION_POOL.settings.hudPosition.choices.bottomRight'),
            'top-center': game.i18n.localize('TENSION_POOL.settings.hudPosition.choices.topCenter')
        },
        onChange: () => {
            if (ui.tensionHUD) {
                ui.tensionHUD.updatePosition();
            }
        }
    });

    // Enable sound effects
    game.settings.register(MODULE_ID, 'enableSounds', {
        name: game.i18n.localize('TENSION_POOL.settings.enableSounds.name'),
        hint: game.i18n.localize('TENSION_POOL.settings.enableSounds.hint'),
        scope: 'client',
        config: true,
        type: Boolean,
        default: true
    });

    // Complication target number (what number triggers complication)
    game.settings.register(MODULE_ID, 'complicationTarget', {
        name: game.i18n.localize('TENSION_POOL.settings.complicationTarget.name'),
        hint: game.i18n.localize('TENSION_POOL.settings.complicationTarget.hint'),
        scope: 'world',
        config: true,
        type: Number,
        default: 1,
        range: {
            min: 1,
            max: 6,
            step: 1
        }
    });

    // ═══════════════════════════════════════════════════════════════════════════
    // Sound Effect Settings
    // ═══════════════════════════════════════════════════════════════════════════

    // Enable add dice sound
    game.settings.register(MODULE_ID, 'enableAddSound', {
        name: game.i18n.localize('TENSION_POOL.settings.enableAddSound.name'),
        hint: game.i18n.localize('TENSION_POOL.settings.enableAddSound.hint'),
        scope: 'client',
        config: true,
        type: Boolean,
        default: true
    });

    // Enable remove dice sound
    game.settings.register(MODULE_ID, 'enableRemoveSound', {
        name: game.i18n.localize('TENSION_POOL.settings.enableRemoveSound.name'),
        hint: game.i18n.localize('TENSION_POOL.settings.enableRemoveSound.hint'),
        scope: 'client',
        config: true,
        type: Boolean,
        default: true
    });

    // Enable roll sound
    game.settings.register(MODULE_ID, 'enableRollSound', {
        name: game.i18n.localize('TENSION_POOL.settings.enableRollSound.name'),
        hint: game.i18n.localize('TENSION_POOL.settings.enableRollSound.hint'),
        scope: 'client',
        config: true,
        type: Boolean,
        default: true
    });

    // Enable complication sound
    game.settings.register(MODULE_ID, 'enableComplicationSound', {
        name: game.i18n.localize('TENSION_POOL.settings.enableComplicationSound.name'),
        hint: game.i18n.localize('TENSION_POOL.settings.enableComplicationSound.hint'),
        scope: 'client',
        config: true,
        type: Boolean,
        default: true
    });

    // Custom add dice sound path
    game.settings.register(MODULE_ID, 'customAddSound', {
        name: game.i18n.localize('TENSION_POOL.settings.customAddSound.name'),
        hint: game.i18n.localize('TENSION_POOL.settings.customAddSound.hint'),
        scope: 'world',
        config: true,
        type: String,
        default: '',
        filePicker: 'audio'
    });

    // Custom remove dice sound path
    game.settings.register(MODULE_ID, 'customRemoveSound', {
        name: game.i18n.localize('TENSION_POOL.settings.customRemoveSound.name'),
        hint: game.i18n.localize('TENSION_POOL.settings.customRemoveSound.hint'),
        scope: 'world',
        config: true,
        type: String,
        default: '',
        filePicker: 'audio'
    });

    // Custom roll sound path
    game.settings.register(MODULE_ID, 'customRollSound', {
        name: game.i18n.localize('TENSION_POOL.settings.customRollSound.name'),
        hint: game.i18n.localize('TENSION_POOL.settings.customRollSound.hint'),
        scope: 'world',
        config: true,
        type: String,
        default: '',
        filePicker: 'audio'
    });

    // Custom complication sound path
    game.settings.register(MODULE_ID, 'customComplicationSound', {
        name: game.i18n.localize('TENSION_POOL.settings.customComplicationSound.name'),
        hint: game.i18n.localize('TENSION_POOL.settings.customComplicationSound.hint'),
        scope: 'world',
        config: true,
        type: String,
        default: '',
        filePicker: 'audio'
    });

    // ═══════════════════════════════════════════════════════════════════════════
    // Overlay Settings
    // ═══════════════════════════════════════════════════════════════════════════

    // Enable add/remove dice overlay
    game.settings.register(MODULE_ID, 'enableAddRemoveOverlay', {
        name: game.i18n.localize('TENSION_POOL.settings.enableAddRemoveOverlay.name'),
        hint: game.i18n.localize('TENSION_POOL.settings.enableAddRemoveOverlay.hint'),
        scope: 'client',
        config: true,
        type: Boolean,
        default: true
    });

    // Enable roll overlay
    game.settings.register(MODULE_ID, 'enableRollOverlay', {
        name: game.i18n.localize('TENSION_POOL.settings.enableRollOverlay.name'),
        hint: game.i18n.localize('TENSION_POOL.settings.enableRollOverlay.hint'),
        scope: 'client',
        config: true,
        type: Boolean,
        default: true
    });
}

/**
 * Get a setting value
 */
export function getSetting(key) {
    return game.settings.get(MODULE_ID, key);
}

/**
 * Set a setting value
 */
export async function setSetting(key, value) {
    return game.settings.set(MODULE_ID, key, value);
}
