# Verify: 1-L Uitston ko'prigi (`wheatstone`)

Manba: `mavzular_Bo_yicha_pdflar/1-L. Uitston ko'prigi.pdf` (5 sahifa).
Tekshiruv sanasi: 2026-12-28, branch `tekshiruv`.
Eski `docs/wheatstone-check.md` ga ishonilmadi; barcha qiymatlar qayta olindi.

## 0. PDF ni o'qish usuli va cheklovlar

- Matn `pdftotext -layout` bilan olindi; 1- va 2-formula, 1-rasm (qurilma surati) va 2-rasm (zanjir sxemasi) matn qatlami/vektor sifatida ajralmaydi.
- Model rasmlarni ko'ra olmaydi (image input yo'q); formulani 600 dpi render + OCR bilan qisman o'qidim, sxema rasmlarini esa OCR qilib bo'lmadi → **rasm sifatidagi elementlar "tekshirilmadi"** deb belgilandi. Bunda jadvallardagi `calc` ustuni formulani indirectly tasdiqlaydi.
- 1-formula (nol balans sharti) vektor chizig'idan iborat, OCR qisman: `Rx·s2 = R·s1` ko'rinishiga mos. Barcha 16 jadval qatori `calc = R·s1/s2` ga aniq mos keladi (quyida tekshirildi), shuning uchun `Rx = R·s1/s2` qabul qilindi — `MASTER_PROMPT.md` dagi tayanch formula bilan ham mos.

## 1. Moslik: maqsad, sxema, asboblar, tartib, formulalar

| PDF talabi | Dasturda | Holat |
|---|---|---|
| Maqsad: qarshilikni nol metod bilan yuqori aniqlikda o'lchash | `wheatstone.goal`: "noma'lum Rx qarshiligini o'lchang" | mos |
| 1 m o' tkazgich sim + siljuvchi kontakt | `SlideWire` 260–740 px, kontakt sudraladi/raqam kiritiladi (1–99 cm) | mos |
| Galvanometr (C.A. 403) kontakt–yuqori nuqta orasida | `AnalogMeter` Ga–Tc / Gb–WC; 100 Ω qarshilik | mos (qarshilik taxminiy) |
| Manba U ≤ 2 V | `DcSource` max 2 V, `MAX_SOURCE_VOLTAGE` model tekshiruvi | mos |
| Dekada toki ≤ 250 mA | `err.decadeCurrent`, `DECREE_MAX_CURRENT_A = 0.25` | mos |
| Ulanish: sim uchlari Rx va R ga, galvanometr kontakt bilan Rx–R tutashma nuqtasiga | `correctWires()`: SP–WR, SN–WL, Rxa–WL, Rxb/Ra/Rb–Ta/Tb (yuqori shina), Ga–Tc, Gb–WC. MNA bilan to'liq zanjir yechiladi | mos (2-rasm vizual tekshirilmadi) |
| Usul 1: R tanlab, kontaktni s1/s2 bo'yicha siljitib balans | Kontakt 0.1 cm qadam bilan sudraladi/kiritiladi | mos |
| Usul 2: kontakt 50 cm, R ni tanlab balans | Kontakt 50 cm + R kiritiladi | mos |
| Hisobot jadvali: Rx, R, s1, s2, calc | Hisobotda s1, s2, R, o'lchangan Rx, haqiqiy Rx, xato % | mos (calc = o'lchangan Rx) |
| (2)-formula: s1=s2 da Rx=R | `measuredRx = R·s1/s2`; 50 cm da `= R` | mos |

Farqlar / e'tirozlar:

- **Asboblar ro'yxati:** PDF da 4 ta dekada qutisi (0–1k, 0–100, 0–10, 0–1 Ω) bor; dasturda bitta uzluksiz reostat (1 Ω–10 kΩ). R < 1 Ω ni kiritib bo'lmaydi (`NumberInput min=1`, model `rOhm<1` xato). PDF ning 0–1 Ω dekadasi uchun chekka holat — **taxminiy model**.
- **O'lchash rezistorlari:** PDF 10/100/1k 4W "o'lchash resistori" + alohida "10 Om" noma'lum Rx; dasturda 3 ta Rx variant (A/B/C) ±2% atrofida factor bilan — `rxActualForOption`: 10.13 / 99.20 / 1019 Ω. **Taxminiy model parametri** (PDF haqiqiy qiymat bermaydi).
- **Galvanometr qarshiligi** 100 Ω va **sim qarshiligi** 10 Ω/jami — PDF da ko'rsatilmagan, model taxmini. Balans nuqtasiga ta'siri yo'q (I=0 da sim qarshiligi tushib ketadi), faqat Ig kattaligi/chegara hisobiga kiradi.
- **Bosqichma-bosqich topshiriqlar yo'q:** PDF ning "Tajribalarni o'tkazish tartibi" 2 usuli UI da alohida qadamlar sifatida berilmagan; `wheatstone.method1/method2/s1Length/s2Length/checkWiring/status.ok` i18n kalitlari yozilgan, lekin `WheatstoneLab.tsx` da ishlatilmaydi (o'lik kalitlar). `MASTER_PROMPT.md` 4.3 bandiga ko'ra bu kamchilik — **dastur xatosi emas, lekin talab qisman bajarilmagan**.
- 2-rasm (zanjir sxemasi) va 1-rasm (qurilma) — rasm, vizual moslik **tekshirilmadi**.

## 2. PDF jadvallari — qatorma-qator solishtirish

Dastur qiymati `buildWheatstoneModel` orqali olindi (formulani qo'lda hisoblamadim): har bir qator uchun dastur o'z balans nuqtasini topdi (kontakt 0.1 cm qadam, ±3 cm atrofda `|Ig|` minimumi), `measuredRx` olindi. `U = 1 V`. `actual` — modeldagi haqiqiy Rx (`rxActualForOption`).

**Eslatma:** PDF ning `s1` qiymati o'z tajribasidagi haqiqiy Rx ga mos keladi; dasturdagi `actual` boshqa bo'lgani uchun PDF s1 da ko'pincha balans bo'lmaydi — bu xato emas, talaba kontaktni qayta sozlaydi. Farq % = `(dastur − PDF calc)/PDF calc`.

### 1-jadval (Rx ≈ 10 Ω, actual = 10.13 Ω)

| R, Ω | PDF s1/s2, cm | PDF calc, Ω | Dastur s1, cm | Dastur meas., Ω | Farq, % | Holat |
|---|---|---|---|---|---|---|
| 3.0 | 77.1 / 22.9 | 10.1 | 77.2 | 10.16 | +0.6 | taxminiy model |
| 5.0 | 67.0 / 33.0 | 10.2 | 67.0 | 10.15 | −0.5 | taxminiy model |
| 10.0 | 50.0 / 50.0 | 10.0 | 50.3 | 10.12 | +1.2 | taxminiy model |
| 15.0 | 40.0 / 60.0 | 10.0 | 40.3 | 10.13 | +1.3 | taxminiy model |
| 20.0 | 34.0 / 66.0 | 10.3 | 33.6 | 10.12 | −1.7 | taxminiy model |
| 30.0 | 26.0 / 74.0 | 10.5 | 25.2 | 10.11 | −3.7 | PDF o'lchov tarqalishi |

### 2-jadval (Rx ≈ 100 Ω, actual = 99.20 Ω)

| R, Ω | PDF s1/s2, cm | PDF calc, Ω | Dastur s1, cm | Dastur meas., Ω | Farq, % | Holat |
|---|---|---|---|---|---|---|
| 30.0 | 77.3 / 22.7 | 103 | 76.8 | 99.31 | −3.6 | PDF calc nominaldan +3% (tolerance tashqarisida) |
| 50.0 | 67.0 / 33.0 | 102 | 66.5 | 99.25 | −2.7 | xuddi shu |
| 100 | 51.0 / 49.0 | 104 | 49.8 | 99.20 | −4.6 | xuddi shu |
| 150 | 41.0 / 59.0 | 104 | 39.8 | 99.17 | −4.6 | xuddi shu |
| 300 | 26.0 / 74.0 | 105 | 24.8 | 98.94 | −5.8 | xuddi shu |

### 3-jadval (Rx ≈ 1 kΩ, actual = 1019 Ω)

| R, Ω | PDF s1/s2, cm | PDF calc, Ω | Dastur s1, cm | Dastur meas., Ω | Farq, % | Holat |
|---|---|---|---|---|---|---|
| 300 | 77.0 / 23.0 | 1004 | 77.3 | 1021.6 | +1.8 | taxminiy model (factor 1.019 = +1.9%) |
| 500 | 66.7 / 33.3 | 1002 | 67.1 | 1019.8 | +1.8 | xuddi shu |
| 1000 | 50.0 / 50.0 | 1000 | 50.5 | 1020.2 | +2.0 | xuddi shu |
| 2000 | 33.2 / 66.8 | 994 | 33.8 | 1021.2 | +2.7 | xuddi shu |
| 3000 | 24.8 / 75.2 | 989 | 25.4 | 1021.5 | +3.3 | xuddi shu |

### 4-jadval (dekada bilan balans, kontakt 50 cm)

| PDF Rx, Ω | PDF R, Ω | Dastur best R, Ω | Dastur meas., Ω | Farq vs PDF R, % | Holat |
|---|---|---|---|---|---|
| 10 +2% | 10.0 | 10.13 | 10.13 | +1.3 | taxminiy model |
| 100 +2% | 101 | 99.20 | 99.20 | −1.8 | taxminiy model |
| 1000 ±2% | 996 | 1019.00 | 1019.00 | +2.3 | taxminiy model |

**Xulosa:** dastur har bir holatda o'z `actual` Rx ga ≤1% aniqlikda balans topadi (mavjud `model.test.ts` dagi "PDF wheatstone-check rows" va "galvanometer-current balance" testlari bunga kafolat beradi). PDF bilan farq dastur xatosidan emas: PDF `calc` ustuni bir xil Rx uchun ±3–5% tarqaladi (1-jadvalda 10.0–10.5), 2-jadvalda esa calc qiymatlari nominal 100 Ω +2% tolerance dan tashqarida (+3…+5%) — bu PDF o'lchov xatolari yoki tolerans yozuvi xatosi. 3-jadvaldagi ~+2% siljish `rx-c` factor = 1.019 (chegara) dan kelib chiqadi — **taxminiy model parametri**, o'zgartirish faqat sizning tasdig'ingiz bilan.

## 3. Talaba uchun namunalar

**Namuna 1 — Usul 1 (kontaktni siljitish), o'rta holat:**
- Ulanish: `correctWires()` dagi 8 ta sim (SP–WR, SN–WL, Rxa–WL, Rxb–Ta, Ra–Tb, Rb–WR, Ga–Tc, Gb–WC).
- Rx = B (≈99.2 Ω), R = 50 Ω, U = 1 V.
- Kontaktni ≈66.5 cm ga qo'ying → galvanometr ≈0 → "Balanslash va o'lchash" → kutilgan: `O'lchangan Rx ≈ 99.2 Ω`, xato ≈0.8%.

**Namuna 2 — Usul 2 (R ni tanlash), 10 Ω:**
- Ulanish xuddi shu. Rx = A (≈10.13 Ω), kontakt 50 cm, U = 1 V.
- R ni ≈10.1 Ω ga qo'ying → balans → kutilgan: `O'lchangan Rx ≈ 10.1 Ω`.

**Namuna 3 — Keng nisbat, 1 kΩ:**
- Rx = C (≈1019 Ω), R = 300 Ω, U = 1 V.
- Kontaktni ≈77.3 cm ga qo'ying → kutilgan: `O'lchangan Rx ≈ 1021 Ω` (yoki R=3000, kontakt ≈25.4 cm).

## 4. Tekshirishlar

- `npx vitest run` — 10 fayl, 62 test, hammasi o'tdi.
- `npm run build` (`tsc --noEmit` + vite) — toza.
- `npx playwright test e2e/wheatstone.spec.ts` — 6/6 o'tdi.
- PDF rasmlari (1-rasm, 2-rasm, 1- va 2-formula): **tekshirilmadi** (model rasm ko'ra olmaydi; formula faqat OCR qisman).
- PDF jadvalidagi `s1/s2` qiymatlarining geom. to'g'riligi (s1+s2=100): barcha qatorlarda aniq 100.0 — OK.
- **Dastur xatosi topilmadi** → tuzatish va yangi test qo'shilmadi; mavjud testlar PDF qatorlarini allaqachon qamrab olgan.
