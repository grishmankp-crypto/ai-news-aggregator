import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { getPool } from '@/lib/db';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const name = String(body?.name || '').trim();
    const email = String(body?.email || '').trim().toLowerCase();
    const interests = Array.isArray(body?.interests) ? body.interests : [];

    if (!name || !email || interests.length === 0) {
      return NextResponse.json({ message: 'Please enter your name, email, and at least one topic.' }, { status: 400 });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return NextResponse.json({ message: 'Please enter a valid email address.' }, { status: 400 });
    }

    const pool = getPool();
    const interestsStr = JSON.stringify(interests);

    // Check if user already exists (case-insensitive)
    const existingUser = await pool.query('SELECT id, is_active FROM users WHERE LOWER(email) = $1', [email]);
    if (existingUser.rows.length > 0) {
      if (!existingUser.rows[0].is_active) {
        await pool.query(
          'UPDATE users SET is_active = true, name = $1, interests = $2 WHERE id = $3',
          [name, interestsStr, existingUser.rows[0].id]
        );
        return NextResponse.json({ message: 'Account reactivated and preferences updated!' }, { status: 200 });
      }
      return NextResponse.json({ message: 'This email is already subscribed.' }, { status: 409 });
    }

    const id = crypto.randomUUID();
    await pool.query(
      'INSERT INTO users (id, email, name, interests, expertise_level, is_active) VALUES ($1, $2, $3, $4, $5, $6)',
      [id, email, name, interestsStr, 'Intermediate', true]
    );

    return NextResponse.json({ message: 'Successfully subscribed to AI Radar!' }, { status: 201 });
  } catch (error) {
    console.error('Subscription error:', error);
    return NextResponse.json({ message: 'Internal server error' }, { status: 500 });
  }
}
