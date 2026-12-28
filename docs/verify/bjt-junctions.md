# Verify: 9,10-L Tranzistorlarning diod xususiyatlari (`bjt-junctions`)

Manba: `mavzular_Bo_yicha_pdflar/9,10-L. Diod tasnifnomasi.pdf` (6 sahifa).
Tekshiruv sanasi: 2026-12-28, branch `tekshiruv`.

## 0. PDF ni o'qish usuli va cheklovlar

- Matn `pdftotext -layout` bilan olindi; 4-sahifa rasmini `pdftoppm`+`tesseract` bilan OCR qildim — 3-rasm (experimental qurilma) matn qatlami sifatida yo'q, **vizual tekshirilmadi**. 1-rasm (konstruksiya) va 2-rasm (UM/UE sxemalari) ham shunday.
- **PDF da tayyor o'lchov jadvali bor, lekin u sifatiy namunadir** — 6 ta jadval (NPN: 1=BE, 2=BK, 3=KE; PNP: 4=BE, 5=BK, 6=KE), har birida 2 qator: "bor" (0.7 V / 5 mA) va "yo'q" (2 V / 0 mA). Talaba to'ldiradigan bo'sh jadval yo'q.
- Nazariya bo'limida umumiy baza/emitter sxemalari, kirish/chiqish qarshilik, α≈1, tok bo'yicha kuchaytirish koeffitsienti bor — lekin buning uchun alohida mashq/jadval PDF da **yo'q** (ular boshqa laboratoriya mavzusi).
- **Nazorat savollari/hisobot bo'limi PDF da yo'q** — hujjat 6-jadval bilan tugaydi.

## 1. Moslik: maqsad, sxema, asboblar, tartib, formulalar

| PDF talabi | Dasturda | Holat |
|---|---|---|
| Maqsad: npn/pnp tranzistor o'tishlarining tok o'tkazish tavsifnomalari | `bjt.goal`: "Tranzistor o'tishlarini diod kabi tekshiring: BE, BK, KE (BD137 NPN, BD138 PNP)" | mos |
| BD137 npn + BD138 pnp | `BJT_MODELS`: bd137 npn, bd138 pnp | mos |
| 6 o'lchov: BE/BK/KE × to'g'ri/teskari × 2 tranzistor | `analyzeWiring` B/E/C + IN/OUT dan junction (BE/BK/KE) va baseRail aniqlaydi; `bjtBias` npn/pnp qutblanishini akslantiradi; `measure` history'ga yozadi; hisobotda `model`/`junction`/`bias`/`u`/`i`/`r` ustunlari | mos — barcha 6 holat mumkin |
| I=5 mA gacha ko'tarish, U ≤ 2 V | Manba 0–2 V (`max=2`, `bjt.voltageLimit`); reostat 10 Ω–10 kΩ; `bjtOperatingPoint` | mos |
| KE da 100 Ω seriya qarshilik | Reostat doim zanjirda (stand); KE 'block' da `BLOCK_CURRENT_A=1e-12` qaytaradi — reostat ta'siri mayda (I≈0) | mos (soddalashtirilgan) |
| Multimetrlar (3 dona) | Raqamli o'qishlar U/I/R | mos |
| Ta'minlash 0–12 V 3 A | Manba 0–2 V (PDF ning 2 V chekloviga mos) | mos (cheklangan) |
| Rezistor 1 kΩ 2 W | Reostat 10 Ω–10 kΩ | mos |
| Ogohlantirish | `overcurrent > 20 mA` badge; open/short/bias ogohlantirishlari; `bjt.blockNote` | mos |

**Bosqichlar:** PDF ning tartibi (BE → BK → KE → tranzistor almashtirish) UI da alohida qadamlar sifatida yo'q — bitta `bjt.instructions` qatori + erkin stend. README dagi umumiy kamchilikka qo'shildi.

**PDF mashqlaridan UI'da yo'q:** **yo'q** — PDF ning barcha 6 jadvali (4 ta bir xil NPN/PNP bo'limi) dasturda bajarish mumkin. Nazariy formulalar (kirish/chiqish R, α, kuchaytirish) uchun PDF mashq bermagan — ular `bjt-characteristics` labiga tegishli, bu PDF ning doirasidan tashqari.

## 2. PDF jadvali — qatorma-qator solishtirish

Dastur qiymatlari `bjtOperatingPoint` orqali (koddan, formula qo'lda emas). `JUNCTION_DIODE = {isA:1e-14, n:1, Rs:0.2 Ω}` — **taxminiy model** (PDF parametr bermaydi). Reostat 100 Ω.

| PDF qatori | PDF qiymati | Dastur qiymati | Farq | Baho |
|---|---|---|---|---|
| NPN BE bor (+B/−E) @I=5 mA | U=0.7 V, I=5 mA | U=0.6975 V, I=5.02 mA | U −0.36%, I +0.4% | mos |
| NPN BE yo'q (−B/+E) @U=2 V | U=2 V, I=0 mA | U=2.00 V, I=−0.01 pA | tok ~0 | mos (Is=1e-14 → ko'rinmas darajada kichik) |
| NPN BK bor / yo'q | 0.7 V/5 mA; 2 V/0 mA | 0.6975 V/5.02 mA; −0.01 pA | xuddi shu | mos — BE va BK bir xil junction model |
| NPN KE (+C/−E va −C/+E) @U=2 V | U=2 V, I=0 mA | U=2.00 V, I=1 pA | tok ~0 | mos |
| PNP BE/BK/KE (4–6-jadvallar) | 0.7 V/5 mA yoki 2 V/0 mA (qutblanish teskari) | bir xil qiymatlar (model qutblanishi `bjtBias` da) | 0% | mos |

**Izohlar:**
- Forward tok PDF dagi "I=5 mA gacha ko'tarish" nuqtasida 5.02 mA — `to'g'ri` yo'nalishda plateau yo'q, eksponensial o'sish; test `NPN BE/BK forward ~0.7 V at 5 mA` bilan qamrab olingan.
- Reverse tok −1e-14 A (Is) — `formatAmpere` "−0.01 pA" ko'rsatadi; hisobot jadvalida mA da `-0.0000`. PDF "0 mA" kutilgan — miqdor jihatidan farq yo'q, lekin **ko'rsatkich 0 emas** (junktion saturation). Real tranzistor teskari tok nA–µA darajasida bo'lardi — model Juda kichik (Is=1e-14 taxmini).
- KE 'block' — ikki diod orqa-orqa (back-to-back), modelda 1 pA doimiy; real KE da pA–nA leakage bo'lardi — sifatiy mos.
- `voltage` endi **terminal** kuchlanish (Vj + I·0.2 Ω) — 5 mA da +1 mV, farq sezilarsiz.

## 3. Talaba uchun namunalar

**Namuna 1 — NPN BE (1-jadval, "bor" qatori):**
- Ulanish `B→IN(+), E→OUT(−)`; reostat ~100 Ω; manba 0'dan sekin ko'tarish.
- I≈5 mA bo'lganda to'xtash (manba ~0.75–0.8 V) → kutilgan: U≈0.70 V, I≈5 mA — PDF 1-jadval bilan mos.
- "O'lchashni yozish" → hisobotda `BD137 / BE / To'g'ri` qatori.

**Namuna 2 — NPN BE teskari (1-jadval, "yo'q" qatori):**
- Simlarni almashtirish: `B→OUT(−), E→IN(+)`; manba 2 V.
- Kutilgan: tok ~0 (pA darajasi), U=2 V; ogohlantirish `Teskari` ko'rsatiladi.

**Namuna 3 — PNP BK (5-jadval):**
- Tranzistorni BD138 ga almashtirish; `B→OUT(−), C→IN(+)` — pnp da baza manfiy bo'lganda o'tkazadi.
- Kutilgan: U≈0.70 V @5 mA — PDF 5-jadval bilan mos; `Qutblanish: To'g'ri` ko'rsatiladi.

## 4. Tekshirishlar

- `npx vitest run src/labs/bjt-junctions` — 5/5 test (junction mapping, 0.7 V@5 mA, reverse≈0, PNP mirror, KE block).
- `npx playwright test e2e/bjt.spec.ts` — 2/2.
- `npm run build` — toza.
- i18n: `bjt.*` kalitlar × 3 til — identik.
- PDF rasmlari 1–3 (konstruksiya, sxemalar, experimental qurilma) — **vizual tekshirilmadi**.
- **Dastur xatosi topilmadi** → tuzatish/test qo'shilmadi.
- **Qayd etilgan cheklovlar:** bosqichlar yo'q (README); reverse/KE toklar ideal saturation qiymatlari (Is=1e-14, block=1 pA), real leakage dan kichik — taxminiy model; `analyzeWiring` aynan 2 pin talab qiladi (3-pin konfiguratsiyalar bu lab uchun kerak emas); PDF jihozlari (1kΩ, 3 multimetr, DIN panel) soddalashtirilgan stend bilan almashtirilgan.
