import {
  PagesContext,
  jsonResponse,
  sanitizeText,
  sanitizeId,
  getTeacherIdFromRequest
} from './_types';

interface LessonPlanRow {
  id: string;
  author_id: string;
  title: string;
  subject: string;
  grade: string;
  model: string;
  content_json: string;
  created_at: string;
}

export async function onRequestGet({ request, env }: PagesContext): Promise<Response> {
  if (!env.DB) {
    return jsonResponse({ error: 'D1 database binding "DB" is not configured.' }, 500);
  }

  const url = new URL(request.url);
  const authorId = getTeacherIdFromRequest(request) || sanitizeId(url.searchParams.get('authorId'));
  if (!authorId) {
    return jsonResponse({ plans: [] });
  }

  try {
    const result = await env.DB.prepare(
      `SELECT id, author_id, title, subject, grade, model, content_json, created_at
       FROM lesson_plans
       WHERE author_id = ?
       ORDER BY created_at DESC
       LIMIT 50`
    )
      .bind(authorId)
      .all<LessonPlanRow>();

    const plans = (result.results || []).map((row) => {
      let parsed: Record<string, unknown> = {};
      try {
        parsed = JSON.parse(row.content_json) as Record<string, unknown>;
      } catch {
        parsed = {};
      }
      return {
        ...parsed,
        id: row.id,
        authorId: row.author_id,
        title: row.title,
        subject: row.subject,
        grade: row.grade,
        model: row.model,
        createdAt: row.created_at
      };
    });

    return jsonResponse({ plans });
  } catch (error) {
    console.error('GET /api/lesson-plans failed:', error);
    return jsonResponse({ error: 'Failed to load lesson plans.' }, 500);
  }
}

export async function onRequestPost({ request, env }: PagesContext): Promise<Response> {
  if (!env.DB) {
    return jsonResponse({ error: 'D1 database binding "DB" is not configured.' }, 500);
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: 'Invalid JSON body.' }, 400);
  }

  const authorId = getTeacherIdFromRequest(request) || sanitizeId(body.authorId);
  if (!authorId) {
    return jsonResponse({ error: 'Teacher identifier is required.' }, 400);
  }

  const title = sanitizeText(body.title, 200);
  if (!title) {
    return jsonResponse({ error: 'Lesson plan title is required.' }, 400);
  }

  const contentJson = JSON.stringify(body);
  if (contentJson.length > 500_000) {
    return jsonResponse({ error: 'Lesson plan payload is too large.' }, 413);
  }

  const id = crypto.randomUUID();
  const subject = sanitizeText(body.subject, 120);
  const grade = sanitizeText(body.grade, 120);
  const model = sanitizeText(body.model || body.method, 120);
  const createdAt = new Date().toISOString();

  try {
    await env.DB.prepare(
      `INSERT INTO lesson_plans (id, author_id, title, subject, grade, model, content_json, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
      .bind(id, authorId, title, subject, grade, model, contentJson, createdAt)
      .run();

    return jsonResponse(
      {
        plan: {
          ...body,
          id,
          authorId,
          title,
          subject,
          grade,
          model,
          createdAt
        }
      },
      201
    );
  } catch (error) {
    console.error('POST /api/lesson-plans failed:', error);
    return jsonResponse({ error: 'Failed to save lesson plan.' }, 500);
  }
}

export async function onRequestDelete({ request, env }: PagesContext): Promise<Response> {
  if (!env.DB) {
    return jsonResponse({ error: 'D1 database binding "DB" is not configured.' }, 500);
  }

  const url = new URL(request.url);
  const id = sanitizeId(url.searchParams.get('id'));
  const authorId = getTeacherIdFromRequest(request);

  if (!id || !authorId) {
    return jsonResponse({ error: 'Plan id and teacher identifier are required.' }, 400);
  }

  try {
    await env.DB.prepare(`DELETE FROM lesson_plans WHERE id = ? AND author_id = ?`)
      .bind(id, authorId)
      .run();

    return jsonResponse({ deleted: true, id });
  } catch (error) {
    console.error('DELETE /api/lesson-plans failed:', error);
    return jsonResponse({ error: 'Failed to delete lesson plan.' }, 500);
  }
}
