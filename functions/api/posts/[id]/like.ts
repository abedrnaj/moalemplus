import { PagesContext, jsonResponse, sanitizeId } from '../../_types';

export async function onRequestPost({ env, params }: PagesContext<{ id: string }>): Promise<Response> {
  if (!env.DB) {
    return jsonResponse({ error: 'D1 database binding "DB" is not configured.' }, 500);
  }

  const postId = sanitizeId(params.id);
  if (!postId) {
    return jsonResponse({ error: 'Invalid post id.' }, 400);
  }

  try {
    await env.DB.prepare(`UPDATE posts SET likes = likes + 1 WHERE id = ?`)
      .bind(postId)
      .run();

    const updated = await env.DB.prepare(`SELECT id, likes FROM posts WHERE id = ?`)
      .bind(postId)
      .first<{ id: string; likes: number }>();

    if (!updated) {
      return jsonResponse({ error: 'Post not found.' }, 404);
    }

    return jsonResponse({ id: updated.id, likes: updated.likes });
  } catch (error) {
    console.error('POST /api/posts/[id]/like failed:', error);
    return jsonResponse({ error: 'Failed to like post.' }, 500);
  }
}
