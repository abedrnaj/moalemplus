import {
  PagesContext,
  jsonResponse,
  sanitizeText,
  sanitizeHttpUrl,
  getTeacherIdFromRequest
} from './_types';

interface ProfileRow {
  id: string;
  display_name: string;
  specialization: string;
  avatar_url: string;
  role: string;
  created_at: string;
  updated_at: string;
}

function mapProfile(row: ProfileRow) {
  return {
    uid: row.id,
    displayName: row.display_name,
    specialization: row.specialization,
    photoURL: row.avatar_url,
    role: row.role,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

export async function onRequestGet({ request, env }: PagesContext): Promise<Response> {
  if (!env.DB) {
    return jsonResponse({ error: 'D1 database binding "DB" is not configured.' }, 500);
  }

  const teacherId = getTeacherIdFromRequest(request);
  if (!teacherId) {
    return jsonResponse({ profile: null });
  }

  try {
    const existing = await env.DB.prepare(
      `SELECT id, display_name, specialization, avatar_url, role, created_at, updated_at
       FROM profiles WHERE id = ?`
    )
      .bind(teacherId)
      .first<ProfileRow>();

    return jsonResponse({ profile: existing ? mapProfile(existing) : null });
  } catch (error) {
    console.error('GET /api/profile failed:', error);
    return jsonResponse({ error: 'Failed to load profile.' }, 500);
  }
}

export async function onRequestPut({ request, env }: PagesContext): Promise<Response> {
  if (!env.DB) {
    return jsonResponse({ error: 'D1 database binding "DB" is not configured.' }, 500);
  }

  const teacherId = getTeacherIdFromRequest(request);
  if (!teacherId) {
    return jsonResponse({ error: 'Teacher identifier is required.' }, 400);
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: 'Invalid JSON body.' }, 400);
  }

  const displayName = sanitizeText(body.displayName, 120) || 'معلم مبدع';
  const specialization =
    sanitizeText(body.specialization, 160) || 'تكنولوجيا المعلومات والذكاء الاصطناعي';
  const avatarUrl = sanitizeHttpUrl(body.photoURL);
  const now = new Date().toISOString();

  try {
    await env.DB.prepare(
      `INSERT INTO profiles (id, display_name, specialization, avatar_url, role, created_at, updated_at)
       VALUES (?, ?, ?, ?, 'teacher', ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         display_name = excluded.display_name,
         specialization = excluded.specialization,
         avatar_url = CASE WHEN excluded.avatar_url != '' THEN excluded.avatar_url ELSE profiles.avatar_url END,
         updated_at = excluded.updated_at`
    )
      .bind(teacherId, displayName, specialization, avatarUrl, now, now)
      .run();

    const saved = await env.DB.prepare(
      `SELECT id, display_name, specialization, avatar_url, role, created_at, updated_at
       FROM profiles WHERE id = ?`
    )
      .bind(teacherId)
      .first<ProfileRow>();

    return jsonResponse({ profile: saved ? mapProfile(saved) : null });
  } catch (error) {
    console.error('PUT /api/profile failed:', error);
    return jsonResponse({ error: 'Failed to save profile.' }, 500);
  }
}
