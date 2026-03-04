# AGENTS.md - City Builder Project

This document provides guidance for AI coding agents working in this repository.

## Project Overview

A 2D city builder game built with **SvelteKit 2.x**, **Svelte 5**, and **PixiJS 8.x** for WebGL-based graphics rendering. The application features an infinite tile grid with pan navigation.

## Tech Stack

- **Framework**: SvelteKit 2.x with Svelte 5 (uses runes: `$state`, `$derived`, `$effect`)
- **Build Tool**: Vite 5.x
- **Graphics**: PixiJS 8.x (WebGL/Canvas 2D rendering)
- **Language**: Vanilla JavaScript (ES modules, no TypeScript)
- **Adapter**: `@sveltejs/adapter-auto`

## Commands

```bash
# Development server with hot reload
npm run dev

# Production build
npm run build

# Preview production build locally
npm run preview

# Install dependencies
npm install
```

### Testing (Not Yet Configured)

To add Vitest testing:
```bash
npm install -D vitest @testing-library/svelte jsdom
```

Then add to `package.json`:
```json
{
  "scripts": {
    "test": "vitest",
    "test:run": "vitest run",
    "test:coverage": "vitest run --coverage"
  }
}
```

Run a single test file:
```bash
npx vitest run path/to/test.test.js
```

Run specific test by name:
```bash
npx vitest run -t "test name pattern"
```

### Linting/Formatting (Not Yet Configured)

To add ESLint and Prettier:
```bash
npm install -D eslint prettier eslint-plugin-svelte @html-eslint/parser
```

## Project Structure

```
city-builder/
├── src/
│   ├── app.html              # HTML template
│   └── routes/
│       └── +page.svelte      # Main page component
├── static/                   # Static assets (favicon, images)
├── vite.config.js            # Vite configuration
├── svelte.config.js          # SvelteKit configuration
└── package.json
```

## Code Style Guidelines

### Imports

```javascript
// 1. External packages first (alphabetically)
import { Application, Graphics } from 'pixi.js';
import { onMount } from 'svelte';

// 2. Internal modules/components (use $lib alias for lib files)
import { myUtil } from '$lib/utils/helper.js';
import MyComponent from '$lib/components/MyComponent.svelte';
```

### Svelte 5 Conventions

Use Svelte 5 runes for reactivity:

```javascript
// State
let count = $state(0);
let items = $state([]);

// Derived values
let doubled = $derived(count * 2);

// Side effects
$effect(() => {
  console.log('count changed:', count);
  return () => cleanup();
});
```

### PixiJS Patterns

```javascript
// Application initialization in onMount
onMount(async () => {
  const app = new Application();
  await app.init({
    background: '#ffffff',
    resizeTo: window,
  });
  
  // ... setup code
  
  return () => app.destroy(true); // Cleanup on unmount
});

// Graphics rendering
const graphics = new Graphics();
graphics.rect(x, y, width, height);
graphics.fill(color);

// Event handling
graphics.eventMode = 'static';
graphics.on('pointerdown', (e) => {
  // e.global contains pointer position
});
```

### Naming Conventions

| Type | Convention | Example |
|------|------------|---------|
| Variables | camelCase | `tileContainer`, `cameraX` |
| Constants | SCREAMING_SNAKE_CASE | `TILE_SIZE`, `TILE_GAP` |
| Functions | camelCase | `renderVisibleTiles()` |
| Components | PascalCase | `TileRenderer.svelte` |
| Route files | +page.svelte, +layout.svelte | `+page.svelte` |
| Private functions | Leading underscore | `_internalHelper()` |

### Formatting

- **Indentation**: 2 spaces (Svelte default)
- **Quotes**: Single quotes for strings, double quotes for HTML attributes
- **Semicolons**: Optional (be consistent within a file)
- **Max line length**: 100 characters

```javascript
// Good
const TILE_SIZE = 64;
const tileContainer = new Graphics();

function getTileColor(col, row) {
  const seed = col * 374761393 + row * 668265263;
  return (gray << 16) | (gray << 8) | gray;
}
```

### Error Handling

```javascript
// Prefer early returns
function processTile(x, y) {
  if (x < 0 || y < 0) return null;
  
  // Main logic
  return result;
}

// Handle async errors in onMount
onMount(async () => {
  try {
    const app = new Application();
    await app.init({ /* config */ });
  } catch (error) {
    console.error('Failed to initialize PixiJS:', error);
    return;
  }
});

// Validate external data
function parseConfig(data) {
  if (!data || typeof data !== 'object') {
    throw new Error('Invalid config: expected object');
  }
  return data;
}
```

### CSS/Styles

- Use `:global()` for styling outside component scope
- Keep styles scoped to components when possible
- Use CSS custom properties for theming

```svelte
<style>
  :global(html, body) {
    margin: 0;
    padding: 0;
  }
  
  .canvas-container {
    width: 100%;
    height: 100%;
    cursor: grab;
  }
</style>
```

## Architecture Notes

### Tile Rendering Strategy

The current implementation uses a "virtual viewport" approach:
1. Only render tiles visible in the current viewport
2. Calculate visible range based on camera position
3. Re-render on pan/resize events
4. Use seeded random for consistent tile colors

### Performance Guidelines

- Use `Graphics` objects for procedural drawing (not individual sprites for each tile)
- Batch rendering operations when possible
- Clean up PixiJS resources in component destroy lifecycle
- Debounce resize handlers if needed

## Adding New Features

### New Route

Create `src/routes/myroute/+page.svelte`:
```svelte
<script>
  // Page logic
</script>

<h1>My Route</h1>
```

### Shared Library Code

1. Create `src/lib/` directory
2. Add utility/component files
3. Import using `$lib` alias:
   ```javascript
   import { helper } from '$lib/utils/helper.js';
   ```

### Static Assets

Place files in `static/` directory, reference as:
```svelte
<img src="/images/myimage.png" alt="description" />
```

## Documentation References

This project includes PixiJS documentation files following the [llmstxt.org](https://llmstxt.org) standard:

- **`llms.txt`**: Index of PixiJS documentation with links to specific guides. Use this for quick reference to find relevant documentation URLs.
- **`llms-full.txt`**: Complete PixiJS documentation in a single file (~50KB+). Read this when you need comprehensive PixiJS information including:
  - Architecture and core concepts
  - Scene graph management
  - Render groups and layers
  - Graphics and sprite rendering
  - Event handling and interaction
  - Performance optimization tips
  - Asset loading and texture management

When implementing PixiJS features, consult these files for:
- API usage patterns and best practices
- Performance optimization strategies
- Memory management (garbage collection, texture cleanup)
- Event system and interaction patterns
- Render loop and ticker usage

## Common Pitfalls

1. **PixiJS async init**: Always `await app.init()` before using the application
2. **Memory leaks**: Always return cleanup function from `onMount`
3. **Event listeners**: Remove listeners in cleanup to prevent memory leaks
4. **Resize handling**: Update `hitArea` after resize for proper pointer events
5. **Svelte 5**: Don't mix old reactive declarations (`$:`) with runes
