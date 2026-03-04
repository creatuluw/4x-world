import { json } from '@sveltejs/kit';
import { query } from '$lib/db.js';

export async function GET({ url }) {
  try {
    const xMin = parseInt(url.searchParams.get('xMin') || '-50');
    const xMax = parseInt(url.searchParams.get('xMax') || '50');
    const yMin = parseInt(url.searchParams.get('yMin') || '-50');
    const yMax = parseInt(url.searchParams.get('yMax') || '50');

    const result = await query(
      `SELECT id, x, y, name 
       FROM _game_map 
       WHERE x >= $1 AND x <= $2 AND y >= $3 AND y <= $4
       ORDER BY y, x`,
      [xMin, xMax, yMin, yMax]
    );

    return json({ tiles: result.rows });
  } catch (error) {
    console.error('Error fetching tiles:', error);
    return json({ success: false, error: error.message }, { status: 500 });
  }
}
