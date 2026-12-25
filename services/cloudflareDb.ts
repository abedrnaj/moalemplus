const TEACHER_ID_KEY = 'mo3llim_teacher_id';

export interface TeacherProfile {
  uid: string;
  displayName: string;
  specialization: string;
  photoURL: string;
  role: string;
  createdAt: string;
}

export interface CommunityPost {
  id: string;
  authorId: string;
  authorName: string;
  authorRole: string;
  authorAvatar?: string;
  content: string;
  likes: number;
  createdAt: string;
}

export function getTeacherId(): string {
  try {
    let existing = localStorage.getItem(TEACHER_ID_KEY);
    if (!existing || !/^[a-zA-Z0-9_-]{3,80}$/.test(existing)) {
      const randomPart =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `teacher_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
      existing = randomPart;
      localStorage.setItem(TEACHER_ID_KEY, existing);
    }
    return existing;
  } catch {
    return 'guest_teacher';
  }
}

async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set('x-teacher-id', getTeacherId());
  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(path, { ...init, headers });
  const contentType = response.headers.get('content-type') || '';

  if (!contentType.includes('application/json')) {
    throw new Error('Cloudflare API route is not available in this environment.');
  }

  const payload = await response.json();
  if (!response.ok) {
    throw new Error(payload?.error || `Request failed with status ${response.status}`);
  }
  return payload as T;
}

export async function fetchProfile(): Promise<TeacherProfile | null> {
  try {
    const data = await apiRequest<{ profile: TeacherProfile | null }>('/api/profile');
    return data.profile;
  } catch (error) {
    console.warn('Could not load profile from Cloudflare D1:', error);
    return null;
  }
}

export async function upsertProfile(profile: Partial<TeacherProfile>): Promise<TeacherProfile | null> {
  const data = await apiRequest<{ profile: TeacherProfile | null }>('/api/profile', {
    method: 'PUT',
    body: JSON.stringify(profile)
  });
  return data.profile;
}

export async function fetchPosts(): Promise<CommunityPost[]> {
  try {
    const data = await apiRequest<{ posts: CommunityPost[] }>('/api/posts');
    return data.posts || [];
  } catch (error) {
    console.warn('Could not load posts from Cloudflare D1:', error);
    return [];
  }
}

export async function createPost(input: {
  authorId: string;
  authorName: string;
  authorRole: string;
  authorAvatar?: string;
  content: string;
}): Promise<CommunityPost> {
  const data = await apiRequest<{ post: CommunityPost }>('/api/posts', {
    method: 'POST',
    body: JSON.stringify(input)
  });
  return data.post;
}

export async function likePost(postId: string): Promise<{ id: string; likes: number }> {
  return apiRequest<{ id: string; likes: number }>(`/api/posts/${encodeURIComponent(postId)}/like`, {
    method: 'POST'
  });
}

export async function fetchLessonPlans(): Promise<any[]> {
  try {
    const data = await apiRequest<{ plans: any[] }>('/api/lesson-plans');
    return data.plans || [];
  } catch (error) {
    console.warn('Could not load lesson plans from Cloudflare D1:', error);
    return [];
  }
}

export async function createLessonPlan(plan: any): Promise<any> {
  const data = await apiRequest<{ plan: any }>('/api/lesson-plans', {
    method: 'POST',
    body: JSON.stringify(plan)
  });
  return data.plan;
}

export async function deleteLessonPlan(planId: string): Promise<void> {
  await apiRequest<{ deleted: boolean }>(`/api/lesson-plans?id=${encodeURIComponent(planId)}`, {
    method: 'DELETE'
  });
}
