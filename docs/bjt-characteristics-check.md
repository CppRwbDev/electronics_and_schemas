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

- Virtual stend: MP42 (p-n-p) metall "shlyapa" korpusi (to'liq metall
  silindr; shisha faqat oyog'lar tagidagi izolyator bilag'uchlarida),
  2 ta manba (LCD setpoint), 2 ta ampermetr (Ib µA / Ic|Ie mA),
  2 ta voltmetr (Ube/Uce, Uek). UE'da emitter pastki shinaga, UK'da
  kollektor yuqori shinaga ulanadi — rejimlar vizual farq qiladi.
- **Pin joylashuvi shartli**: E/B/C tartibi (tagidan qaraganda
  chapdan o'ngga) bitta sovet radio справочникlar manbasiga asoslangan,
  MP42 datasheet'i topilmadi — UI'da "(pinlar joylashuvi shartli)"
  deb belgilangan (`bjtc.pinoutShartli`).
- Rejim: kirish (`Ib=f(Ube)`, Uce preset + Ube mV kiritish) yoki
  chiqish (`Ic=f(Uce)`, Ib µA preset + Uce V kiritish).
- β taxminiy sozlash (5–100, default 30).
- "O'lchash" har bir nuqtani jadvalga yozadi; natijalar jadvali
  (Ube, Uce, Ib, Ic, β=Ic/Ib); ogohlantirishlar: katta Ube/Uce/Ic.
- LineChart xarakteristika oilasini chizadi (`Uce=…V` / `Ib=…µA` seriyalari).
- Hisobot: kirish va chiqish o'lchov jadvallari + hisobot formasi.

## II-mashq (umumiy kollektor / emitter follower)

PDF bo'yicha: kirish `Ib=f(Ubk)` (`|Uek|` = 4/6/10 V oilalari), chiqish
`Ie=f(Uek)` (`Ib` = 150/200 µA oilalari).

- UK'da umumiy klemm — kollektor: kirish kuchlanishi `|U_BK| = |vbc|`,
  oilalar parametri `|U_EK| = |vce|` (p-n-p da modul; npn modelda
  `|Uek| = |Uce|`).
- Aktiv sohada `|vbc| = vce − vbe` → `vbe = Uek − Ubk`; `ccInputPoint`
  shu bog'lanishdan `vbe` ni topib `bjtCurrents` ga uzatadi. `Ubk`
  `Uek` ga yaqinlashganda `vbe→0` va tranzistor yopiladi (`warn.ubk`).
- Chiqish uchun `ccOutputPoint` CE dagi `solveUbeForIb` ni qayta
  ishlatadi (`|Uek|` = `|Uce|`); `Ie = Ib + Ic`.
- UI: 4 rejim (UE kirish/chiqish, UK kirish/chiqish), alohida o'lchov
  jadvallari, grafik seriyalari (`Uek=…V`, `Ib=…µA`) va hisobotda 4 jadval.
- `Ubk` preset tugmasi bosilganda `Uek` o'zgaradi va `Ubk` avtomatik
  `Uek−0.32 V` ga o'rnatiladi (MP42 Ge da `vbe≈0.3 V`, PDF jadvalidagi
  mA/mkA oralig'iga tushishi uchun).

## Farqlar / taxminlar

- **Barcha parametrlar taxmin** — MP42 datasheet yo'q, `β≈30` sozlanadigan
  taxmin. UI va hisobotda "Model taxminiy" deb belgilangan.
- p-n-p signallari modulida ko'rsatiladi; PDF jadvalida `Ek` manfiy
  yozilgan, biz `|Uce|` ishlatamiz.
- II-mashq (umumiy kollektor) implementatsiya qilindi: kirish
  `Ib=f(Ubk)`, chiqish `Ie=f(Uek)`; lekin standning aniq ulanishi
  PDFda faqat 6-rasm rasmlari sifatida — biz modul qiynamizda CE
  tenglamalarini qayta ishlatdik (`|Uek|=|Uce|`, `|Ubk|=|vbc|`).
- Chiqish jadvalida `Ib` ustuni **maqsadli** tok (`ibTarget`), `Ube` esa
  yechilgan qiymat — PDF standida `Ib` ampermetr bilan o'lchanadi, biz
  model bo'yicha aniq tenglaymiz (farq <1%).
- Tekshirilmagan: dinamika (`alpha(f)`, `beta(f)` chastotaga bog'liqlik)
  — PDFning 2-bo'limida nazariy, lekin laboratriya faqat statik rejimda.
- UK kirish oilalarida PDF `Ek=-4/-6/-10 V` deb yozgan; biz `|Uek|` ni
  `|Uce|` bilan bir xil deb oldik (emitter potentsiali noloada yaqin).
  Haqiqiy standda emitter yuklama qarshiligi bor — modelda yo'q.
