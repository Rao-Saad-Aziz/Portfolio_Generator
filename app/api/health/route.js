import { pool } from '@/lib/db.mjs';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const result = await pool().query('SELECT 1 AS ok');
    const database = result.rows?.[0]?.ok === 1 ? 'ok' : 'unknown';
    return Response.json(
      { status: database === 'ok' ? 'ok' : 'degraded', database },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (error) {
    console.error('Health check failed:', error.code || error.name || 'database_error');
    return Response.json(
      { status: 'degraded', database: 'unavailable' },
      { status: 503, headers: { 'Cache-Control': 'no-store' } },
    );
  }
}
