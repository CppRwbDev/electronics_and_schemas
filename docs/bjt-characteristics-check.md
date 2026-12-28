# BJT statik xarakteristikalari — PDF bilan solishtiruv

Manba: `mavzular_Bo_yicha_pdflar/13,14-L. Maydoni transiztor.pdf` (7 sahifa).
Kod: `src/engines/physics/bjt.ts`, `src/labs/bjt-characteristics/model.ts`,
`BjtCharacteristicsLab.tsx`.

## Model

- PDF: ES-4 stendda **MP42** (past chastotali, germaniy **p-n-p**) tranzistor,
  umumiy emitter ulanishi, `B12` kaliti "UVX" rejimi, signallar manfiy ishorali
  (`Ek = -4/-6/-10 V`, `Ib = 100/150/200 µA`).
- Kodda **n-p-n ekvivalent** model ishlatiladi va natijalar modulida
  (modulus) ko'rsatiladi — signallar reverse (p-n-p da `Ube/Uce` teskari
  ishorali). Faqat moslashtirish maqsadida.
- **Parametrlar taxmin** (datasheet yo'q): `Is=3e-8 A`, `βF=30`,
  `βR=1`, `VAF=30 V` (`MP42` const, `bjt.ts`). `β≈30` UI'da sozlanadigan
  taxmin sifatida belgilangan (`bjtc.beta`, `modelNote`).
- `Is` germaniyga xos darajada kattaroq (Si BD137 uchun `1e-13`, MP42 uchun
  `3e-8` — `Ube ≈ 0.2–0.3 V` oralig'iga tushadi, Ge tranzistorlarga xos).
- Kirish xarakteristikasi: `Ib=f(Ube)`; `Uce = 4/6/10 V` presetlari
  (PDFdagi `-4/-6/-10 V`).
- Chiqish xarakteristikasi: `Ic=f(Uce)`; `Ib = 100/150/200 µA` presetlari.
- Chiqish oilasi uchun har bir nuqtada `|Ube|` `solveUbeForIb`
  (bisection) bilan berilgan `Ib` ga moslab yechiladi.
- Early effekti orqali chiqish oilalari biroz qiyshayadi (PDFdagi real
  xarakteristikalar kabi).

## Model vs PDF

PDFda bu laboratoriya uchun **o'lchangan sonlar keltirilmagan** — faqat
metodik ko'rsatmalar (1-jadval: `Ib=20…200 µA` × `Ube`; 2-jadval:
`Ib=100/150/200 µA` × `Ik`) va nazorat savollari bor. Shuning uchun
raqamiy solishtirish yo'q; model `MP42` datasheet qiymatlariga emas,
`β≈30` taxminiga asoslanadi. `model.test.ts`:

- `β_eff = Ic/Ib` ≈ 30–45 oralig'ida (Early + reverse transport bilan
  ozginada o'zgaradi),
- kirish oilasi `Uce` oshganda yuqoriga siljiydi (Early effekti),
- chiqish oilasi `Uce` bo'yicha monoton o'sadi va qiyshayadi,
- `Ube` `Ib` bilan monoton o'sadi.

## UI

- Virtual stend: MP42 (p-n-p) sxemasi, `B12`/`B14` rejim ko'rsatkichi
  (faqat vizual).
- Rejim: kirish (`Ib=f(Ube)`, Uce preset + Ube mV kiritish) yoki
  chiqish (`Ic=f(Uce)`, Ib µA preset + Uce V kiritish).
- β taxminiy sozlash (5–100, default 30).
- "O'lchash" har bir nuqtani jadvalga yozadi; natijalar jadvali
  (Ube, Uce, Ib, Ic, β=Ic/Ib); ogohlantirishlar: katta Ube/Uce/Ic.
- LineChart xarakteristika oilasini chizadi (`Uce=…V` / `Ib=…µA` seriyalari).
- Hisobot: kirish va chiqish o'lchov jadvallari + hisobot formasi.

## Farqlar / taxminlar

- **Barcha parametrlar taxmin** — MP42 datasheet yo'q, `β≈30` sozlanadigan
  taxmin. UI va hisobotda "Model taxminiy" deb belgilangan.
- p-n-p signallari modulida ko'rsatiladi; PDF jadvalida `Ek` manfiy
  yozilgan, biz `|Uce|` ishlatamiz.
- II-mashq (umumiy kollektor, `Ib=f(Ubk)`, `Ie=f(Uek)`) hozircha
  implementatsiya qilinmagan — faqat umumiy emitter.
- Chiqish jadvalida `Ib` ustuni **maqsadli** tok (`ibTarget`), `Ube` esa
  yechilgan qiymat — PDF standida `Ib` ampermetr bilan o'lchanadi, biz
  model bo'yicha aniq tenglaymiz (farq <1%).
- Tekshirilmagan: dinamika (`alpha(f)`, `beta(f)` chastotaga bog'liqlik)
  — PDFning 2-bo'limida nazariy, lekin laboratriya faqat statik rejimda.
