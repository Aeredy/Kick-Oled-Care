# 🔄 Kick Layout Swapper Firefox Addon

A Firefox addon that automatically swaps the video and chat layout on Kick.com when theater mode is enabled, with a customizable interval that can be changed without reloading.

## Features

- **Theater Mode Only**: Only works when theater mode is enabled on Kick.com
- **Customizable Interval**: Change swap interval from 0.1 to 60 minutes via popup
- **Real-time Updates**: Settings apply instantly without page reload
- **Clean Interface**: Hides chat header, footer, and scrollbars
- **Black Chat Background**: Applies black background to chat area
- **Auto-restore**: Returns to original layout when theater mode is disabled

## Installation Instructions

### Method 1: Load as Temporary Addon (Recommended for Testing)

1. **Download all files** and create this folder structure:
   ```
   kick-layout-swapper/
   ├── manifest.json
   ├── content.js
   ├── popup.html
   ├── popup.js
   ├── background.js
   └── README.md
   ```

2. **Create addon icons** (optional, but recommended):
   - Create `icon16.png`, `icon32.png`, `icon48.png`, `icon128.png`
   - Or remove the icon references from `manifest.json`

3. **Load in Firefox**:
   - Open Firefox
   - Type `about:debugging` in address bar
   - Click "This Firefox" on the left
   - Click "Load Temporary Add-on"
   - Navigate to your folder and select `manifest.json`

### Method 2: Package as XPI (For Permanent Installation)

1. **Create a ZIP file** containing all the addon files
2. **Rename** the `.zip` extension to `.xpi`
3. **Install** by dragging the `.xpi` file into Firefox

### Method 3: Developer Mode (For Development)

1. Open `about:config` in Firefox
2. Set `xpinstall.signatures.required` to `false`
3. Install the unsigned addon

## How to Use

1. **Install the addon** using one of the methods above
2. **Navigate to Kick.com** and go to any stream
3. **Enable theater mode** (the addon only works in theater mode)
4. **Click the addon icon** in the toolbar to open settings
5. **Adjust the swap interval** (default: 5 minutes)
6. **Settings apply instantly** - no need to reload the page

## Settings

- **Swap Interval**: Time between layout swaps (0.1 - 60 minutes)
- **Auto-save**: Settings are automatically saved as you type
- **Real-time Status**: Shows if theater mode is active
- **Instant Apply**: Changes apply immediately to all open Kick tabs

## What Gets Hidden

- Chat header (`.min-h-[38px]`)
- Chat elements (`#channel-chatroom > div:nth-child(2) > div:nth-child(1)`)
- Chat footer (`#chatroom-footer`)
- All chat scrollbars

## Troubleshooting

### Addon Not Working?
- Yea GG buddy

### File Structure

- `manifest.json` - Addon configuration and permissions
- `content.js` - Main script that runs on Kick.com pages  
- `popup.html` - Settings interface HTML
- `popup.js` - Settings interface logic
- `background.js` - Background processes and notifications

## Permissions Used

- `activeTab` - Access current tab to check if it's Kick.com
- `storage` - Save user preferences
- `https://kick.com/*` - Run content script on Kick.com

## Browser Compatibility

- ✅ Firefox 60+
- ❌ Chrome (uses Manifest V2, would need conversion for V3)
- ❌ Safari (different extension format)

## License

Free to use and modify. No warranty provided.