import { NextResponse } from 'next/server';
import { getPool } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const pool = getPool();

    const [
      digestsRes,
      digestCountRes,
      usersCountRes,
      sourcesRes,
      lastLogRes,
    ] = await Promise.all([
      pool.query(
        `SELECT id, article_type, url, title, summary, created_at
         FROM digests
         ORDER BY created_at DESC
         LIMIT 20`
      ),
      pool.query(`SELECT COUNT(*)::int AS total FROM digests`),
      pool.query(`SELECT COUNT(*)::int AS total FROM users WHERE is_active = true`),
      pool.query(
        `SELECT article_type, COUNT(*)::int AS count
         FROM digests
         GROUP BY article_type`
      ),
      pool.query(
        `SELECT sent_at, status, articles_count
         FROM email_logs
         ORDER BY sent_at DESC
         LIMIT 1`
      ),
    ]);

    const sourceCounts: Record<string, number> = {
      openai: 0,
      anthropic: 0,
      hackernews: 0,
      youtube: 0,
    };
    for (const row of sourcesRes.rows) {
      const key = String(row.article_type || '').toLowerCase();
      sourceCounts[key] = Number(row.count || 0);
    }

    const lastLog = lastLogRes.rows[0] || null;

    return NextResponse.json({
      digests: digestsRes.rows,
      stats: {
        totalDigests: digestCountRes.rows[0]?.total ?? 0,
        activeSubscribers: usersCountRes.rows[0]?.total ?? 0,
        sourceCounts,
        lastDelivery: lastLog
          ? {
              sentAt: lastLog.sent_at,
              status: lastLog.status,
              articlesCount: Number(lastLog.articles_count || 0),
            }
          : null,
      },
    });
  } catch (error) {
    console.error('Overview API error:', error);
    return NextResponse.json(
      {
        digests: [],
        stats: {
          totalDigests: 0,
          activeSubscribers: 0,
          sourceCounts: { openai: 0, anthropic: 0, hackernews: 0, youtube: 0 },
          lastDelivery: null,
        },
        error: 'Unable to load live briefing data',
      },
      { status: 500 }
    );
  }
}
