# Verify: 3,4-L Yarim o'tkazgichli diod (`pn-diode`)

Manba: `mavzular_Bo_yicha_pdflar/3,4-L.Yarimo'tkazgichli diod.pdf` (5 sahifa).
Tekshiruv sanasi: 2026-12-28, branch `tekshiruv`.

## 0. PDF ni o'qish usuli va cheklovlar

- Matn `pdftotext -layout` bilan olindi. 38–43 rasmlar (p-n o'tish sxemalari, VAX, o'lchash sxemasi, ossillograf sxemasi) matn qatlami sifatida yo'q — **vizual tekshirilmadi** (model rasm ko'ra olmaydi).
- **PDF da tayyor o'lchov jadvali YO'Q:** 13-jadval (to'g'ri VAX) va 14-jadval (teskari VAX) talaba to'ldirishi uchun bo'sh. Shuning uchun §2 da qatorma-qator solishtirish yo'q — o'rniga sifat tekshiruvi (§2).
- Diod modeli: Shockley `I = Is·(exp(U/(n·Vt)) − 1)` + ketma-ket `Rs`. `Is/n/Rs` — **oldindan tasdiqlangan taxminlar** (1N4007 Si: Is=1 nA, n=1.8, Rs=0.5 Ω; 1N34A Ge: Is=1 µA, n=1.4, Rs=0.5 Ω) — `model.ts` ga tegilmadi.

## 1. Moslik: maqsad, sxema, asboblar, tartib, formulalar

| PDF talabi | Dasturda | Holat |
|---|---|---|
| Maqsad: diod VAXini olish, p-n o'tish bilan tanishish | `pn.goal`: VAX, to'g'ri/teskari tok, R=U/I, to'g'rilash K | mos (qisqa nazariya faqat goal+instructions darajasida) |
| Diod tenglamasi `I = I0·(exp(eU/kT) − 1)` | `shockleyCurrent` — shu formula (`n·kT/e` ideality bilan) | mos |
| 1-mashq: to'g'ri VAX, turli diodlar, jadval 13 | `Measure` tugmasi forward o'lchovlarni history'ga yozadi; hisobotda "To'g'ri" jadvali (U, I, R=U/I); diod tanlovi Si/Ge | mos |
| 2-mashq: teskari VAX, jadval 14, R=U/I va to'g'rilash K | Teskari ulash (`A→OUT, K→IN`) alohida jadval; `dynamicResistance = |U/I|`; `rectificationCoefficient` `compareU` bo'yicha | mos (cheklovlar §2 da) |
| Kerakli asboblar: diodlar, manba, voltmetr, milliampermetr, reostat, kalit, simlar, ossillograf, pasaytiruvchi transformator/tovush generatori, qarshilik | Manba+reostat+diode stend; o'qishlar raqamli; **ossillograf va AC generator YO'Q** | 3-mashq qisman yo'q |
| Ogohlantirish: tok chegarasi | `PN_MAX_CURRENT_A = 0.2 A` → `pn-overcurrent` badge + `pn.warn.overcurrent` | mos |
| Ulanmagan holatda '—' | open/short'da natijalar '—' | mos |

**Bosqichlar:** PDF ning 3 mashg'i UI da alohida qadamlar sifatida yo'q — bitta `pn.instructions` qatori + erkin stend (README dagi umumiy kamchilikka qo'shildi).

**3-mashq (ossillografda X–Y VAX) UI'da YO'Q:** `PnDiodeLab` da na ossillograf, na AC manba/generator bor; faqat DC manba. `ce-amplifier` labida scope bor, lekin u boshqa plagin — laboratoriyalar bir-biridan import qilmaydi. Bu **talab qisman bajarilmagan** (dastur xatosi emas, yetishmayotgan mashq).

## 2. Sifat tekshiruvi (PDF jadvali yo'q — natijalar koddan)

`pnOperatingPoint` / `shockleyCurrent` / `rectificationCoefficient` orqali:

### Bo'sag'a kuchlanishi (forward, I ≈ 10 mA)

| Diod | Model Vf @10 mA | Tipik real | Baho |
|---|---|---|---|
| 1N4007 (Si) | 0.748 V | 0.7–1.0 V | mos |
| 1N34A (Ge) | 0.333 V | 0.3–0.4 V | mos |

Ge < Si — to'g'ri (Ge bo'sag'asi pastroq). Test `forward voltage at ~10 mA is lower for Ge` bilan qamrab olingan.

### Teskari tok

| Diod | Model I @20 V, R=1 kΩ | Izoh |
|---|---|---|
| 1N4007 (Si) | −0.001 µA (= −Is, 1 nA) | To'yinishda, kuchlanishga deyarli bog'liq emas |
| 1N34A (Ge) | −1.000 µA (= −Is, 1 µA) | xuddi shu |

- Real 1N4007 teskari tok ~µA darajasida, 1N34A ~o'nlab µA — model `Is` taxminlari realdan kichikroq; lekin **parametrlar oldindan tasdiqlangan**, o'zgartirilmaydi. Sifat jihatdan "teskari tok to'yinishda va juda kichik" — to'g'ri.
- **Modelda teskari breakdown yo'q** (`I → −Is` doimiy). Manba 20 V bilan cheklangan, 1N34A breakdown (~50 V atrofida) ga yetib bo'lmaydi — UI doirasida e'tiborli emas.
- **Hisobot jadvali aniqligi:** `MeasurementTable` tokni har doim mA da `toFixed(4)` ko'rsatadi. Si teskari tok −1 nA → `-0.0000` mA — hisobotda teskari tok amalda ko'rinmaydi (jonli panel `formatAmpere` orqali `nA`/`µA` ko'rsatadi to'g'ri). PDF 14-jadval teskari VAX uchun — bu **kichik UI kamchiligi**, README ga qo'shildi.

### To'g'rilash koeffitsienti K = |I_to'g'ri| / |I_teskari|

`compareU` (0.1–1.0 V, diod klema kuchlanishi) bo'yicha:

| Diod | K @0.5 V | K @0.7 V |
|---|---|---|
| 1N4007 (Si) | 4.6×10⁴ | 3.4×10⁶ |
| 1N34A (Ge) | 1.0×10⁶ | 2.5×10⁸ |

K katta va U bilan ortadi — test `rectification coefficient is large and grows with U` bilan qamrab olingan. Ge K Si dan katta (Is katta → teskari tok kattaroq, lekin forward exponent n=1.4 kichik → nisbatan tez o'sadi) — sifat to'g'ri.

### AC (ossillograf) mashqi

**YO'Q** — batafsil §1 da.

## 3. Talaba uchun namunalar

**Namuna 1 — to'g'ri VAX (Si, 1-mashq):**
- Ulanish `A→IN, K→OUT`; reostat 1000 Ω; manba 0.6–1.0 V oralig'ida 0.05 V qadam.
- Har nuqtada "O'lchashni yozish" → hisobotda "To'g'ri" jadvali: U (diod klemasidagi), I, R=U/I.
- Kutilgan: ~0.7–0.8 V da tok keskin o'sadi (bo'sag'a); R=U/I to'yinishgacha katta, keyin kichrayadi.

**Namuna 2 — teskari VAX va K (1N34A, 2-mashq):**
- Ulanish `A→OUT, K→IN`; manba 5–20 V.
- Kutilgan: I ≈ −1 µA doimiy (to'yinish), `Teskari` jadvalida yoziladi; `Taqqoslash U = 0.5 V` da K ≈ 1×10⁶.

**Namuna 3 — diod almashtirish:**
- `Si` ↔ `Ge` almashtirish; bir xil U da Ge da tok kattaroq/bo'sag'a pastroq; hisobot har bir diod uchun alohida jadval (`m.model` bo'yicha filtr).

## 4. Tekshirishlar

- `npx vitest run src/labs/pn-diode` — 5/5 test; `e2e/diode.spec.ts` — 4/4 (pn qismi: ulanish, R=U/I, K, hisobot, overcurrent, sim-tozaligi).
- `npm run build` — toza.
- i18n: `pn.*` 34 kalit × 3 til (uz/ru/en) — identik.
- PDF rasmlari 38–43 — **tekshirilmadi**.
- **Dastur xatosi yo'q** → tuzatish/test qo'shilmadi. Qayd etilgan kamchiliklar: 3-mashq (AC/ossillograf) yo'q; teskari tok hisobot jadvalida mA/4kasr formatida ko'rinmaydi; bosqichlar yo'q; reverse breakdown modelda yo'q (20 V doirasida yetib bo'lmaydi).
