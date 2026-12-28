# Verify: 13,14-L Tranzistor (bjt-characteristics)

Manba: `mavzular_Bo_yicha_pdflar/13,14-L. Maydoni transiztor.pdf` (7 sahifa).
Tekshiruv sanasi: 2026-12-28, branch `tekshiruv`.

## 0. PDF ni o'qish usuli va cheklovlar

- Matn `pdftotext -layout` bilan olindi (7 sahifa).
- **Sarlavha/mavzu nomuvofiqligi:** PDF fayli va sarlavhasi "Maydoni tranzistor" (maydoniy/FET) deb turibdi, lekin **matn mazmuni bipolyar tranzistor** — "qo'sh qutbli tranzistorlar", n-p-n/p-n-p tuzilishi, emitter/baza/kollektor, α va β koeffitsientlari, UE/UK/UB ulanish sxemalari, MP42 p-n-p german transistor. Bu **PDF xatosi** (sarlavha); lab nomi `bjt-characteristics` mazmunga to'g'ri.
- Formulalar (1)–(5) matn qatlammida qisman o'qildi: `Ik = αIe + Ikо` (1), `Ik = Ie − Iδ` (1), `α = ∂Ik/∂Ie | Uk=const` (3), `β = ∂Ik/∂Ib | Uk=const` (4), `β = α/(1−α)` (5), `α ∈ 0.900–0.997`. Rasm sifatida chizilgan qismlari vizual tekshirilmadi.
- 3-, 4-, 5-, 6-rasmlar (konstruksiya, UB/UE/UK sxemalar, o'lchov stendi sxemasi) **vizual tekshirilmadi** — sxema mosligi matn va dastur dagi izohlardan baholandi.
- **PDF jadvallari bo'sh** — 1-jadval (Ib=20…200 µA → Ube, Ek=−4 V) va 2-jadval (Uk, Ik | Ib=100 µA) faqat sarlavha/satir ko'rinishida; qiymatlar talaba tomonidan to'ldiriladi. Shu sababli "PDF qiymati vs dastur qiymati" solishtiruvi o'rniga **dastur qiymatlari sifati va parametr taxminlari** tekshirildi — ochiq yoziladi.

## 1. Moslik: maqsad, sxema, asboblar, tartib, formulalar

| PDF talabi | Dasturda | Holat |
|---|---|---|
| Maqsad: MP42 p-n-p statik kirish/chiqish xarakteristikalari (UE va UK) | `bjtc.goal` — xuddi shu; 4 rejim: `ceInput`, `ceOutput`, `ccInput`, `ccOutput` | mos |
| UE sxema: B14 "umumiy emitter", Ek = −4/−6/−10 V | `ceInput`/`ceOutput`, Uce preset tugmalari 4/6/10 V (modulida) | mos |
| UK sxema: B14 "umumiy kollektor" | `ccInput`/`ccOutput`, Uek preset 4/6/10 V | mos |
| Jadval 1: Ib=20…200 µA → Ube (kirish, UE) | `ceInput`: Ube kiritiladi → Ib o'lchanadi va yoziladi (teskari yo'nalish, ekvivalent) | mos (o'lchov yo'nalishi teskari) |
| Jadval 2: Ik=f(−Ek) | Ib=100/150/200 µA | `ceOutput`: Ib preset 100/150/200 µA, Uce 2–12 V | mos |
| UK kirish: Ib=f(Ubk), Uek=−4/−6/−10 V | `ccInput`: Ubk mV da, Uek preset 4/6/10 V | mos |
| UK chiqish: Ie=f(Uek), Ib=150/200 µA | `ccOutput`: Ib preset 150/200 µA, Uek 2–12 V | mos |
| α va β hisoblash (UE va UK) | Jonli jadvalda `β = Ic/Ib` (UE) / `Ie/Ib−1` (UK) qatori | qisman — α alohida ko'rsatilmaydi |
| MP42 tranzistor, Ge p-n-p | `MP42` params: Is=3e-8 A, βF=30, βR=1, VAF=30 V; kan `p-n-p` deb yozilgan, qiymatlar modulida | mos (model taxmin) |
| Asboblar: voltmetr, mikroampermetr (Ib), milliampermetr (Ik) | `PanelMeter` I_B (µA) va I_C/I_E (mA) + LCD U_BE/U_BK, U_CE/U_EK | mos (mikroampermetr alohida emas, panelga birlashtirilgan) |
| B12 "statik rejim" kaliti, B14 mashq turi | `mode` Select — 4 rejim | mos (soddalashtirilgan) |
| Formulalar α, β, α=β/(1+β) | `bjtCurrents` (Ebers-Moll + Early) + `effectiveBeta` | mos (model doirasida) |

**Bosqichlar:** PDF ning 1-MASHQ 1–11 va 2-MASHQ 1–5 ketma-ketligi UI da alohida qadamlar sifatida yo'q — `bjtc.instructions` bitta matn qatori. README dagi umumiy kamchilikka `bjt-characteristics` qo'shildi.

**UI'da yo'q mashqlar:**
- **II mashq 5:** "UE va UK ulanishda tok bo'yicha kuchaytirish koeffitsientlarini hisobla" — β qiymati jonli ko'rsatiladi, lekin **α alohida ko'rsatilmaydi** va hisobotga kiritilmaydi (hisobotda faqat o'lchov jadvallari bor). Qisman.
- **Nazorat savol 3:** "Tranzistor ulanish sxemalarini chizing" — UE va UK sxemalari stendda bor, lekin **UB (umumiy baza) sxemasi yo'q** — faqat nazariya matnida tilga olingan, mashq sifatida berilmagan.
- Dinamik rejim (B12 "dinamik") — PDF o'zi "keyingi ishlarda o'rganiladi" deb kechiktirgan → kerak emas.
- 6-rasmdagi real stend (tumblerlar B1–B11, potensiometrlar) — virtual stendda preset tugmalar bilan almashtirilgan.

## 2. Qiymatlar — PDF vs dastur

**PDF jadvallari bo'sh** (talaba to'ldiradi) — har bir qator uchun "PDF qiymati" yo'q. Dastur qiymatlari `dump.tmp.test.ts` orqali `model.ts`/`bjtCurrents` dan olindi (formuladan emas, kod ishlatildi):

### 2.1 UE kirish: Ube @ Ib=20…200 µA (mV)

`solveUbeForIb(p, Ib, Uce)` — Uce=4/6/10 V uchun **bir xil** (Ib Uce ga deyarli bog'liq emas, chunki BC teskari yo'nalishda):

| Ib, µA | Uce=4 V | Uce=6 V | Uce=10 V |
|---|---|---|---|
| 20 | 256.1 | 256.1 | 256.1 |
| 40 | 274.0 | 274.0 | 274.0 |
| 60 | 284.4 | 284.4 | 284.4 |
| 80 | 291.9 | 291.9 | 291.9 |
| 100 | 297.6 | 297.6 | 297.6 |
| 120 | 302.4 | 302.4 | 302.4 |
| 140 | 306.3 | 306.3 | 306.3 |
| 160 | 309.8 | 309.8 | 309.8 |
| 180 | 312.8 | 312.8 | 312.8 |
| 200 | 315.6 | 315.6 | 315.6 |

- Farq %: n/a (PDF qiymati yo'q). **Sifat bahosi:** kirish xarakteristikalari Uce bo'yicha bir-biriga yaqin — PDF nazariyasi ham shuni aytadi ("barcha kirish xarakteristikalari bir-biriga nisbatan juda yaqin joylashgan"). Ge MP42 uchun Ube≈0.26–0.32 V real diapazon.

### 2.2 UE chiqish: Ic @ Ib=100 µA (mA)

`outputPoint(p, 100e-6, Uce)`:

| Uce, V | Ib, µA (actual) | Ube, mV | Ic, mA | β_eff |
|---|---|---|---|---|
| 0.5 | 100.0 | 298 | 3.05 | 30.5 |
| 1 | 100.0 | 298 | 3.10 | 31.0 |
| 2 | 100.0 | 298 | 3.20 | 32.0 |
| 3 | 100.0 | 298 | 3.30 | 33.0 |
| 4 | 100.0 | 298 | 3.40 | 34.0 |
| 5 | 100.0 | 298 | 3.50 | 35.0 |
| 6 | 100.0 | 298 | 3.60 | 36.0 |
| 8 | 100.0 | 298 | 3.80 | 38.0 |
| 10 | 100.0 | 298 | 4.00 | 40.0 |
| 12 | 100.0 | 298 | 4.20 | 42.0 |

- PDF ning Ik=f(−Ek) satrlarida Uce≈0.5–12 V oralig'i bor; dastur preset Ib=100/150/200 µA ni PDF bilan bir xil beradi.
- **Sifat:** saturatsiyaga yaqin past Uce da ham Ic>0 — model saturatsiya rejimini to'liq modellashtirmaydi (saturation voltage ~0.1–0.2 V, lekin bu diapazon cheklovda). β_eff Early effekt bilan 30→42 gacha o'sadi — βF=30 taxmini bilan mos.

### 2.3 UE chiqish: Ic @ Ib=150/200 µA

| Ib preset | Uce=4 V | Uce=6 V | Uce=10 V |
|---|---|---|---|
| 150 µA | 5.10 mA | 5.40 mA | 6.00 mA |
| 200 µA | 6.80 mA | 7.20 mA | 8.00 mA |

### 2.4 UK kirish: Ib=f(Ubk), Uek=4/6/10 V

`ccInputPoint` — ube=Uek−Ubk; o'sha ube da Ib bir xil (aktiv rejimda Ubk ning o'zi emas, ube muhim):

| ube, mV | Ubk @Uek=4 (V) | Ib, µA | Ic @Uek=4 (mA) | Ib @Uek=10 | Ic @Uek=10 |
|---|---|---|---|---|---|
| 200 | 3.80 | 2.3 | 0.08 | 2.3 | 0.09 |
| 300 | 3.70 | 109.6 | 3.73 | 109.6 | 4.38 |
| 350 | 3.65 | ~758 | ~26 | ~758 | ~30 |
| 400 | 3.60 | 5244.5 | 178.31 | 5244.5 | 209.78 |
| 500 | 3.50 | 250974 | 8533 | 250974 | 10039 |
| 600 | 3.40 | 1.2e7 | 4.1e5 | 1.2e7 | 4.8e5 |

- Steep exponential — kirish xarakteristikasi gorizontal deyarli vertikal; ube>0.4 da Ib mA–A ga sakrab ketadi (`bjtc.warn.ube` 0.75 V da ogohlantiradi). UK kirish Uek bo'ylab siljiydi (Ubk = Uek − ube) — PDF kutganidek.
- `ccInput` rejimida `min=ccInUek*1000−100` — Ubk Uek−0.1 V gacha ruxsat (ube≥0.1 V), ammo ube≤0.005 da tranzistor o'chadi (`ib=0`).

### 2.5 UK chiqish: Ie=f(Uek), Ib=150/200 µA

`ccOutputPoint`:

| Ib preset | Uek=0.5 V | Uek=4 V | Uek=6 V | Uek=10 V | Uek=12 V |
|---|---|---|---|---|---|
| 150 µA | 4.73 mA | 5.25 mA | 5.55 mA | 6.15 mA | 6.45 mA |
| 200 µA | 6.30 mA | 7.00 mA | 7.40 mA | 8.20 mA | 8.60 mA |

- Ie/Ib ≈ 31.5–43 → β_eff(UK) = Ie/Ib − 1 ≈ 30–42 — UE bilan bir xil β (kutilgan).

### 2.6 α va β

| Ko'rsatkich | PDF | Dastur (koddan) |
|---|---|---|
| α = Ic/Ie (aktiv) | 0.900–0.997 oralig'i | **0.9730** (konstant, VAF/βF dan) — oraliq ichida |
| β = Ic/Ib (UE) | β>>1, ge uchun tipik ~20–50 | **30.5→42** (Early bilan, Uce ga bog'liq); βF=30 taxmin |
| β_UE = Ie/Ib−1 (UK) | — | **30.5→42** — UE bilan bir xil |
| Jonli β ko'rsatkich | — | `betaShown` = Ic/Ib (UE) yoki Ie/Ib−1 (UK) |

**Eslatma:** `β = Ic/Ib` yozuvi UK rejimlarida ham turadi, lekin qiymati `Ie/Ib−1` — yorliq/UI'da nomuvofiqlik (kichik, past darajadagi kamchilik).

## 3. Alohida tekshiruvlar

- **Kirish xarakteristikalari (UE):** `inputPoint` → `bjtCurrents(ube, ube−uce)`. Ib Uce ga deyarli bog'liq emas (er≈0) — PDF nazariyasi "kirish xarakteristikalari bir-biriga yaqin" deydi → sifat mos. Chiziqli bo'lmagan (exp) — `bjtc.warn.ube` ishlaydi.
- **Chiqish xarakteristikalari (UE):** `outputPoint` — `solveUbeForIb` bisection (60 iteratsiya) orqali Ib ni preset ga tushiradi; test `|Ib−target|/target < 5%` 9 kombinatsiyada o'tadi. Ic Uce bilan Early koeffitsientida o'sadi (VAF=30 V) — gorizontal chiziqlar biroz qiyshiq, real BJT ga mos.
- **Kirish xarakteristikalari (UK):** `ccInputPoint` — vbe = uek − ubk; aktiv sohada Ib funksiya ube dan; Uek o'zgarishi Ubk o'qini siljitadi. ube≤0.005 da off → Ib=Ic=0 (to'g'ri).
- **Chiqish xarakteristikalari (UK):** `ccOutputPoint` — Ie = Ib + Ic; Ie/Ib−1 ≈ β — emitter follower dagi umumiy β natijasi bilan mos.
- **β hisobi:** `effectiveBeta(ib,ic)=ic/ib`; `betaShown` rejimga qarab Ic/Ib yoki Ie/Ib−1 — UK da yorliq `β = Ic/Ib` deb qolsa ham qiymat UK β (Ie/Ib−1).
- **Ish rejimlari:** PDF aktiv rejim + saturatsiya (Ukb>0 da Ie kamayadi — nazariya) — model faqat aktiv + off (ube<0.005) ni ajratadi; saturatsiya chegarasi `bjtc.warn.uce`/`ic>50mA` bilan qoplanadi. MP42 (Ge) Is=3e-8 — Ge ning katta Is (Si ga nisbatan ~10³ marta) ga mos taxmin.
- **p-n-p vs n-p-n:** model npn ekvivalentida hisoblab modulida ko'rsatadi — `bjtc.modelNote` da ochiq yozilgan; UI'da `p-n-p` belgisi bor.

## 4. Talaba uchun namunalar

**Namuna 1 — UE kirish xarakteristikasi (1-MASHQ 4–5):**
- Rejim "UE kirish", Uce=4 V; Ube ni 260→320 mV gacha 5 mV qadam bilan o'zgartirib har birida "O'lchash" — Ib 20→200 µA oralig'ida o'sadi; Uce=6/10 V da qaytarib jadval to'ldiriladi. Kutilgan: 3 ta Ube=f(Ib) chizig'i bir-biriga yaqin.

**Namuna 2 — UE chiqish xarakteristikasi (1-MASHQ 7–10):**
- Rejim "UE chiqish", Ib=100 µA; Uce=2→12 V da o'lchash → Ic≈3.2→4.2 mA (β_eff 32→42). Ib=150/200 µA preset lar bilan yana 2 chiziq. `Ic=f(Uce)` oilasi chiziladi.

**Namuna 3 — UK ikkala xarakteristika (2-MASHQ):**
- "UK kirish": Uek=4 V, Ubk=3.80→3.60 V (ube=0.20→0.40 V) — Ib 2 µA→5 mA sakraydi. "UK chiqish": Ib=150/200 µA, Uek=4→12 V — Ie≈5.3→8.6 mA. β_UE va β_UK ni jonli β qatoridan taqqoslash (ikkalasi ham ~30–42).

## 5. Farqlar tasnifi

- **Dastur xatosi:** yo'q (ishlatilgan chegaralar testdan o'tadi). Kichik nomuvofiqlik: UK rejimlarida β qatori yorlig'i `β = Ic/Ib` deb qoladi, lekin qiymat `Ie/Ib−1` — UI matni, past daraja.
- **PDF xatolari:** (a) sarlavha "Maydoni tranzistor" — mazmun bipolyar (p-n-p MP42); (b) α belgisi PDF da α≈0.9–0.997 deb yozilgan (dastur 0.973 — mos); (c) `β >> I` (I o'rniga 1 bo'lishi kerak) — matn qatlami xatosi; (d) "tranzistоr", "bаzа" kabi kirill/o'zbek aralash yozuvlar; (e) 5-rasm havolasi 4-rasmdan keyin "5-rаsm" deb keltirilgan.
- **Taxmin:** MP42 parametrlari (Is=3e-8, βF=30, βR=1, VAF=30) datasheet yo'qligi uchun tanlangan — `MP42_BETA_DEFAULT=30` β slider bilan sozlanadi (5–100), `bjtc.modelNote` da ochiq. Ebers-Moll sodda model — saturatsiya rejimi, harorat, dinamik parametrlar (f ga bog'liq α,β) yo'q. p-n-p modulida ko'rsatiladi.
- **Tekshirilmadi:** PDF rasmlari 1–6 (konstruksiya, sxemalar, stend) vizual tekshirilmadi; formulalar (1)–(5) qisman matn qatlami orqali.
- **Farq %:** jadvallar bo'sh — hisoblab bo'lmaydi; sifat ko'rsatkichlari (β oralig'i, α oralig'i, kirish xarakteristikalarning yaqinligi, Ie≈(β+1)Ib) hammasi kutilgan fizikaga mos.

## 6. Tekshirishlar

- `pnpm vitest run src/labs/bjt-characteristics/` — 13/13 test (input/output oilasi, Early effekt, β slider, UK to'rt rejim, seriya guruhlash).
- `npx playwright test e2e/bjtchar.spec.ts` — 2/2 (CE+CC o'lchovlar, β≈30, hisobot 4 jadval, stend ulanishi).
- Dastur qiymatlari `dump.tmp.test.ts` orqali olindi (kechici fayl, commit qilinmaydi).
- i18n: `bjtc.*` kalitlar uz/ru/en da bor.
- **Qayd etilgan bo'shliqlar:** bosqichma-bosqich topshiriqlar yo'q (README); α alohida ko'rsatilmaydi; UK da β yorlig'i nomuvofiq; UB sxemasi yo'q; PDF rasmlari vizual tekshirilmadi.
