import { TeachingMethod, LearningStyle } from '../types';

export const generateLessonPlan = async (params: {
  topic: string;
  grade: string;
  subject?: string;
  method: TeachingMethod;
  style: LearningStyle;
  studentGroup: string;
}) => {
  const response = await fetch('/api/generate-lesson-plan', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params)
  });

  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new Error('خدمة توليد الخطط تعمل عبر Cloudflare Pages Function (/api/generate-lesson-plan).');
  }

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data?.error || 'تعذّر توليد خطة الدرس حالياً.');
  }

  return data;
};
