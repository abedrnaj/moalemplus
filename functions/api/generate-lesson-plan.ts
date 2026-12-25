import { PagesContext, jsonResponse, sanitizeText } from './_types';

export async function onRequestPost({ request, env }: PagesContext): Promise<Response> {
  if (!env.GEMINI_API_KEY) {
    return jsonResponse(
      { error: 'GEMINI_API_KEY is not configured in Cloudflare Pages environment secrets.' },
      500
    );
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: 'Invalid JSON body.' }, 400);
  }

  const topic = sanitizeText(body.topic, 300);
  const grade = sanitizeText(body.grade, 120);
  const subject = sanitizeText(body.subject, 120);
  const method = sanitizeText(body.method, 160);
  const style = sanitizeText(body.style, 160);
  const studentGroup = sanitizeText(body.studentGroup, 160);

  if (!topic) {
    return jsonResponse({ error: 'Lesson topic is required.' }, 400);
  }

  const prompt = `
    أنت خبير تربوي عالمي ومصمم خطط دروس عبقري لموقع "معلم بلس".
    قم بإنشاء خطة درس استثنائية وشاملة جداً باللغة العربية حول الموضوع: ${topic}.
    المادة: ${subject || 'عامة'}.
    المرحلة: ${grade}.
    المنهجية: ${method}.
    النمط المفضل: ${style}.
    فئة الطلاب: ${studentGroup}.

    المتطلبات الأساسية للتقرير (يجب أن يكون المحتوى غزيراً ومفصلاً):
    1. نشاط "كسر الجليد" (Ice Breaker): نشاط افتتاحي ممتع مرتبط بالموضوع.
    2. تسلسل الحصة (Lesson Flow): خطوات مرتبة زمنياً تشرح سير الحصة بدقة.
    3. خيارات متعددة للأنشطة (3 خيارات على الأقل):
       - لكل نشاط: الاسم، الهدف، الأدوات اللازمة، بدائل للأدوات (في حال عدم توفرها)، وشرح قصير يوجهه المعلم للطلاب.
    4. أنشطة غير منهجية (إيصال المعلومة بشكل غير مباشر): ألعاب أو ألغاز توصل الفكرة بعيداً عن التلقين.
    5. دعم بصري (Visual Aids): اقتراحات لرسومات، مخططات تمثيلية، وتنسيقات ألوان مرتبطة بالموضوع (مثال: ألوان دافئة للطاقة، ألوان باردة للماء).
    6. دليل الفهم العميق للمعلم (مستفيض):
       - شرح فلسفي وعلمي معمق للموضوع.
       - 5 أسئلة ذكية وغير متوقعة مع إجاباتها النموذجية.
       - نصائح للتعامل مع الفروق الفردية في هذا الدرس.
    7. تقييم الحصة: مجموعة من الأسئلة أو المعايير لقياس مدى فهم الطلاب في نهاية الحصة.

    اجعل الخطاب ملهماً واللغة فصيحة وسهلة.
    صيغة الإخراج المطلوبة: JSON فقط.
  `;

  const responseSchema = {
    type: 'OBJECT',
    properties: {
      title: { type: 'STRING' },
      iceBreaker: {
        type: 'OBJECT',
        properties: {
          activity: { type: 'STRING' },
          instructions: { type: 'STRING' }
        },
        required: ['activity', 'instructions']
      },
      lessonFlow: {
        type: 'ARRAY',
        items: {
          type: 'OBJECT',
          properties: {
            step: { type: 'STRING' },
            description: { type: 'STRING' },
            duration: { type: 'STRING' }
          },
          required: ['step', 'description']
        }
      },
      activityOptions: {
        type: 'ARRAY',
        items: {
          type: 'OBJECT',
          properties: {
            name: { type: 'STRING' },
            goal: { type: 'STRING' },
            tools: { type: 'ARRAY', items: { type: 'STRING' } },
            alternatives: { type: 'ARRAY', items: { type: 'STRING' } },
            teacherScript: { type: 'STRING' }
          },
          required: ['name', 'goal', 'tools', 'teacherScript']
        }
      },
      indirectActivities: { type: 'ARRAY', items: { type: 'STRING' } },
      visualSupport: {
        type: 'OBJECT',
        properties: {
          diagramIdeas: { type: 'ARRAY', items: { type: 'STRING' } },
          colorPalette: { type: 'ARRAY', items: { type: 'STRING' } },
          representationMethod: { type: 'STRING' }
        },
        required: ['diagramIdeas', 'colorPalette']
      },
      deepKnowledge: {
        type: 'OBJECT',
        properties: {
          extendedExplanation: { type: 'STRING' },
          qa: {
            type: 'ARRAY',
            items: {
              type: 'OBJECT',
              properties: {
                q: { type: 'STRING' },
                a: { type: 'STRING' }
              },
              required: ['q', 'a']
            }
          }
        },
        required: ['extendedExplanation', 'qa']
      },
      evaluationQuestions: { type: 'ARRAY', items: { type: 'STRING' } }
    },
    required: [
      'title',
      'iceBreaker',
      'lessonFlow',
      'activityOptions',
      'deepKnowledge',
      'evaluationQuestions'
    ]
  };

  try {
    const geminiResponse = await fetch(
      'https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:generateContent',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': env.GEMINI_API_KEY
        },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            responseMimeType: 'application/json',
            responseSchema
          }
        })
      }
    );

    if (!geminiResponse.ok) {
      const errText = await geminiResponse.text();
      console.error('Gemini API error:', geminiResponse.status, errText);
      return jsonResponse({ error: 'Gemini API request failed.' }, 502);
    }

    const data = (await geminiResponse.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) {
      return jsonResponse({ error: 'Empty response from Gemini API.' }, 502);
    }

    const parsed = JSON.parse(rawText);
    return jsonResponse(parsed);
  } catch (error) {
    console.error('POST /api/generate-lesson-plan failed:', error);
    return jsonResponse({ error: 'Failed to generate lesson plan.' }, 500);
  }
}
