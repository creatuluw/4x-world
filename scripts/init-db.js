import pg from 'pg';

const connectionString = process.env.DATABASE_URL || 
  'postgresql://postgres:QWvgNTqzfNibSLhAIcBSCMKFMbSWqOdD@monorail.proxy.rlwy.net:37604/railway';

async function initDatabase() {
  const client = new pg.Client({ connectionString });
  
  try {
    await client.connect();
    console.log('Connected to database');

    await client.query(`
      CREATE TABLE IF NOT EXISTS _game_map (
        id SERIAL PRIMARY KEY,
        x INTEGER NOT NULL,
        y INTEGER NOT NULL,
        name VARCHAR(255),
        UNIQUE(x, y)
      )
    `);
    console.log('Table created or already exists');

    const gridSize = 100;
    const halfGrid = Math.floor(gridSize / 2);

    const existingTiles = await client.query('SELECT COUNT(*) FROM _game_map');
    if (parseInt(existingTiles.rows[0].count) === gridSize * gridSize) {
      console.log(`Table already populated with ${existingTiles.rows[0].count} tiles`);
      return;
    }
    
    console.log('Clearing incomplete data...');
    await client.query('TRUNCATE TABLE _game_map RESTART IDENTITY');

    console.log('Populating tiles...');

    const values = [];
    for (let row = 0; row < gridSize; row++) {
      for (let col = 0; col < gridSize; col++) {
        const x = col - halfGrid;
        const y = row - halfGrid;
        values.push(`(${x}, ${y}, 'Tile ${x},${y}')`);
      }
    }

    const batchSize = 1000;
    for (let i = 0; i < values.length; i += batchSize) {
      const batch = values.slice(i, i + batchSize);
      const query = `INSERT INTO _game_map (x, y, name) VALUES ${batch.join(', ')}`;
      await client.query(query);
      console.log(`Progress: ${Math.min(i + batchSize, values.length)}/${values.length} tiles`);
    }

    console.log(`Successfully populated ${gridSize * gridSize} tiles`);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  } finally {
    await client.end();
  }
}

initDatabase();
