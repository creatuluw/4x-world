import { json } from '@sveltejs/kit';
import { query } from '$lib/db.js';

export async function GET() {
  try {
    await query(`
      CREATE TABLE IF NOT EXISTS _game_map (
        id SERIAL PRIMARY KEY,
        x INTEGER NOT NULL,
        y INTEGER NOT NULL,
        name VARCHAR(255),
        UNIQUE(x, y)
      )
    `);

    const existingTiles = await query('SELECT COUNT(*) FROM _game_map');
    if (parseInt(existingTiles.rows[0].count) > 0) {
      return json({ success: true, message: 'Table already populated', count: existingTiles.rows[0].count });
    }

    const gridSize = 100;
    const halfGrid = Math.floor(gridSize / 2);

    const insertPromises = [];
    for (let row = 0; row < gridSize; row++) {
      for (let col = 0; col < gridSize; col++) {
        const x = col - halfGrid;
        const y = row - halfGrid;
        const name = `Tile ${x},${y}`;
        insertPromises.push(
          query('INSERT INTO _game_map (x, y, name) VALUES ($1, $2, $3)', [x, y, name])
        );
      }
    }

    await Promise.all(insertPromises);

    return json({ 
      success: true, 
      message: 'Database initialized successfully',
      gridSize,
      totalTiles: gridSize * gridSize
    });
  } catch (error) {
    console.error('Database setup error:', error);
    return json({ success: false, error: error.message }, { status: 500 });
  }
}
