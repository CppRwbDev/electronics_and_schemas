# Verify: 2-L Vakuumli diod (`vacuum-diode`)

Manba: `mavzular_Bo_yicha_pdflar/2-L. Vakumli diod.pdf` (6 sahifa).
Tekshiruv sanasi: 2026-12-28, branch `tekshiruv`.

## 0. PDF ni o'qish usuli va cheklovlar

- Matn `pdftotext -layout` bilan olindi. 1–5 rasmlar (diod sxemasi, tipik VAX, o'lchash qurilmasi, VAX grafigi, L–C grafigi) matn qatlami sifatida yo'q — **vizual tekshirilmadi** (model rasm ko'ra olmaydi).
- **PDF xatolari** (`docs/pdf-errata.md` da allaqachon qayd etilgan): U3=6.0 V ustunining sarlavhasi `IA, A` bo'lsa-da qiymatlar mA (0.06–1.2); L–C qonuni `I ~ U^(3/2)` (matnda `IA3/2~UA` deb teskari yozilgan, to'g'risi `IA ~ UA^(3/2)`, ya'ni `IA^(2/3) ~ UA`).
- "amperemeter, AC, I<10 mA" — ehtimoliy PDF xatosi (VAX uchun DC bo'lishi kerak); dasturga ta'siri yo'q.

## 1. Moslik: maqsat, sxema, asboblar, tartib, formulalar

| PDF talabi | Dasturda | Holat |
|---|---|---|
| Maqsad: VAX ni 3 qizdirish kuchlanishida (5.0/5.5/6.0 V) o'lchash; hajmiy zaryad va to'yinish sohalarini ajratish; L–C qonunini tekshirish | `vac.goal` xuddi shu; `vac.region.*` uchta sohani (reverse/space-charge/saturation) ajratadi | mos |
| Qizdirish 5.0 V → Ua ni 0 dan oshirib IA yozish; 5.5 va 6.0 V da takrorlash | `Select` da 3 ta qiymat; `NumberInput` Ua 0–120 V; `Measure` tugmasi history'ga qo'shadi; grafik har bir qizdirish uchun alohida nuqtalar | mos (qadamlar yo'q — pastga qarang) |
| Anod/kATod ulanishi, ampermetr zanjirda, voltmetr 500 V chiqishda | Terminallar IN(+)/OUT(−)/A/K; `analyzeDutSocket` forward/reverse/open/short aniqlaydi; Ua manba LCD'sida, Ia natija panelida | mos (alohida ampermetr/voltmetr apparatlari o'rniga raqamli o'qishlar) |
| Teskari kuchlanishda anod toki ≈ 0 (katod termoemissiyasi to'xtaydi) | `ua <= 0 → I = 0`; reverse ulashda `led.warn.reverse` ogohlantirishi | mos (lekin Ua ko'rsatkichi 0 V ko'rsatadi — pastga qarang) |
| To'yinish toki qizdirish bilan ortadi (termoelektron emissiya) | `isatA`: 58 / 290 / 1150 µA | mos |
| L–C: `IA ~ UA^(3/2)` | `I = childA·U^1.5`, smooth-min bilan to'yinishga o'tadi | mos (parametrlar fit qilingan — `vac.modelAssumption` UI'da ochiq yozilgan) |
| Xavfsizlik: shisha lampa, 500 V, mexanik ta'sir yo'q | Virtual stend — real xavf yo'q; ogohlantirishlar open/short/reverse uchun bor | mos |

Farqlar / e'tirozlar:

- **Bosqichma-bosqich topshiriqlar yo'q:** PDF ning "Tajriba qurilmasi" (8 qadam) va "Tajribalarni o'tkazish" (3 qadam) ketma-ketligi UI da alohida ko'rsatilmagan; faqat bitta `vac.instructions` qatori bor. `MASTER_PROMPT.md` 4.3 bandiga ko'ra **talab qisman bajarilmagan** (dastur xatosi emas).
- **Qizdirish alohida zanjir emas:** PDF da qizdirish F3/F4 rozetkalari orqali alohida manbaga ulanadi; dasturda u `Select` parametri (5.0/5.5/6.0) — soddalashtirilgan model.
- **Reverse rejimda Ua ko'rsatkichi:** teskari ulashda `ua = 0` bo'lgani uchun natija panelida `Ua = 0.00 V` ko'rinadi, holda manba 20 V teskari qo'yilgan. `Ia = 0` va ogohlantirish to'g'ri; Ua ko'rsatkichining 0 bo'lishi **kichik nomuvofiqlik** (fizikada Ua = −20 V bo'lardi). Tuzatish UI ko'rsatkichiga ta'sir qiladi — hozircha qayd etildi.
- **"O'lchov notekisligi":** PDF jadvalida h=5.0 V ustuni to'yinishda 0.052→0.058 mA gacha sekin o'sadi (idealda yotiq bo'lishi kerak); model `isat` ga yaqinlashadi. Farq quyidagi jadvallarda.
- 1–5 rasmlar (diod kesimi, tipik VAX, qurilma, grafiklar) — **vizual tekshirilmadi**.

## 2. PDF jadvali — qatorma-qator solishtirish

Dastur qiymati `vacuumDiodeCurrent(ua, heater)` dan olindi (qo'lda formula emas). PDF U3 ustuni mA deb qabul qilindi (errata). Farq % = `(model − PDF)/PDF`.

### U1 = 5.0 V (model `isat`=58 µA, `childA`=2.2 µA/V^1.5)

| Ua, V | PDF IA, mA | Model IA, mA | Farq, % |
|---|---|---|---|
| 6 | 0.030 | 0.0282 | −5.9 |
| 10 | 0.045 | 0.0445 | −1.0 |
| 16 | 0.0515 | 0.0536 | +4.1 |
| 20 | 0.052 | 0.0556 | +7.0 |
| 26 | 0.053 | 0.0569 | +7.3 |
| 30 | 0.053 | 0.0573 | +8.1 |
| 36 | 0.054 | 0.0576 | +6.6 |
| 40 | 0.055 | 0.0577 | +4.9 |
| 46 | 0.055 | 0.0578 | +5.1 |
| 50 | 0.0555 | 0.0578 | +4.2 |
| 56 | 0.056 | 0.0579 | +3.4 |
| 60 | 0.056 | 0.0579 | +3.4 |
| 70 | 0.056 | 0.0579 | +3.5 |
| 80 | 0.057 | 0.0580 | +1.7 |
| 90 | 0.058 | 0.0580 | −0.0 |
| 100 | 0.058 | 0.0580 | −0.0 |
| 110 | 0.058 | 0.0580 | −0.0 |

### U2 = 5.5 V (model `isat`=290 µA, `childA`=4.0 µA/V^1.5)

| Ua, V | PDF IA, mA | Model IA, mA | Farq, % |
|---|---|---|---|
| 6 | 0.060 | 0.0576 | −4.0 |
| 10 | 0.115 | 0.1159 | +0.8 |
| 16 | 0.210 | 0.1919 | −8.6 |
| 20 | 0.220 | 0.2253 | +2.4 |
| 26 | 0.280 | 0.2544 | −9.1 |
| 30 | 0.280 | 0.2653 | −5.2 |
| 36 | 0.280 | 0.2749 | −1.8 |
| 40 | 0.290 | 0.2788 | −3.9 |
| 46 | 0.290 | 0.2825 | −2.6 |
| 50 | 0.290 | 0.2841 | −2.0 |
| 56 | 0.290 | 0.2858 | −1.5 |
| 60 | 0.290 | 0.2865 | −1.2 |
| 70 | 0.290 | 0.2878 | −0.8 |
| 80 | 0.290 | 0.2885 | −0.5 |
| 90 | 0.290 | 0.2890 | −0.4 |
| 100 | 0.290 | 0.2892 | −0.3 |
| 110 | 0.290 | 0.2894 | −0.2 |

### U3 = 6.0 V (model `isat`=1150 µA, `childA`=4.6 µA/V^1.5)

| Ua, V | PDF IA, mA | Model IA, mA | Farq, % |
|---|---|---|---|
| 6 | 0.060 | 0.0675 | +12.5 |
| 10 | 0.150 | 0.1443 | −3.8 |
| 16 | 0.290 | 0.2852 | −1.7 |
| 20 | 0.400 | 0.3874 | −3.2 |
| 26 | 0.555 | 0.5388 | −2.9 |
| 30 | 0.650 | 0.6316 | −2.8 |
| 36 | 0.760 | 0.7518 | −1.1 |
| 40 | 0.830 | 0.8180 | −1.4 |
| 46 | 0.940 | 0.8974 | −4.5 |
| 50 | 0.970 | 0.9390 | −3.2 |
| 56 | 1.120 | 0.9876 | −11.8 |
| 60 | 1.150 | 1.0128 | −11.9 |
| 70 | 1.150 | 1.0577 | −8.0 |
| 80 | 1.150 | 1.0856 | −5.6 |
| 90 | 1.150 | 1.1037 | −4.0 |
| 100 | 1.150 | 1.1157 | −3.0 |
| 110 | 1.200 | 1.1239 | −6.3 |

**Xulosa:** 51 qatordan 15 tasi ±5% dan oshadi (eng katta: h=6.0 V da Ua=56–60 V, −12%; h=5.0 V da Ua=20–36 V, +7–8%; h=6.0 V, Ua=6 V, +12.5%). Sabab — smooth-min `x/√(1+(x/Isat)²)` k Transition'ning "tiz cho'qqiga chiqqan" tizzasini (h=6 da 0.97→1.12→1.15) va h=5.0 dagi sekin o'suvchi pseudo-to'yinishni bir vaqtda taklif qila olmaydi; `isatA`/`childA` butun jadval bo'yicha fit qilingan. Bu **taxminiy model** cheklovi, dastur xatosi emas — parametrlarni yaxshilash `model.ts` o'zgarishini talab qiladi (tasdiqingiz kerak). Mavjud test ±15% chegarasida — `MASTER_PROMPT.md` ning "±5% odatda" talabidan kengroq; test chegarasini o'zgartirish ham sizning tasdig'ingizsiz qilinmaydi.

## 3. Talaba uchun namunalar

**Namuna 1 — to'yinish tokini o'lchash (U3=6.0 V):**
- Ulanish: `A→IN`, `K→OUT` (forward); qizdirish 6.0 V; Ua = 60 V.
- Kutilgan: `Ia ≈ 1.01 mA` (model), `Soha = To'yinish`, grafikda 6.0 V chizig'ining plateau qismida nuqta.

**Namuna 2 — hajmiy zaryad sohasida L–C tekshiruvi (U3=6.0 V):**
- Qizdirish 6.0 V; Ua = 10 V → model `Ia ≈ 0.144 mA`, `Soha = Hajmiy zaryad`; Ua = 20 V → `≈0.387 mA`, hali `Hajmiy zaryad`.
- Kutilgan: `Ia ∝ Ua^1.5` — 20/10=2 kuchlanishda tok ~2^1.5 = 2.83 marta o'sishi kerak; modelda 0.1443→0.3874 = 2.68× (to'yinishga yaqinlashish tufayli idealdan past). Diqqat: h=5.0 V da hatto Ua=10 V allaqachon `To'yinish` sohasida — L–C ko'rsatish uchun 6.0 V ni tanlash to'g'riroq.

**Namuna 3 — teskari ulash ogohlantirishi:**
- `A→OUT`, `K→IN` (reverse); Ua = 20 V.
- Kutilgan: `Ia = 0`, `Soha = Teskari`, sariq ogohlantirish; `Ua` ko'rsatkichi 0 V (ma'lum nomuvofiqlik — yuqoriga qarang).

## 4. Tekshirishlar

- `npx vitest run src/labs/vacuum-diode` — 4/4 test o'tdi; `e2e/vacuum.spec.ts` — 2/2 o'tdi.
- `npm run build` — toza (oldingi bosqichda tekshirilgan, o'zgarish yo'q).
- PDF rasmlari 1–5 — **tekshirilmadi**.
- **Dastur xatosi topilmadi** → tuzatish/test qo'shilmadi. Qayd etilgan nomuvofiqliklar: bosqichlar yo'qligi, reverse'da Ua=0 ko'rsatish, ±5% dan oshadigan ~15/51 qator (model fit cheklovi).
