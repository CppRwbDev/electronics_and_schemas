# Verify: 11-L Va, Yoki, Emas (`logic-gates`)

Manba: `mavzular_Bo_yicha_pdflar/11-L. Va,Yoki,Emas.pdf` (6 sahifa, LD Didactic P4.5.1.1).
Tekshiruv sanasi: 2026-12-28, branch `tekshiruv`.

## 0. PDF ni o'qish usuli va cheklovlar

- Matn `pdftotext -layout` bilan olindi. 1-rasmdagi trenajor sxemasi va shartli belgilar rasm — **vizual tekshirilmadi** (faqat matn qatlami).
- **Muhim:** nazariya bo'limidagi mantiq formulalarida `∧`, `∨`, `¬` belgilar matn qatlami tomonidan yo'qotilgan (`a a = a` ko'rinishida). Bu **chiqarish artefakti** bo'lishi mumkin (symbol font); vizual tasdiqlanmagan — formulalar jadval sarlavhalaridan kontekst orqali tiklandi.
- PDF da 14 ta "chinlik jadvali" (rostlik jadvali) va 5 ta Bul qonuni bor; nazorat savollari yo'q, lekin "Natija va xulosalar" bo'limi bor.

## 1. PDF ↔ dastur mosligi

| PDF talabi | Dasturda | Holat |
|---|---|---|
| Amallar: VA, YOKI, XYOKI (exclusive YOKI), EMAS, VAEMAS | `GATES`: and/or/xor/not/nand — xuddi shu 5 ta | mos |
| Trenajor: 0/1 kalitlar + chiqish LED | `TrainerPanel`: A/B tumblerlar, signal rangli simlar, `logic-lamp` doira+raqam | mos |
| Barcha kombinatsiyalarni ketma-ket tekshirish | `runAll` — 4 kombinatsiyani bir zumda yozadi (PDF da qo'lda) | mos (soddalashtirilgan) |
| Bul qonunlari: kommunukativlik, o'xshashlik, absorbsiya, inkor qilish, qo'sh inkor | `LAWS` — xuddi shu 5 ta; `checkLaw` barcha (a,b) kombinatsiyalarda tekshiradi | mos |
| Chinlik jadvallari 1–14 | `truthTable` + `EXPECTED_TRUTH` (4 qatorlik jadval); qonun jadvallari esa faqat pass/fail | qisman — §3 da |
| Hisobot | `ReportView` + jadval + qonun natijasi | mos |
| Jihozlar: trenajor taxtasi, USB manba, ulash simlari | Virtual trenajor SVG (bitta panel) | mos |

**Bosqichlar:** PDF ning har bir qonun isboti uchun sim ulash ketma-ketligi (masalan `a∧(a∨b)` uchun EMAS→YOKI→VA kaskadi) UI da **alohida mashq sifatida yo'q** — dasturda faqat bitta gate tanlanadi; murakkab ifodalar `checkLaw` orqali ichki hisoblanib pass/fail ko'rsatiladi (oraliq signallar ko'rinmaydi). Bu **yetishmayotgan qamrov**, dastur xatosi emas — README ga qo'shildi.

## 2. Rostlik jadvallari — PDF 14 jadval vs dastur

Dastur qiymatlari `gateOutput`/`checkLaw` dan (kod + `model.test.ts` — 8/8 test). `INPUT_COMBOS` tartibi: (0,0),(0,1),(1,0),(1,1).

| PDF jadval | Ifoda | PDF natija | Dastur | Farq |
|---|---|---|---|---|
| 1 | a∧b (VA) | 0,0,0,1 | `and` → 0,0,0,1 | 0% |
| 2 | b∧a (kommutativlik) | 0,0,0,1 | `checkLaw('commutative')` and bo'yicha tekshiradi | 0% |
| 3 | a∨b (YOKI) | 0,1,1,1 | `or` → 0,1,1,1 | 0% |
| 4 | b∨a | 0,1,1,1 | commutative or bo'yicha | 0% |
| 5 | a⊕b (XYOKI) | 0,1,1,0 | `xor` → 0,1,1,0 | 0% |
| 6 | ¬a (EMAS) | 0→1, 1→0 | `not` → [1,1,0,0] (b e'tiborsiz) | ekvivalent |
| 7 | VAEMAS a∧b | 1,1,1,0 | `nand` → 1,1,1,0 | 0% |
| 8 | a∧a (idempotentlik 1) | 0→0, 1→1 | `checkLaw('idempotent')` | 0% |
| 9 | a∨a | 0→0, 1→1 | xuddi shu | 0% |
| 10 | a∧(a∨b) (absorbsiya 1) | 0,0,1,1 | `checkLaw('absorption')` | 0% |
| 11 | a∨(a∧b) | 0,0,1,1 | xuddi shu | 0% |
| 12 | ¬¬a (qo'sh inkor) | 0→0, 1→1 | `checkLaw('double-negation')` | 0% |
| 13 | a∧¬a (inkor 1) | 0,0 | `checkLaw('negation')` | 0% |
| 14 | a∨¬a | 1,1 | xuddi shu | 0% |

**5 ta Bul qonuni hammasi `checkLaw` da bor va to'g'ri** — unit test `Boolean algebra laws from PDF` ularni 4 kombinatsiyada tekshiradi (qonun №8–14 dagi bitta o'zgaruvchili hollarni ham (a,a) orqali qamrab oladi — hatto kuchliroq).

## 3. PDF xatolari vs dastur xatolari

**PDF tomonida (dastur to'g'ri):**
- **Formul belgilari yo'qolgan:** nazariya matnida `∧/∨/¬` ko'rinmaydi — ekstraksiya artefakti yoki symbol-font muammosi (vizual tekshirilmadi). Dastur to'g'ri formulalarni ishlatadi.
- **Qonun nomlari tartibsiz:** bir xil qonun 4 xil nomda — "O'xshahslik" (sahifa 1), "O'xshashlik" (8-jadval), "Idempotentik" (isbot), "Idempotence" (xulosalar). Dastur "O'xshashlik" ishlatadi — ixtiyoriy tanlov.
- **Sarlavha almashinuvi:** "Inkor qilish qonunining isboti" 12-jadvalda (aslida qo'sh inkor/¬¬a) va 13–14-jadvallarda (a∧¬a, a∨¬a) bir xil nom bilan berilgan — PDF tahrir xatosi.
- **Imlo xatolari:** "Komminikativlik" (to'g'risi kommunukativlik), "chinlik jadvali" (rostlik jadvali), "orisiga" kabi. Dastur "Kommunikativlik"/"Rostlik jadvali" — to'g'riroq.
- **VAEMAS isboti yarim:** 111–112 qatorlarda "VAEMAS:" dan keyin to'g'ridan-to'g'ri idempotentlik isbotiga o'tadi — PDF matn oqimi uzilgan.
- **Ortiqcha ingliz matn:** "Set the correct author code and P number." — shablon qoldig'i.
- **Qonun ro'yxati nomuvofiq:** maqsadlar ro'yxatida "absorbsiya, inversiya, qo'sh inversiya" deb nomlangan, lekin isbot bo'limida "inkor qilish/qo'sh inkor" — bir xil qonunlarning turli nomlari.

**Dastur tomonida:** xato topilmadi — barcha 14 jadval va 5 qonun to'g'ri.

## 4. UI'da yo'q mashqlar va bosqichlar

- **Murakkab sxemalarni ulash mashqlari yo'q:** PDF ning absorbsiya/inkor isbotlari kaskad ulanishlarni (EMAS+YOKI+VA, EMAS+VA, EMAS+EMAS) talab qiladi; dasturda bitta gate + `checkLaw` tugmasi bor — talaba oraliq signallarni ko'rmaydi, faqat "Bajarildi/Bajarilmadi" oladi.
- **Qonun jadvallari (8–14) hisobotda ko'rinmaydi:** faqat pass/fail; PDF talaba qo'lda 2 qatorli jadval to'ldiradi — virtual hisobotda jadval yo'q.
- **Bosqichma-bosqich yo'riqnoma yo'q:** PDF har bir qonun uchun alohida ulash ketma-ketligi beradi; dasturda bitta `logic.instructions` qatori — README ga qo'shildi.
- **Avtomatlashtirish:** `runAll` 4 kombinatsiyani bir zumda yozadi — PDF da har birini qo'lda o'lchash talab qilinadi (talaba tajribasi kamayadi, lekin xato emas).

## 5. Talaba uchun namunalar

**Namuna 1 — VA rostlik jadvali (PDF 1-jadval):**
- `Amal → VA`; A va B tumblerlarni 0/0 → "Barcha kombinatsiyalar".
- Kutilgan jadval: 00→0, 01→0, 10→0, 11→1; har qatorda Holat "Yaxshi".
- Trenajor panelida simlar yashil (1) / kulrang (0), lamp faqat 11 da yonadi.

**Namuna 2 — XYOKI (PDF 5-jadval):**
- `Amal → XYOKI`; kombinatsiyalar: 00→0, 01→1, 10→1, 11→0 — "aynan bitta kirish 1" da chiqish 1.

**Namuna 3 — Inkor qilish qonuni (PDF 13-jadval, a∧¬a=0):**
- `Qonun → Inkor qilish` → "Tekshirish" → "Bajarildi".
- Izoh: PDF da buni EMAS+VA kaskadi bilan qo'lda ulab isbotlash so'raladi; dasturda faqat tekshiruv — oraliq ulanish mashq emas (yuqoridagi cheklov).

## 6. Tekshirishlar

- `npx vitest run src/labs/logic-gates` — 8/8 test.
- `npx playwright test e2e/logic.spec.ts` — 6/6 (5 gate jadvali + trenajor paneli).
- i18n: `logic.*` kalitlar × 3 til — identik.
- PDF rasmlari (trenajor sxemasi, shartli belgilar) — **vizual tekshirilmadi**; formula belgilarining yo'qolishi vizual tasdiqlanmagan.
- **Dastur xatosi yo'q** → tuzatish/test qo'shilmadi.
