# النشر على Cloudflare Pages + Cloudflare D1

المشروع جاهز الآن ليعمل بالكامل على **Cloudflare** بدون Supabase أو Firebase.

## 1. إعدادات البناء في Cloudflare Pages
- **Framework preset**: `Vite`
- **Build command**: `npm run build`
- **Build output directory**: `dist`

## 2. إنشاء قاعدة بيانات Cloudflare D1 وربطها
1. من لوحة تحكم Cloudflare → **Workers & Pages** → **D1 SQL Database** → **Create**.
2. أنشئ قاعدة بيانات باسم `mo3llim-plus-db`.
3. افتح تبويب **Console** داخل القاعدة، والصق محتوى الملف `schema.sql` واضغط **Execute** (أو عبر CLI: `npx wrangler d1 execute mo3llim-plus-db --remote --file=./schema.sql`).
4. اربط القاعدة بمشروع Cloudflare Pages:
   - اذهب إلى مشروعك في **Pages** → **Settings** → **Bindings** → **Add** → **D1 database**.
   - **Variable name**: `DB` (مهم جداً نفس الاسم بالضبط).
   - **D1 database**: اختر `mo3llim-plus-db`.
5. (اختياري للاستخدام المحلي مع Wrangler) انسخ **Database ID** وضعه داخل `wrangler.toml` مكان `REPLACE_WITH_YOUR_D1_DATABASE_ID`.

## 3. إضافة مفتاح Gemini (للخادم فقط وبشكل آمن)
1. من مشروعك في **Pages** → **Settings** → **Variables and Secrets** → **Add**.
2. اختر نوع **Secret** باسم `GEMINI_API_KEY` وضع مفتاح Gemini الخاص بك.
3. احذف أي متغيرات قديمة تخص Supabase (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`).

## 4. إعادة النشر (Deploy)
بعد حفظ التعديلات ورفعها إلى GitHub، اضغط **Retry deployment** (أو ستبدأ Cloudflare بالبناء تلقائياً).

## المسارات الخلفية المضافة (`functions/api/`)
- `GET / POST /api/posts` — قراءة ونشر مشاركات المجتمع في D1.
- `POST /api/posts/:id/like` — زيادة الإعجابات في D1.
- `GET / POST / DELETE /api/lesson-plans` — حفظ وقراءة وحذف خطط الدروس في D1.
- `GET / PUT /api/profile` — حفظ وقراءة بيانات الملف الشخصي في D1.
- `POST /api/generate-lesson-plan` — توليد خطط الدروس عبر Gemini بأمان من الخادم.
