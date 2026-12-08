# Iron Line E2

2D top-down post-apocalyptic survival game where you pilot an armored LB&SCR E2 class 0-6-0T steam tank locomotive along a wasteland railway, shoot zombie hordes to collect brass coins, upgrade personal weapons, and arm your locomotive.

## Standalone Offline Desktop Releases (GitHub Actions)

This project is pre-configured with **Electron**, **electron-builder**, and a **GitHub Actions `workflow_dispatch` release workflow** so you can build fully self-contained offline desktop executables (including a no-install Windows portable `.exe`) that run locally without needing internet access or a web server.

### How to Create a Release on GitHub

1. Push this repository to GitHub.
2. Open your repository's **Actions** tab.
3. Select **Build & Release Desktop App** in the left sidebar.
4. Click **Run workflow**:
   - **Release version**: e.g. `1.0.0`
   - **Target desktop platforms**: `all`, `windows`, `linux`, or `macos`
   - **Prerelease**: optional
5. When the workflow finishes, open **Releases** in your repository to download:
   - `Iron Line E2-<version>-win-x64-portable.exe` (single standalone file, no installer needed)
   - `Iron Line E2-<version>-win-x64-nsis.exe` (Windows installer)
   - `Iron Line E2-<version>-mac-arm64.dmg` / `x64.dmg` (macOS)
   - `Iron Line E2-<version>-linux-x64.AppImage` (Linux)

## Local Development

```bash
npm install
npm run dev
```

### Build Electron App Locally

```bash
npm run dist:win    # Windows portable + NSIS installer
npm run dist:mac    # macOS DMG + ZIP
npm run dist:linux  # Linux AppImage + tar.gz
```
