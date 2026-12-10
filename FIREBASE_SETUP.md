# Налаштування Firebase для Мого воркбука

Клієнтський застосунок підключено до Firebase-проєкту `workbooks-68cf7` та Realtime Database у регіоні `europe-west1`.

## 1. Увімкніть способи входу

У Firebase Console відкрийте **Authentication → Sign-in method** та увімкніть:
- **Google**;
- **GitHub** (див. розділ 1a нижче);
- **Email/Password**.

У **Authentication → Settings → User account linking** залиште **Link accounts that use the same email** («один акаунт на один email»). Тоді, якщо людина спершу входила через Google, а потім натисне GitHub з тією самою адресою, сайт попросить увійти через Google і автоматично прив’яже GitHub до того самого кабінету.

### 1a. Налаштування входу через GitHub

1. У Firebase Console: **Authentication → Sign-in method → Add new provider → GitHub**. Скопіюйте **Authorization callback URL** — він має вигляд `https://workbooks-68cf7.firebaseapp.com/__/auth/handler`.
2. На GitHub: **Settings → Developer settings → OAuth Apps → New OAuth App**:
   - *Application name*: `Sensum`;
   - *Homepage URL*: `https://wb-zeta-pearl.vercel.app`;
   - *Authorization callback URL*: URL із кроку 1.
3. Натисніть **Register application**, потім **Generate a new client secret**.
4. Поверніться у Firebase, вставте **Client ID** і **Client secret**, увімкніть перемикач **Enable** і натисніть **Save**.

У **Authentication → Settings → Authorized domains** перевірте, що додані:
- `wb-zeta-pearl.vercel.app`;
- домен вашого production-сайту, якщо він відрізняється;
- `localhost` для локальної розробки.

## 2. Переконайтеся, що Realtime Database створена

У **Build → Realtime Database** має існувати база за адресою:

`https://workbooks-68cf7-default-rtdb.europe-west1.firebasedatabase.app`

## 3. Опублікуйте правила безпеки

У вкладці **Realtime Database → Rules** вставте правила з файлу `database.rules.json` у корені репозиторію та натисніть **Publish**.

Правила дозволяють читати й змінювати вузол `users/{uid}) лише авторизованому користувачу, чий Firebase UID збігається з UID у шляху. Не використовуйте відкриті правила на кшталт `.read: true` або `.write: true`.

## 4. Оновіть lock-файл залежностей

Після отримання змін із GitHub у корені проєкту виконайте:

```bash
npm install
```

Це встановить Firebase SDK і синхронізує `package-lock.json` із `package.json`. Потім перевірте:

```bash
npm run lint
npm run build
```

За потреби закомітьте оновлений `package-lock.json`.

## Особистий кабінет

Після першого входу (Google, GitHub або email) сайт створює запис профілю:

`users/{firebase-auth-uid}/profile` — ім’я, email, фото, способи входу (`providers`), дата створення (`createdAt`) і останнього входу (`lastLoginAt`).

Після входу відкривається сторінка «Особистий кабінет» зі статистикою прогресу. Там же можна прив’язати другий спосіб входу (Google ↔ GitHub). Окремих змін у правилах бази не потрібно: вузол `users/{uid}` уже доступний лише власнику.

## Локальне тестування з емуляторами

```bash
npx firebase-tools emulators:start --only auth,database
VITE_USE_FIREBASE_EMULATORS=true npm run dev
```

Конфігурація емуляторів — у `firebase.json`. Без змінної `VITE_USE_FIREBASE_EMULATORS` сайт працює з реальним Firebase.

## Як зберігаються дані

Прогрес кожного користувача записується окремо за шляхом:

`users/{firebase-auth-uid}/progress`

У запис входять сторінки, виконані завдання, чернетки, рефлексії, практичні сесії, XP та останній відкритий розділ. При першому вході, якщо у Firebase ще немає прогресу, застосунок переносить наявні локальні дані браузера до облікового запису. Після цього зміни синхронізуються з базою; локальна копія зберігається як резервна копія на цьому пристрої.

**Важливо:** зміни в коді GitHub самі по собі не вмикають провайдери Authentication і не публікують правила у вашому Firebase-проєкті. Виконайте кроки 1–3 у Firebase Console перед тестуванням входу та синхронізації.
