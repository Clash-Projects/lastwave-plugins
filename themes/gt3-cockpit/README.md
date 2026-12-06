# Porsche 911 GT3 Cockpit

A motorsport-inspired theme for LastWave Desktop, styled after a Porsche 911 GT3 racing cockpit. Features Racing Yellow and Guards Red accents, machined aluminum UI elements, and tachometer-style progress indicators.

## Variants

### GT3 Night Cockpit
Deep carbon-fiber black (#0B0C0E) base with brushed gunmetal panels (#14161B), Racing Yellow (#F5C400) primary active accents. Features:
- Tachometer-style progress bar with glowing Racing Yellow fill
- Crisp chamfered 1px borders with subtle red/yellow glow states
- Precision tick-mark feel for seek bar
- Machined aluminum sidebar with angular corners

### GT3 Touring Chalk
Iconic Porsche Crayon/Chalk (#E8E6E1) light matte surface with warm silver panels (#DCDBD5), Guards Red (#D90429) primary accents and Racing Yellow (#E0A800) secondary highlights. Features:
- Classic Porsche chalk white aesthetic
- Guards Red for primary interactive elements
- Racing Yellow for secondary highlights and tachometer accents

## Windows Installation Steps

1. **Locate your LastWave plugins folder:**
   ```
   %APPDATA%\Clash-Projects\LastWave\plugins\
   ```
   Or manually navigate to:
   ```
   C:\Users\<YOUR_USERNAME>\AppData\Roaming\Clash-Projects\LastWave\plugins\
   ```

2. **Create the plugin folder:**
   ```powershell
   mkdir "$env:APPDATA\Clash-Projects\LastWave\plugins\gt3-cockpit"
   ```

3. **Copy the theme files:**
   - `manifest.json`
   - `theme.css`
   - `theme.js`
   - `preview.png`
   
   Or use the installed version from the GitHub repository.

4. **Activate via LastWave:**
   - Open LastWave Desktop
   - Go to **Settings → Plugins**
   - Click **Install Local Plugin**
   - Select the `gt3-cockpit` folder
   - Click **Install & Activate**

5. **Select Variant:**
   - In the theme settings, choose between "GT3 Night Cockpit" or "GT3 Touring Chalk"

## Technical Details

- **Theme ID:** `gt3-cockpit`
- **Type:** Theme
- **API Version:** 1
- **Minimum App Version:** 3.0.0
- **Author:** jsjaggi

## Features

- Tachometer-style seek bar with Racing Yellow/Guards Red gradient fill
- Porsche badge-inspired icon pack
- Machined aluminum UI with crisp 1px borders
- Hi-Res/Lossless badges styled like Porsche spec plates
- Responsive layout compatible with all LastWave views
- Full compatibility with Lyrics view, Queue drawer, and Statistics

## Development

To test locally:
1. Install as a local plugin (see Windows Installation steps)
2. Make changes to `theme.css` or `theme.js`
3. Restart LastWave to see changes

## License

MIT - Free to use and modify