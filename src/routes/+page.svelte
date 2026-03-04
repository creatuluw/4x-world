<script>
  import { onMount } from 'svelte';
  import { Application, Graphics } from 'pixi.js';
  import { Menu, X } from '@lucide/svelte';

  let container;
  let drawerOpen = $state(false);
  let hoveredTile = $state(null);

  onMount(async () => {
    const app = new Application();

    await app.init({
      background: '#e8e8e8',
      resizeTo: window,
    });

    container.appendChild(app.canvas);

    const TILE_WIDTH = 64;
    const TILE_HEIGHT = 32;
    const HALF_WIDTH = TILE_WIDTH / 2;
    const HALF_HEIGHT = TILE_HEIGHT / 2;
    const GRID_MIN = -50;
    const GRID_MAX = 49;
    const GRID_SPAN = GRID_MAX - GRID_MIN + 1;

    const tileContainer = new Graphics();
    app.stage.addChild(tileContainer);

    tileContainer.eventMode = 'static';
    tileContainer.hitArea = app.screen;

    let cameraX = 0;
    let cameraY = 0;
    let zoom = 1;
    let isDragging = false;
    let lastX = 0;
    let lastY = 0;

    const MAX_ZOOM = 4;
    const ZOOM_STEP = 1.1;
    let minZoom = 1;

    function gridToScreen(gridX, gridY) {
      const screenX = (gridX - gridY) * HALF_WIDTH;
      const screenY = (gridX + gridY) * HALF_HEIGHT;
      return { x: screenX, y: screenY };
    }

    function screenToGrid(screenX, screenY) {
      const gridX = (screenX / HALF_WIDTH + screenY / HALF_HEIGHT) / 2;
      const gridY = (screenY / HALF_HEIGHT - screenX / HALF_WIDTH) / 2;
      return { x: Math.floor(gridX), y: Math.floor(gridY) };
    }

    function getMapBounds() {
      const hw = HALF_WIDTH * GRID_SPAN;
      const hh = HALF_HEIGHT * GRID_SPAN;
      return { width: hw * 2, height: hh * 2 };
    }

    function updateConstraints() {
      zoom = Math.max(minZoom, Math.min(MAX_ZOOM, zoom));
    }

    function seededRandom(seed) {
      const x = Math.sin(seed * 12.9898 + seed * 78.233) * 43758.5453;
      return x - Math.floor(x);
    }

    function getTileColor(x, y) {
      const seed = x * 374761393 + y * 668265263;
      const rand = seededRandom(seed);
      const base = 180;
      const variation = 20;
      const gray = Math.floor(base + rand * variation - variation / 2);
      return (gray << 16) | (gray << 8) | gray;
    }

    function getDisabledTileColor(x, y) {
      const seed = x * 374761393 + y * 668265263;
      const rand = seededRandom(seed);
      const base = 220;
      const variation = 10;
      const gray = Math.floor(base + rand * variation - variation / 2);
      return (gray << 16) | (gray << 8) | gray;
    }

    function isInBounds(gridX, gridY) {
      return gridX >= GRID_MIN && gridX <= GRID_MAX && gridY >= GRID_MIN && gridY <= GRID_MAX;
    }

    function renderVisibleTiles() {
      tileContainer.clear();

      const centerX = app.screen.width / 2;
      const centerY = app.screen.height / 2;

      const hw = HALF_WIDTH * zoom;
      const hh = HALF_HEIGHT * zoom;
      const tileScreenW = TILE_WIDTH * zoom;
      const tileScreenH = TILE_HEIGHT * zoom;

      const minScreenX = -tileScreenW;
      const maxScreenX = app.screen.width + tileScreenW;
      const minScreenY = -tileScreenH;
      const maxScreenY = app.screen.height + tileScreenH;

      const corners = [
        screenToGrid((minScreenX - centerX - cameraX) / zoom, (minScreenY - centerY - cameraY) / zoom),
        screenToGrid((maxScreenX - centerX - cameraX) / zoom, (minScreenY - centerY - cameraY) / zoom),
        screenToGrid((minScreenX - centerX - cameraX) / zoom, (maxScreenY - centerY - cameraY) / zoom),
        screenToGrid((maxScreenX - centerX - cameraX) / zoom, (maxScreenY - centerY - cameraY) / zoom)
      ];

      const startGridX = Math.min(...corners.map(c => c.x)) - 2;
      const endGridX = Math.max(...corners.map(c => c.x)) + 2;
      const startGridY = Math.min(...corners.map(c => c.y)) - 2;
      const endGridY = Math.max(...corners.map(c => c.y)) + 2;

      const tiles = [];
      
      for (let gridY = startGridY; gridY <= endGridY; gridY++) {
        for (let gridX = startGridX; gridX <= endGridX; gridX++) {
          const pos = gridToScreen(gridX, gridY);
          const screenX = pos.x * zoom + centerX + cameraX;
          const screenY = pos.y * zoom + centerY + cameraY;

          if (screenX < -tileScreenW || screenX > app.screen.width + tileScreenW ||
              screenY < -tileScreenH || screenY > app.screen.height + tileScreenH) {
            continue;
          }

          tiles.push({ gridX, gridY, screenX, screenY, depth: gridX + gridY });
        }
      }

      tiles.sort((a, b) => a.depth - b.depth);

      for (const tile of tiles) {
        const { screenX, screenY, gridX, gridY } = tile;
        const inBounds = isInBounds(gridX, gridY);

        tileContainer.moveTo(screenX, screenY - hh);
        tileContainer.lineTo(screenX + hw, screenY);
        tileContainer.lineTo(screenX, screenY + hh);
        tileContainer.lineTo(screenX - hw, screenY);
        tileContainer.closePath();
        
        if (inBounds) {
          tileContainer.fill(getTileColor(gridX, gridY));
          tileContainer.stroke({ width: 1, color: 0xcccccc });
        } else {
          tileContainer.fill(getDisabledTileColor(gridX, gridY));
          tileContainer.stroke({ width: 1, color: 0xdddddd });
        }
      }
    }

    function zoomAt(screenX, screenY, newZoom) {
      const centerX = app.screen.width / 2;
      const centerY = app.screen.height / 2;
      
      const worldX = (screenX - centerX - cameraX) / zoom;
      const worldY = (screenY - centerY - cameraY) / zoom;

      zoom = newZoom;
      updateConstraints();

      cameraX = screenX - centerX - worldX * zoom;
      cameraY = screenY - centerY - worldY * zoom;
      updateConstraints();
      renderVisibleTiles();
    }

    app.stage.eventMode = 'static';

    app.stage.on('pointerdown', (e) => {
      isDragging = true;
      lastX = e.global.x;
      lastY = e.global.y;
    });

    app.stage.on('pointermove', (e) => {
      const centerX = app.screen.width / 2;
      const centerY = app.screen.height / 2;
      
      const worldX = (e.global.x - centerX - cameraX) / zoom;
      const worldY = (e.global.y - centerY - cameraY) / zoom;
      
      const gridPos = screenToGrid(worldX, worldY);
      
      if (gridPos.x >= GRID_MIN && gridPos.x <= GRID_MAX && gridPos.y >= GRID_MIN && gridPos.y <= GRID_MAX) {
        hoveredTile = { x: gridPos.x, y: gridPos.y };
      } else {
        hoveredTile = null;
      }
      
      if (!isDragging) return;
      const dx = e.global.x - lastX;
      const dy = e.global.y - lastY;
      cameraX += dx;
      cameraY += dy;
      updateConstraints();
      lastX = e.global.x;
      lastY = e.global.y;
      renderVisibleTiles();
    });

    app.stage.on('pointerup', () => {
      isDragging = false;
    });

    app.stage.on('pointerupoutside', () => {
      isDragging = false;
    });

    app.stage.on('pointerleave', () => {
      hoveredTile = null;
    });

    app.stage.on('wheel', (e) => {
      const screenX = e.global.x;
      const screenY = e.global.y;

      const delta = e.deltaY > 0 ? 1 / ZOOM_STEP : ZOOM_STEP;
      zoomAt(screenX, screenY, zoom * delta);
    });

    function handleKeydown(e) {
      if (!e.ctrlKey) return;
      const screenX = app.screen.width / 2;
      const screenY = app.screen.height / 2;

      if (e.key === '+' || e.key === '=') {
        e.preventDefault();
        zoomAt(screenX, screenY, zoom * ZOOM_STEP);
      } else if (e.key === '-' || e.key === '_') {
        e.preventDefault();
        zoomAt(screenX, screenY, zoom / ZOOM_STEP);
      }
    }
    window.addEventListener('keydown', handleKeydown);

    window.addEventListener('resize', () => {
      tileContainer.hitArea = app.screen;
      updateConstraints();
      renderVisibleTiles();
    });

    updateConstraints();
    renderVisibleTiles();

    return () => {
      window.removeEventListener('keydown', handleKeydown);
      app.destroy(true);
    };
  });
</script>

<div bind:this={container} class="canvas-container"></div>

<button class="menu-btn" onclick={() => drawerOpen = true} aria-label="Open menu">
  <Menu size={24} />
</button>

{#if drawerOpen}
  <div class="drawer-overlay" onclick={() => drawerOpen = false}></div>
  <div class="drawer">
    <button class="drawer-close" onclick={() => drawerOpen = false} aria-label="Close menu">
      <X size={24} />
    </button>
    <nav class="drawer-content">
      <a href="/">Home</a>
      <a href="/settings">Settings</a>
      <a href="/help">Help</a>
    </nav>
  </div>
{/if}

{#if hoveredTile}
  <div class="tile-info-panel">
    <div class="tile-info-label">Coordinates</div>
    <div class="tile-info-value">{hoveredTile.x}, {hoveredTile.y}</div>
  </div>
{/if}

<style>
  :global(html, body) {
    margin: 0;
    padding: 0;
    width: 100%;
    height: 100%;
    overflow: hidden;
    font-family: 'Space Mono', monospace;
  }

  .canvas-container {
    width: 100%;
    height: 100%;
    cursor: grab;
  }

  .canvas-container:active {
    cursor: grabbing;
  }

  .menu-btn {
    position: fixed;
    top: 16px;
    left: 16px;
    z-index: 10;
    background: white;
    border: 1px solid #ddd;
    border-radius: 8px;
    padding: 8px;
    cursor: pointer;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .menu-btn:hover {
    background: #f5f5f5;
  }

  .drawer-overlay {
    position: fixed;
    inset: 0;
    background: rgba(0, 0, 0, 0.4);
    z-index: 20;
  }

  .drawer {
    position: fixed;
    top: 0;
    left: 0;
    width: 280px;
    height: 100%;
    background: white;
    z-index: 30;
    box-shadow: 2px 0 12px rgba(0, 0, 0, 0.15);
    padding: 16px;
    box-sizing: border-box;
    animation: slideIn 0.2s ease-out;
  }

  @keyframes slideIn {
    from {
      transform: translateX(-100%);
    }
    to {
      transform: translateX(0);
    }
  }

  .drawer-close {
    background: none;
    border: none;
    cursor: pointer;
    padding: 8px;
    margin-bottom: 16px;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 8px;
  }

  .drawer-close:hover {
    background: #f0f0f0;
  }

  .drawer-content {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .drawer-content a {
    padding: 12px 16px;
    text-decoration: none;
    color: #333;
    border-radius: 8px;
    font-size: 16px;
  }

  .drawer-content a:hover {
    background: #f0f0f0;
  }

  .tile-info-panel {
    position: fixed;
    bottom: 16px;
    right: 16px;
    background: white;
    border: 1px solid #ddd;
    border-radius: 8px;
    padding: 12px 16px;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
    z-index: 10;
    min-width: 120px;
  }

  .tile-info-label {
    font-size: 10px;
    color: #888;
    text-transform: uppercase;
    letter-spacing: 0.5px;
    margin-bottom: 4px;
  }

  .tile-info-value {
    font-size: 16px;
    font-weight: 500;
    color: #333;
  }
</style>
