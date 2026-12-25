import {
  PagesContext,
  jsonResponse,
  sanitizeText,
  sanitizeHttpUrl,
  getTeacherIdFromRequest
} from './_types';

interface PostRow {
  id: string;
  author_id: string;
  author_name: string;
  author_role: string;
  author_avatar: string;
  content: string;
  likes: number;
  created_at: string;
}

function mapPost(row: PostRow) {
  return {
    id: row.id,
    authorId: row.author_id,
    authorName: row.author_name,
    authorRole: row.author_role,
    authorAvatar: row.author_avatar,
    content: row.content,
    likes: row.likes ?? 0,
    createdAt: row.created_at
  };
}

export async function onRequestGet({ env }: PagesContext): Promise<Response> {
  if (!env.DB) {
    return jsonResponse({ error: 'D1 database binding "DB" is not configured.' }, 500);
  }

  try {
    const result = await env.DB.prepare(
      `SELECT id, author_id, author_name, author_role, author_avatar, content, likes, created_at
       FROM posts
       ORDER BY created_at DESC
       LIMIT 50`
    ).all<PostRow>();

    return jsonResponse({ posts: (result.results || []).map(mapPost) });
  } catch (error) {
    console.error('GET /api/posts failed:', error);
    return jsonResponse({ error: 'Failed to load posts.' }, 500);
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

  const content = sanitizeText(body.content, 5000);
  if (!content) {
    return jsonResponse({ error: 'Post content is required.' }, 400);
  }

  const authorId = getTeacherIdFromRequest(request) || sanitizeText(body.authorId, 80) || 'guest';
  const authorName = sanitizeText(body.authorName, 120) || 'معلم مبدع';
  const authorRole = sanitizeText(body.authorRole, 80) || 'معلم مبدع';
  const authorAvatar = sanitizeHttpUrl(body.authorAvatar);
  const id = crypto.randomUUID();
  const createdAt = new Date().toISOString();

  try {
    await env.DB.prepare(
      `INSERT INTO posts (id, author_id, author_name, author_role, author_avatar, content, likes, created_at)
       VALUES (?, ?, ?, ?, ?, ?, 0, ?)`
    )
      .bind(id, authorId, authorName, authorRole, authorAvatar, content, createdAt)
      .run();

    return jsonResponse(
      {
        post: {
          id,
          authorId,
          authorName,
          authorRole,
          authorAvatar,
          content,
          likes: 0,
          createdAt
        }
      },
      201
    );
  } catch (error) {
    console.error('POST /api/posts failed:', error);
    return jsonResponse({ error: 'Failed to create post.' }, 500);
  }
}
