# Sensum Admin: перший етап авторизації

Ця гілка додає окремий маршрут `/admin`, серверні Vercel Functions та двоетапний вхід адміністратора.

## Змінні середовища Vercel

Для Production і Preview додайте:

- `FIREBASE_WEB_API_KEY` — Web API Key із Firebase Project settings → General → Your apps → Web app config (це публічний Firebase config key, але зберігаємо його як env для серверного коду).
- `FIREBASE_SERVICE_ACCOUNT` — повний JSON service account одним значенням.
- `FIREBASE_DATABASE_URL` — `https://workbooks-68cf7-default-rtdb.europe-west1.firebasedatabase.app`.
- `ADMIN_EMAIL` — email єдиного адміністратора; він має збігатися з підтвердженим email Firebase Authentication.
- `RESEND_API_KEY` — секретний API key Resend.
- `RESEND_FROM_EMAIL` — для початкового тесту `onboarding@resend.dev`.

Не додавайте реальні секрети до GitHub, локальних прикладів або повідомлень.

## Потік входу

1. `POST /api/admin/request-code` перевіряє email/пароль через Firebase Authentication REST API.
2. Сервер додатково перевіряє, що email дорівнює `ADMIN_EMAIL` та підтверджений у Firebase.
3. Сервер створює шестизначний код на 5 хвилин, зберігає HMAC-хеш і короткоживучий Firebase ID token у вузлі RTDB, недоступному клієнтам за чинними правилами бази.
4. Resend надсилає лист на адресу адміністратора. ID challenge передається в HttpOnly/Secure/SameSite=Strict cookie.
5. `POST /api/admin/verify-code` перевіряє код, строк дії та ліміт спроб; після успіху створює Firebase session cookie на 4 години.
6. `GET /api/admin/session` перевіряє сесію та email адміністратора. `POST /api/admin/logout` видаляє cookies у браузері.

Ліміт запитів на видачу коду: 3 за 5 хвилин для адміністратора; ліміт перевірок коду: 5 спроб на challenge.

## Важливо перед production

- Переконайтеся, що правила Realtime Database забороняють клієнтський доступ до `adminOtpChallenges` і `adminOtpRate`. Поточні кореневі правила `.read=false` і `.write=false` це забезпечують; Admin SDK працює в обхід правил.
- Не використовуйте `onboarding@resend.dev` для публічної відправки. Це лише тестовий відправник Resend; надсилання обмежене підтвердженим адресатом у тестовому режимі. Для реального запуску підтвердіть власний домен у Resend.
- Після змін змінних середовища потрібен новий Vercel deployment.
- Цей етап створює безпечний вхід і розділ модерації відгуків; інші модулі CMS ще не реалізовані.
- Перед злиттям необхідно дочекатися успішного Vercel Preview build та перевірити сценарії неправильного пароля, коду, простроченого коду, повторного використання і logout.
