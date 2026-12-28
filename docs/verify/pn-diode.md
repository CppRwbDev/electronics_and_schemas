# Verify: 3,4-L Yarim o'tkazgichli diod (`pn-diode`)

Manba: `mavzular_Bo_yicha_pdflar/3,4-L.Yarimo'tkazgichli diod.pdf` (5 sahifa).
Tekshiruv sanasi: 2026-12-28, branch `tekshiruv`.
Yangilangan: 2026-12-28 — tasdiqlangan parametr/terminal-kuchlanish o'zgarishlari.

## 0. PDF ni o'qish usuli va cheklovlar

- Matn `pdftotext -layout` bilan olindi. 38–43 rasmlar (p-n o'tish sxemalari, VAX, o'lchash sxemasi, ossillograf sxemasi) matn qatlami sifatida yo'q — **vizual tekshirilmadi** (model rasm ko'ra olmaydi).
- **PDF da tayyor o'lchov jadvali YO'Q:** 13-jadval (to'g'ri VAX) va 14-jadval (teskari VAX) talaba to'ldirishi uchun bo'sh. Shuning uchun §2 da qatorma-qator solishtirish yo'q — o'rniga sifat tekshiruvi (§2).
- Diod modeli: Shockley `I = Is·(exp(U/(n·Vt)) − 1)` + ketma-ket `Rs`. `Is/n/Rs` — **taxminlar** (datasheet ga nisbatan moslashtirilgan, lekin haligacha taxmin):
  - **1N4007 (Si): Is=5 nA, n=1.9, Rs=0.1 Ω**
  - **1N34A (Ge): Is=1 µA, n=1.4, Rs=10 Ω**
- `seriesResistanceOhm` endi `solveSeriesDiode` ichida haqiqiy ketma-ket qarshilik sifatida ishlatiladi (avval e'lon qilingan, lekin e'tiborsiz qolgan edi).
- **Kuchlanish semantikasi:** `pnOperatingPoint.diodeVoltage`, o'lchov jadvali, hisobot va VAX grafiklarining barchasi **terminal kuchlanish** `Vt = Vj + I·Rs` ni ko'rsatadi (klema bo'ylab o'lchanadigan qiymat). `rectificationCoefficient` esa junction kuchlanishi bo'yicha hisoblanadi (diode tenglamasining o'zgaruvchisi).

## 1. Moslik: maqsad, sxema, asboblar, tartib, formulalar

| PDF talabi | Dasturda | Holat |
|---|---|---|
| Maqsad: diod VAXini olish, p-n o'tish bilan tanishish | `pn.goal`: VAX, to'g'ri/teskari tok, R=U/I, to'g'rilash K | mos |
| Diod tenglamasi `I = I0·(exp(eU/kT) − 1)` | `shockleyCurrent` — shu formula (`n·kT/e` ideality bilan) | mos |
| 1-mashq: to'g'ri VAX, turli diodlar, jadval 13 | `Measure` tugmasi forward o'lchovlarni history'ga yozadi; hisobotda "To'g'ri" jadvali (U, I, R=U/I); diod tanlovi Si/Ge | mos |
| 2-mashq: teskari VAX, jadval 14, R=U/I va to'g'rilash K | Teskari ulash (`A→OUT, K→IN`) alohida jadval; `dynamicResistance = |U/I|`; `rectificationCoefficient` `compareU` bo'yicha | mos (cheklovlar §2 da) |
| Kerakli asboblar: diodlar, manba, voltmetr, milliampermetr, reostat, kalit, simlar, ossillograf, pasaytiruvchi transformator/tovush generatori, qarshilik | Manba+reostat+diode stend; o'qishlar raqamli; **ossillograf va AC generator YO'Q** | 3-mashq qisman yo'q |
| Ogohlantirish: tok chegarasi | `PN_MAX_CURRENT_A = 0.2 A` → `pn-overcurrent` badge + `pn.warn.overcurrent` | mos |
| Ulanmagan holatda '—' | open/short'da natijalar '—' | mos |

**Bosqichlar:** PDF ning 3 mashg'i UI da alohida qadamlar sifatida yo'q — bitta `pn.instructions` qatori + erkin stend (README dagi umumiy kamchilikka qo'shildi).

**3-mashq (ossillografda X–Y VAX) UI'da YO'Q:** `PnDiodeLab` da na ossillograf, na AC manba/generator bor; faqat DC manba. `ce-amplifier` labida scope bor, lekin u boshqa plagin — laboratoriyalar bir-biridan import qilmaydi. Bu **talab qisman bajarilmagan** (dastur xatosi emas, yetishmayotgan mashq). README da muhim kamchilik sifatida belgilangan.

## 2. Sifat tekshiruvi (PDF jadvali yo'q — natijalar koddan)

### Model toklari: junction vs terminal (koddan)

Junction tok `shockleyCurrent` bilan; terminal tok `solveSeriesDiode`/`pnOperatingPoint` bilan:

| Diod | Ij @0.3 V | Ij @0.5 V | Ij @0.7 V | Ij @1.0 V | Terminal @1.0 V (sof diod) |
|---|---|---|---|---|---|
| 1N4007 (Si) | 2.24 µA | 132 µA | 7.73 mA | 3.47 A | I=0.75 A, Vt=1.00 V, Vj=0.925 V |
| 1N34A (Ge) | 3.98 mA | 999 mA | 251 A | ~10⁶ A | I=60.2 mA, Vt=1.00 V, Vj=0.398 V |

**Izoh:** Ge da junction kuchlanishida tok hali ham eksponensial katta (Shockley tenglamasining tabiati), lekin `Rs=10 Ω` terminalda chiziqli sohani vujudga keltiradi: masalan `Usrc=5 V, R=100 Ω` da Ge → I=42 mA, Vt=0.80 V; Si → I=42 mA, Vt=0.79 V. Ishchi nuqtalarda natijalar endi real diodlarga o'xshaydi.

### Datasheet bilan solishtirish

| Ko'rsatkich | 1N4007 datasheet (MCC tipik) | Si model | 1N34A datasheet (Central/GE tipik) | Ge model |
|---|---|---|---|---|
| VF @1 A | 1.0–1.1 V | ~1.0 V terminal | 1.0 V max @IF≥4 mA | ~0.35–0.45 V @4–10 mA |
| Teskari tok | 5 µA @1000 V | −5 nA (to'yinish) | 30 µA @10 V; 500 µA @50 V | −1 µA (to'yinish) |
| Max tok | 1 A avg | 200 mA ogohlantirish chegarasi | 50 mA (IO) | 200 mA ogohlantirish |

Xulosa: Si uchun VF va tok darajasi datasheet ga yaqin; Ge uchun terminal VF pastroq (datasheet "max" qiymati, tipik Ge VF 0.3–0.5 V), teskari toklar ikkala modelda ham realdan kichikroq — lekin hammasi **tasdiqlangan taxmin** (`model.assumption` UI da "(taxmin — datasheet bo'yicha)" deb ko'rsatiladi). Breakdown modelda yo'q (20 V doirasida yetib bo'lmaydi).

### Bo'sag'a kuchlanishi (forward, terminal Vt @ I ≈ 10 mA)

| Diod | Model Vt @10 mA | Tipik real | Baho |
|---|---|---|---|
| 1N4007 (Si) | ~0.72 V | 0.7–1.0 V | mos |
| 1N34A (Ge) | ~0.43 V | 0.3–0.5 V | mos |

Ge < Si — to'g'ri. Test `forward voltage at ~10 mA is lower for Ge` bilan qamrab olingan.

### Teskari tok

| Diod | Model I @20 V, R=1 kΩ | Izoh |
|---|---|---|
| 1N4007 (Si) | −0.005 µA (= −Is, 5 nA) | To'yinishda, kuchlanishga deyarli bog'liq emas |
| 1N34A (Ge) | −1.000 µA (= −Is, 1 µA) | xuddi shu |

- **Hisobot jadvali aniqligi:** `MeasurementTable` tokni har doim mA da `toFixed(4)` ko'rsatadi. Si teskari tok −5 nA → `-0.0000` mA — hisobotda teskari tok amalda ko'rinmaydi (jonli panel `formatAmpere` orqali `nA`/`µA` ko'rsatadi to'g'ri). README dagi kamchilik.
- Reverse terminal kuchlanish `Vt ≈ Vj + I·Rs` — teskari tokda I·Rs ≤ 10 µV, ya'ni Vt ≈ manba kuchlanishi; jadvalda `|U|` to'g'ri ko'rsatiladi.

### To'g'rilash koeffitsienti K = |I_to'g'ri| / |I_teskari|

`compareU` (0.1–1.0 V, **junction** kuchlanishi) bo'yicha:

| Diod | K @0.5 V | K @0.7 V |
|---|---|---|
| 1N4007 (Si) | ~2.6×10⁴ | ~1.5×10⁶ |
| 1N34A (Ge) | ~1.0×10⁶ | ~2.5×10⁸ |

K katta va U bilan ortadi — test `rectification coefficient is large and grows with U` bilan qamrab olingan. `compareU` terminal emas, junction kuchlanish — diod tenglamasining o'zgaruvchisi sifatida saqlandi (taxmin).

### VAX grafiklari

- Forward: endi **tok parametrli** nuqtalar — `Vt = Vj(I) + I·Rs`, I: 0→300 mA (PN_MAX·1.5). Rs=10 Ω Ge da chiziqli sohani ko'rsatadi (300 mA da Vt≈3.46 V); Si da Vt 0→0.91 V.
- Reverse: `x = vj + I·Rs` — teskari tokda Rs ta'siri ~µV, graf deyarli o'zgarmadi.

### AC (ossillograf) mashqi

**YO'Q** — batafsil §1 da. README da muhim kamchilik.

## 3. Engine o'zgarishining boshqa lablarga ta'siri

`solveSeriesDiode` qaytish turi `{current, diodeVoltage}` → `{current, junctionVoltage, terminalVoltage}` ga o'zgardi va `diode.seriesResistanceOhm` endi solve ichiga kiritildi. Foydalanuvchilar:

- **`pn-diode`** — maqsadli o'zgarish; barcha qiymatlar terminalga o'tdi.
- **`bjt-junctions`** — `JUNCTION_DIODE.seriesResistanceOhm = 0.2` endi hisobda. Ta'sir: ketma-ket zanjir 0.2 Ω ga oshadi → toklar ~0.1–0.5% kamayadi (5 mA da ~1 mV drop); `voltage` endi terminal (Vj + I·0.2 Ω, ≤4 mV @20 mA). Unit testlar (5/5) va e2e `bjt.spec.ts` (2/2) o'tdi — PDF jadvallariga (0.7 V/5 mA) mos.
- **`led`** — `solveSeriesDiode` dan foydalanmaydi (o'z bisection'i bor); `seriesResistanceOhm` led modelida yo'q → **ta'sirlanmaydi**.
- **Qolgan lablar** (wheatstone, vacuum-diode, ce-amplifier, lc-oscillation, logic-gates, bjt-characteristics) — `diode.ts` import qilmaydi → **ta'sirlanmaydi**.

## 4. Talaba uchun namunalar

**Namuna 1 — to'g'ri VAX (Si, 1-mashq):**
- Ulanish `A→IN, K→OUT`; reostat 1000 Ω; manba 0.6–1.0 V oralig'ida 0.05 V qadam.
- Har nuqtada "O'lchashni yozish" → hisobotda "To'g'ri" jadvali: U (diod **terminal** kuchlanishi), I, R=U/I.
- Kutilgan: ~0.7–0.8 V da tok keskin o'sadi (bo'sag'a); R=U/I to'yinishgacha katta, keyin kichrayadi.

**Namuna 2 — teskari VAX va K (1N34A, 2-mashq):**
- Ulanish `A→OUT, K→IN`; manba 5–20 V.
- Kutilgan: I ≈ −1 µA doimiy (to'yinish), `Teskari` jadvalida yoziladi; `Taqqoslash U = 0.5 V` da K katta.

**Namuna 3 — diod almashtirish:**
- `Si` ↔ `Ge` almashtirish; bir xil U/manba sharoitida Ge da bo'sag'a pastroq; hisobot har bir diod uchun alohida jadval (`m.model` bo'yicha filtr).

## 5. Tekshirishlar

- `npx vitest run` — 66/66 (shu jumladan pn-diode 8/8: yangi parametr, Ge@1V<100 mA, Si@10mA→0.65–0.75 V testlari bilan).
- `npx playwright test e2e/diode.spec.ts e2e/bjt.spec.ts` — 6/6.
- `npm run build` — toza.
- i18n: `pn.*` kalitlar × 3 til — identik (`model.assumption` taxmin yozuvi UI da ko'rsatiladi).
- PDF rasmlari 38–43 — **tekshirilmadi**.
- **Qayd etilgan kamchiliklar:** 3-mashq (AC/ossillograf) yo'q; teskari tok hisobot jadvalida mA/4kasr formatida ko'rinmaydi; bosqichlar yo'q; reverse breakdown modelda yo'q (20 V doirasida yetib bo'lmaydi); parametrlar datasheet ga nisbatan taxmin.
