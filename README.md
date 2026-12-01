# StreetSport — boshqaruv paneli

Stadion boshqaruv tizimining adminkasi. React SPA; backend alohida
loyihada (`street-sport-back-api`).

## Ishga tushirish

Avval backend ishlab turishi kerak (`http://localhost:3001`).

```bash
npm ci
cp .env.example .env
npm run dev
```

Sahifa `http://localhost:5173` da ochiladi. **Port qotirilgan** —
backenddagi `CORS_ORIGINS` da aynan shu port bor. Vite boshqa portga
o'tsa cookie yuborilmaydi va login jimgina ishlamay qoladi.

5173 ni boshqa loyiha band qilgan bo'lsa, `vite.config.ts` ni
o'zgartirmang — portni buyruqda bering va o'sha portni backend
`.env` dagi `CORS_ORIGINS` ga qo'shing:

```bash
npx vite --port 5174
```

| Buyruq               | Vazifasi                      |
| -------------------- | ----------------------------- |
| `npm run dev`        | Ishlab chiqish serveri        |
| `npm run build`      | Ishlab chiqarish uchun qurish |
| `npm test`           | Barcha testlar                |
| `npm run test:watch` | Testlar kuzatuv rejimida      |
| `npm run lint`       | oxlint                        |
| `npm run format`     | prettier                      |

## Muhit o'zgaruvchilari

| O'zgaruvchi    | Ma'nosi                                |
| -------------- | -------------------------------------- |
| `VITE_API_URL` | Backend manzili, `/api/v1` bilan birga |

Boshqa o'zgaruvchi yo'q. Sir saqlanmaydi: Vite `VITE_` bilan
boshlanadigan hamma narsani qurilgan faylga yozadi va uni brauzerdan
o'qish mumkin.

## Papka tuzilishi

```
src/
  app/          ilova qobig'i
    guards/     marshrut qo'riqchilari
    layout/     AppLayout, menyu jadvali
  features/     bo'limlar — har biri o'z api/hooks/sahifalari bilan
    auth/  dashboard/  members/  organization/  platform/
    venues/       stadion, ish vaqti, narx, foto, yopilish
    bookings/     kalendar, bron kartochkasi va amallari
      calendar/   panjaraning joylashuvi va ustunlari
    customers/    mijoz bazasi va kartochkasi
    series/       takrorlanuvchi bron
  shared/
    api/        axios mijozi, token, xatolar, umumiy tiplar
    format/     sana va pul
    theme/      Figma tokenlari va antd mavzusi
    ui/         kichik umumiy komponentlar
  test/         MSW, render yordamchisi, ssenariy testi
tools/          lint o'rnini bosuvchi tekshiruvlar
```

Har bir `feature` o'zining `api.ts` iga ega va **o'sha bo'limning
tiplari shu faylda yashaydi**. Tiplar qo'lda yozilgan; keyin OpenAPI dan
generatsiyaga o'tilsa, faqat `api.ts` lar almashadi.

## Qoidalar

Bular tasodifiy uslub emas — har birining orqasida sabab bor.

**Rol bo'yicha qaror qabul qilinmaydi.** `user.role === 'DIRECTOR'`
ko'rinishidagi solishtirish taqiqlanadi (TZ 4.4). Qaror faqat
`permissions` bo'yicha: `useCan()('member.admin.manage')`. Rol faqat
ekranda ko'rsatish uchun (`ROLE_LABELS`).

Qoida `tools/role-comparison.test.ts` bilan majburlanadi. oxlint da
`no-restricted-syntax` yo'q, shuning uchun tekshiruv test sifatida
yozilgan va `npm test` bilan ishlaydi.

**Xato matni frontendda yozilmaydi.** Backend `message` ni o'zbek
tilida, foydalanuvchiga ko'rsatishga tayyor holda qaytaradi. Yagona
istisno — javob umuman kelmagan holat (`NETWORK_ERROR`), u yerda backend
hech narsa aytmagan. Aks holda bitta holat uchun ikki joyda ikki xil
matn bo'lardi.

**Pul — satr.** Backend pulni satr sifatida qaytaradi va u shunday
qoladi (BR-13). `Number` ga o'girish mumkin emas: JavaScript butun
sonlarni faqat 2^53 gacha aniq saqlaydi. Ko'rsatish uchun
`formatMoney`.

**Vaqt — Toshkent.** Backend UTC ISO qaytaradi, ekranda har doim
`Asia/Tashkent`. O'girish faqat `shared/format/time.ts` da.

**Tailwind faqat joylashuv uchun**: `flex`, `grid`, `gap`, chetlar,
kengliklar. Rang, shrift va komponentlar antd dan. Ranglar
`shared/theme/tokens.ts` da yig'ilgan va antd mavzusiga uzatiladi.

**Access token faqat xotirada.** `localStorage` da emas: u yerda
saqlansa har qanday XSS uni o'g'irlab, cheksiz muddatga foydalana
olardi. Refresh token `httpOnly` cookie'da va JavaScript uni ko'rmaydi.

**Sahifalash server tomonda.** `page` va `pageSize` nomlari backend
bilan bir xil, shuning uchun o'girish kerak emas.

**Bosh sahifa hamma uchun bitta — `/dashboard`.** Manzil hisobga
bog'lanmaydi, o'zgaradigani panelning MAZMUNI: platforma ruxsati
bo'lganga platforma holati, tashkilot xodimiga esa uning bugungi kuni
ko'rsatiladi. Ilgari `/` menyudagi birinchi ochiq bo'limga yuborardi va
platforma xodimi `/platform/organizations` da paydo bo'lardi — bir xodim
yuborgan havola boshqasida boshqa sahifani ochardi.

## Sinov

```bash
npm test
```

Testlar jsdom da, so'rovlar MSW bilan mock qilinadi. **Mock qilinmagan
so'rov testni yiqitadi** (`onUnhandledRequest: 'error'`) — shuning uchun
so'rovning ketmagani ham test bilan isbotlanadi.

Ko'pchilik testlar butun ilovani (`AppRouter`) ko'taradi. Bu sekinroq,
lekin marshrut, ruxsat va kesh bilan birga tekshiradi. To'liq zanjir —
`src/test/scenario.test.tsx`.

**Windows: disk harfi katta bo'lsin.** Git Bash `d:\...` beradi va
Vitest setup faylini ikki marta yuklab, deyarli hamma to'plam
"Vitest failed to find the runner" bilan yiqiladi. PowerShell yoki
`cd D:\...` dan ishga tushiring.

**Fayl so'rovidagi xato.** `responseType: 'blob'` da server xatosi ham
Blob bo'lib keladi; `client.ts` uni JSON ga qaytaradi, shuning uchun CSV
yuklashda ham backend matni ("ruxsat yo'q", "obuna tugagan") ko'rinadi.

## Platforma paneli

`SUPER_ADMIN` uchun alohida bo'lim: tashkilotlar ro'yxati, yangi
tashkilot ochish, profil va obuna muddati, bloklash.

Ikkita nozik joyni yodda tuting:

**Holat ikkita.** `subscriptionStatus` — bazadagi ustun,
`effectiveStatus` — amaldagi holat. Obuna sanasi hech kim tegmasdan
o'tib ketadi, shuning uchun ustunda `ACTIVE` turgan tashkilot amalda
`EXPIRED` bo'lishi mumkin. **Ko'rsatiladigan holat har doim
`effectiveStatus`**, bloklash tugmalari esa **ustunga** qaraydi —
backend ham shunday qaraydi va muddati tugagan tashkilotni qo'lda ham
bloklash mumkin.

**`DELETE` yo'q va bo'lmaydi.** Tashkilotni o'chirish uning bronlari,
to'lovlari va audit jurnalini ham olib ketardi. Ish to'xtatilishi kerak
bo'lsa — bloklanadi.

## Stadionlar

Ro'yxat, profil, arxivlash va kartochkada beshta bo'lim: ish vaqti,
narxlar, fotolar, yopilishlar.

**Ro'yxatni to'liq almashtiruvchi `PUT` lar.** Ish vaqti shunday
ishlaydi: ro'yxatga kirmagan kun yopiq hisoblanadi. Shuning uchun forma
haftaning yettala kunini ko'rsatadi — "kun qo'shish" tugmasi bo'lganda
bitta kunni tahrirlagan odam qolganlarini bilmasdan yopib qo'yardi.

**Bazaviy narx qoidasi majburiy.** Usiz bron umuman yaratilmaydi, shuning
uchun yo'qligi narxlar bo'limida darhol ogohlantirish bilan ko'rinadi.

**Vaqt: devor soati Toshkentda o'qiladi.** `DatePicker` brauzer
mintaqasida qiymat qaytaradi, adminka esa har doim Toshkent vaqtida
ishlaydi. O'girish `tashkentToIso` orqali — `toISOString()` ni
to'g'ridan-to'g'ri ishlatish boshqa mintaqadagi foydalanuvchida boshqa
soatni yuborardi.

**Fayl havolalari.** Backend `/api/v1/files/:id` qaytaradi — server
ildizidan. `<img src>` ga qo'yishdan oldin `assetUrl()` bilan backend
manzili qo'shiladi, aks holda brauzer uni adminka manzilidan qidiradi.

## Bronlar, mijozlar va seriya

`/bookings` uchta tabdan iborat: kunlik kalendar, qidiruv ro'yxati va
takrorlanuvchi bronlar. Ochilgan bron manzilda saqlanadi (`?booking=`) —
kartochka havolasini yuborish mumkin.

**Panjara ikki qatlam.** Fon kataklari ish vaqtidan chiziladi, bronlar
esa ularning ustiga BITTA blok bo'lib tushadi: ikki soatlik o'yin ikkita
katak emas, bitta uzun blok. Hisob-kitob `bookings/calendar/grid.ts` da
va DOM siz sinaladi.

**Narx oldindan ko'rsatilmaydi.** Uni narx qoidalaridan server hisoblaydi;
frontendda takrorlansa ikki xil raqam chiqish xavfi bor. Bron
yaratilgandan keyin kartochkada ko'rinadi.

**Bron amali boshqa keshlarni ham yangilaydi**: to'lovlar (ko'chirishda
narx va qarz o'zgaradi), mijoz kartochkasi va seriya. Kalitlar
`bookings/hooks.ts` da matn bilan yozilgan — import aylanmasin.

**Ko'chirishda davomiylik slot qadamida** (30 daqiqalik stadionda
30/60/90…). Butun soatga yaxlitlanmaydi — 1,5 soatlik bron ko'chirilganda
qisqarib qolmaydi.

**Bekor qilish sababi** bazada `KOD: izoh` bo'lib saqlanadi; ekranda
`cancelReasonText()` orqali nomi bilan chiqadi. "Boshqa" sababi izohsiz
yuborilmaydi.

## Kassa: to'lov va smena

**To'lov bron kartochkasida.** Yon panelda balans (to'langan / qarz /
qaytarilgan), to'lovlar tarixi va ikkita amal. Summa oldindan qolgan
qarz bilan to'ldiriladi — kassada eng ko'p uchraydigan holat
"hammasini to'ladi".

**Pul yozuvi o'chirilmaydi.** Backendda `DELETE` ham, `PATCH` ham yo'q:
xato qaytarish bilan tuzatiladi va ikkala yozuv tarixda qoladi.
Shuning uchun interfeysda ham tahrirlash tugmasi yo'q.

**Qaytarish administratorga yopiq.** `payment.refund` unda yo'q —
qaytarish suiiste'molning eng oson yo'li. Tugma umuman chizilmaydi.

**Smena — `/shifts`.** Yuqorida joriy smena: kutilayotgan qoldiq va
uning tarkibi. Yopishda tizim hisobi ko'rsatiladi va sanalgan summa
o'sha raqam bilan oldindan to'ldiriladi. Farq yopishga to'sqinlik
qilmaydi: aks holda kassir raqamni tizimga moslab yozardi.

Naqd to'lov ochiq smenani talab qiladi (server `SHIFT_REQUIRED`
qaytaradi). Smena yo'q bo'lganda kartochka buni oldindan aytadi.

**Birovning smenasi.** "Smenani yopish" tugmasi faqat smena egasiga
chiziladi. Kassir yopmasdan ketsa stadion qulflanadi — `shift.close.others`
bor xodim (direktor, menejer) "Kassir o'rniga yopish" tugmasini ko'radi.
Kechadan beri ochiq smena kartochkada ogohlantirish bilan belgilanadi.

**Qaytarish chegarasi.** Summa bron bo'yicha to'langandan oshmaydi.
Aniq to'lov tanlansa — o'sha to'lovdan hali qaytarilmagan qismdan; usul
ham o'sha to'lovnikiga o'rnatiladi. Backend ikkala chegarani ham
tekshiradi, forma esa xatoni yuborishdan oldin ko'rsatadi.

## Hisobotlar

`/reports` — yettita hisobot, bitta sahifada tab bilan. Foydalanuvchi
faqat **ruxsati bor** tab'larni ko'radi: direktorga yettalasi,
menejerga bandlik, bekor qilish va qarzdorlar, administratorga faqat
qarzdorlar.

- **Daromad kassa asosida.** Shu davrda qabul qilingan to'lovlardan
  qaytarishlar ayriladi. Bron qilingan-u to'lanmagan pul daromadda
  emas — u qarzdorlik hisobotida turadi.
- **Sana oralig'i URL da.** Hisobotga havola yuborilganda qabul
  qiluvchi aynan o'sha raqamlarni ko'radi. Tushum va qarzdorlar
  tab'larida oraliq o'chirilgan: birinchisida davrlar qat'iy
  (bugun/hafta/oy), ikkinchisida qarz — joriy holat.
- **O'sish foizi noldan hisoblanmaydi.** Backend `null` qaytaradi,
  adminka esa "+100%" deb to'ldirmaydi — o'rniga "solishtirish uchun
  ma'lumot yo'q" deb yozadi.
- **CSV alohida ruxsat talab qiladi** (`export.data`). Tugma bu ruxsat
  yo'q foydalanuvchiga umuman chizilmaydi. Fayl `;` ajratkich va UTF-8
  BOM bilan keladi — Excel uni to'g'ri ochadi.
- **Diagramma kutubxonasi yo'q.** Ulushlar CSS ustunchalari bilan
  chiziladi; raqam har doim yonida turadi.

## Audit jurnali

`/audit` — kim, qachon, nima qilgani. Bo'lim **faqat direktorga**
ko'rinadi (`audit.view`, TZ 4.3).

- **Tarjima backenddan keladi.** `actionLabel`, `entityLabel` va maydon
  nomlari javobda tayyor matn bo'lib turadi. Adminka o'z lug'atini
  yuritmaydi: CSV faylini ham backend yasaydi, ikkita lug'at esa bir
  kun kelib bir-biridan farq qilardi.
- **O'zgarishlar kengaytiriladigan qatorda.** Bitta amal beshta
  maydonni o'zgartirishi mumkin — ular asosiy jadvalda qator
  balandligini o'nlab piksel qilib yuborardi. O'zgarishsiz yozuvda
  kengaytirish tugmasi umuman chizilmaydi.
- **Obyektga havola turi bo'yicha.** Stadion, ish vaqti, yopilish va
  foto — `/venues/:id` ga; xodim — `/members` ga. Bron va to'lovda
  havola yo'q, chunki adminkada ularning o'z manzili yo'q: ishlamaydigan
  havoladan ko'ra ko'chiriladigan identifikator foydaliroq.
- **Filtrlar URL da** — topilgan izni hamkasbga havola qilib yuborish
  mumkin.
- **Obyekt sahifasidan kirish.** Stadion, bron va xodim kartochkasida
  "Tarix" havolasi bor: u tayyor filtrlangan jurnalni ochadi. Havola
  `audit.view` yo'q foydalanuvchiga umuman chizilmaydi.
- **Aniq obyekt filtri teg bilan ko'rsatiladi.** Uning o'z tanlagichi
  yo'q (u havoladan keladi), belgisiz qolsa bitta bronning tarixi
  "barcha bronlar" deb o'qilardi.

## Bildirishnomalar

Yuqoridagi qo'ng'iroqcha — o'qilmaganlar soni bilan. Bosilganda oxirgi
o'nta xabar ochiladi.

- **Xabar bosilganda** o'qilgan deb belgilanadi va turiga qarab
  tegishli sahifa ochiladi: smena xabari — smenalar, seriya eslatmasi —
  seriya sahifasi. Belgilash natijasi kutilmaydi, o'tish darhol bo'ladi.
- **Bir daqiqada bir qayta so'raladi.** Jonli ulanish (websocket) bitta
  panel uchun ortiqcha; oyna faollashganda ham yangilanadi.
- **Platforma xodimida tashkilot yo'q**, shuning uchun so'rov umuman
  yuborilmaydi — aks holda server uni haqli ravishda rad etardi.
- **Kassa farqi chegarasi** tashkilot sahifasida. U faqat
  bildirishnomaga ta'sir qiladi: farqning o'zi smena hisobotida
  baribir ko'rinadi.

## CI/CD

`.github/workflows/ci-cd.yml` — GitHub Actions.

| Hodisa | Nima bo'ladi |
| --- | --- |
| Pull request, har qanday push | `lint` → `test` → `build` |
| `dev` ga push (yoki qo'lda) | yuqoridagi + **`development`** muhitiga joylashtirish |
| `main` ga push (yoki qo'lda) | yuqoridagi + **`production`** muhitiga joylashtirish |

**Joylashtirish.** Deploy job'i muhitning `VITE_API_URL` i bilan
build qiladi, `dist` SSH (rsync) orqali `$DEPLOY_PATH/releases/<commit>`
ga yuklanadi, keyin `dist` symlink atomar almashtiriladi (`mv -T`) —
foydalanuvchi hech qachon yarim yuklangan sahifani ko'rmaydi. Oxirgi 5
ta reliz saqlanadi. Birinchi joylashtirishda serverda qurilgan eski
`dist` papkasi `releases/qolda-<sana>` ga ko'chiriladi. Oxirida
`APP_URL` berilgan bo'lsa, bosh sahifa va bitta asset `curl` bilan
tekshiriladi.

GitHub → **Settings → Environments** da ikkita muhit: **`production`**
(`main`) va **`development`** (`dev`). Nomlar ikkalasida bir xil,
qiymatlar har biriga o'zi:

| Turi | Nomi | Qiymat |
| --- | --- | --- |
| Secret | `DEPLOY_HOST` | Server IP yoki domeni |
| Secret | `DEPLOY_USER` | `stadion` (DEPLOY.md dagi foydalanuvchi) |
| Secret | `DEPLOY_SSH_KEY` | Faqat shu ish uchun yaratilgan **xususiy** kalit |
| Secret | `DEPLOY_KNOWN_HOSTS` | `ssh-keyscan -H <server>` natijasi |
| Secret | `DEPLOY_PORT` | ixtiyoriy, standart `22` |
| Variable | `VITE_API_URL` | production: ixtiyoriy (berilmasa `.env.production`); **development: majburiy** |
| Variable | `APP_URL` | ixtiyoriy, masalan `https://app.example.uz` — tekshiruv uchun |
| Variable | `DEPLOY_PATH` | ixtiyoriy; standart production `/opt/stadion/street-sport-admin-ui`, development `/opt/stadion/street-sport-admin-ui-dev` |

`VITE_API_URL` development'da majburiy: berilmasa build to'xtaydi —
aks holda dev adminka production API bilan ishlab ketardi. Bo'sh
qiymat Vite'da `.env.production` ni ham bosib ketadi, shuning uchun
workflow uni faqat berilganda eksport qiladi.

Kalit yaratish (lokal mashinada):

```bash
ssh-keygen -t ed25519 -C "github-deploy" -f deploy_key -N ""
# deploy_key.pub ni serverdagi ~stadion/.ssh/authorized_keys ga qo'shing,
# deploy_key (xususiy) ni DEPLOY_SSH_KEY sirisiga qo'ying.
ssh-keyscan -H <server> > known_hosts   # → DEPLOY_KNOWN_HOSTS
```

Xost kaliti ATAYLAB tekshiriladi (`StrictHostKeyChecking=no` emas):
aks holda soxta server build'ni qabul qilib olardi. Environment'ga
"Required reviewers" qo'yilsa, har joylashtirish qo'lda tasdiqlanadi.

**Orqaga qaytish** — serverda symlinkni oldingi relizga qaytarish
(backend `DEPLOY.md`, "Yangilash" bo'limi) yoki `main` da `git revert`
qilib push qilish.

## Hozircha yo'q

Telegram orqali kunlik hisobot (F12.2) — bot va ulash oqimi keyingi
bosqichda.
