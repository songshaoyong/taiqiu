# 3D Billiards

High-quality 3D billiards demo built with Three.js. It features:

- Physically-inspired ball collisions with cushions and pockets
- Procedural felt, wood, and numbered ball textures
- Cinematic lighting, soft shadows, and orbit camera
- Interactive aiming with shot power indicator and cue stick

## Run

Serve it locally, then open the URL in a browser. Click **开始游戏** to load the 3D engine.

```bash
python3 -m http.server
```

Visit <http://localhost:8000>.

Do not preview `index.html` in Finder (spacebar / preview pane / gallery view). The start screen is static on purpose so Quick Look cannot spawn WebGL inside Finder.

## macOS Finder hangs

If Desktop folders stop opening, Finder is usually stuck generating a Quick Look preview of this page. Restarting Finder (`killall Finder`) only clears the hung process.

On the Mac, run:

```bash
bash scripts/macos-finder-recover.sh
```

That script resets Quick Look and disables the preview pane. Do not rebuild Launch Services, strip Desktop xattrs, or delete Finder preference files.
