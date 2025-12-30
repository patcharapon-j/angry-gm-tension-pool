# Angry GM Tension Pool

A dramatic tension pool system for Foundry VTT v13, inspired by [The Angry GM's tension pool mechanic](https://theangrygm.com/). Build suspense with configurable dice pools, beautiful animations, and complication mechanics. All players see the tension rise in real-time!

## Features

- **Multiple Tension Pools** - Create and manage multiple named pools simultaneously
- **Real-Time Synchronization** - All players see dice being added, removed, and rolled in real-time via sockets
- **Beautiful Overlays** - Dramatic fullscreen overlays for dice rolls and complications
- **Configurable Dice Types** - Support for d4, d6, d8, d10, d12, and d20
- **Complication System** - Configurable complication targets (roll 1 to trigger!)
- **Customizable HUD** - Position the tension HUD where you want it
- **Custom Sounds** - Support for custom sound effects per pool
- **Chat Integration** - Post roll results to chat
- **Macro/API Support** - Full API for external access and macros
- **Chat Commands** - Control pools directly from chat
- **Keyboard Shortcuts** - Quick access keybindings for common actions

## Installation

### Manual Installation
1. Download the latest release from the [Releases](https://github.com/patcharapon-j/angry-gm-tension-pool/releases) page
2. Extract the `module.zip` to your `Data/modules/` folder
3. Enable the module in your Foundry VTT world

### Manifest URL
```
https://github.com/patcharapon-j/angry-gm-tension-pool/releases/latest/download/module.json
```

## Usage

### GM Control Panel
- Click the dice icon in the token controls sidebar to open the control panel
- Use `Ctrl+Shift+T` to quickly open the control panel
- Create, edit, and manage multiple tension pools

### HUD Controls
The tension HUD displays the current pool state to all players. GMs can:
- Click the **+** button to add dice
- Click the **-** button to remove dice
- Click the **Roll** button to roll the pool

### Chat Commands (GM Only)
```
/tension add [count]     - Add dice to the active pool
/tension remove [count]  - Remove dice from the active pool
/tension roll            - Roll the active pool
/tension create [name]   - Create a new pool
/tension clear           - Clear all dice from the active pool
/tension delete          - Delete the active pool
/tension open            - Open the control panel
/tension help            - Show available commands
```

### Keyboard Shortcuts
- `Ctrl+Shift+T` - Open control panel
- `Shift+T` - Quick add a die
- `Ctrl+Shift+R` - Quick roll the pool

### Macro/API Usage
```javascript
// Open the control panel
TensionPool.open();

// Add dice to the active pool
TensionPool.addDie(null, 2, "Searched the room");

// Remove dice
TensionPool.removeDie(null, 1);

// Roll the pool
TensionPool.roll();

// Create a new pool
TensionPool.createPool({ name: "Dungeon Tension", diceType: "d6", maxDice: 6 });

// Get pool information
TensionPool.getActivePool();
TensionPool.getAllPools();
```

## Settings

| Setting | Description |
|---------|-------------|
| Animation Speed | Duration of dice roll animations |
| Suspense Pause | Delay before revealing results |
| Sound Volume | Volume for sound effects |
| Show Chat Messages | Post results to chat |
| Default Dice Type | Default dice for new pools |
| Default Max Dice | Default capacity for new pools |
| HUD Position | Where to display the HUD |
| Complication Target | Number to trigger complications |
| Enable Sounds | Master toggle for sounds |
| Custom Sounds | Per-pool custom sound files |

## How the Tension Pool Works

The Angry GM's tension pool is a simple but effective mechanic for building suspense:

1. **Add Dice** - Add a die to the pool when players do something that could attract attention (searching, making noise, taking time)
2. **Roll the Pool** - When the pool is full (or at dramatic moments), roll all the dice
3. **Complications** - Any die showing 1 (or your configured target) triggers a complication!
4. **Reset** - After rolling, the pool resets

The beauty is in the anticipation - players watch the dice pile up, knowing that eventually something bad might happen!

## Compatibility

- **Foundry VTT**: v13+
- **System**: System agnostic (works with any game system)

## License

MIT License - See [LICENSE](LICENSE) for details.

## Credits

- Inspired by [The Angry GM](https://theangrygm.com/) and his brilliant tension pool mechanic
- Created by Patcharapon Joksamut
