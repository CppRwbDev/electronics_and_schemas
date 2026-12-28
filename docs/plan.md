# Implementation plan — Virtual elektronika laboratoriyasi

## 0. Maqsad

Universitetdagi "Elektronika va sxemalar" fanidagi 10 ta laboratoriya ishini brauzerda simulyatsiya qiluvchi statik veb-ilova yaratish. Backend yo'q; barcha hisob-kitob va simulyatsiya klient tomonida ishlaydi. Loyiha plagin arxitekturasida bo'ladi: har bir laboratoriya `src/labs/<lab-id>/` ichida mustaqil modul.

## 1. Manbalardan tushunganlar

`mavzular_Bo_yicha_pdflar/` ichida **9 ta PDF** bor; ular **10 ta laboratoriya ishini** qamrab oladi. Har bir fayl alohida:

- `1-L. Uitston ko'prigi.pdf` — **5 sahifa** — `wheatstone` — 1 m sim bo'ylab siljuvchi kontakt va o'zgaruvchan `R` bilan `Rx` ni nolinchi balans usulida o'lchash; `Rx = R*s1/s2`, `U <= 2 V`, `I <= 250 mA`.
  - Muhim sahifalar: **1** — nazariya + 1-formula; **2** — qurilma rasmi + jihozlar; **3** — elektr sxemasi + o'lchash tartibi; **4–5** — o'lchov jadvallari.
- `2-L. Vakumli diod.pdf` — **6 sahifa** — `vacuum-diode` — qizdirilgan katod/anodli lampada VAX; teskari zona, fazoviy zaryadlar bilan cheklangan `I ~ U^(3/2)` zona va to'yinish zonasi; 5.0/5.5/6.0 V qizdirish rejimlari.
  - Muhim sahifalar: **1–2** — nazariya, diod rasmi, VAX zonalari; **3** — Lengmyur-Chayld + ulanish; **4** — tajriba sxemasi; **5** — o'lchov jadvali; **6** — grafiklar.
- `3,4-L.Yarimo'tkazgichli diod.pdf` — **5 sahifa** — `pn-diode` — p-n o'tishning to'g'ri/teskari yo'nalishda VAX olinish, turli diodlarni solishtirish va AC signaldan ossillografda VAX ko'rish.
  - Muhim sahifalar: **1–2** — nazariya, formulalar, 38–41 rasmlar; **3** — jihozlar + 42-sxema; **4** — 13/14-jadvallar + 43-sxema; **5** — ossillograf + savollar.
- `5,6-L. Yorug'lik diodlari.pdf` — **10 sahifa** — `led` — p-n o'tish va nurlanish rekombinasiyasi nazariyasi; yashil, sariq, qizil va infraqizil LED VAX va bo'sag'a kuchlanishlari, tok `<= 30 mA`.
  - Muhim sahifalar: **1–7** — nazariya, formulalar, 1–6 rasmlar/jadvallar; **8** — jihozlar + tajriba sxemasi; **9** — LED VAX jadvali + grafik; **10** — bo'sag'a formulasi + savollar.
- `7,8-L. Erkin elektromagnit tebranishlar.pdf` — **2 sahifa** — `lc-oscillation` — so'nuvchi LC kontur; `gamma = R/(2L)`, `omega0 = 1/sqrt(LC)`, kondensator zarydlash-bo'shatish va maksimumlar orasidagi vaqt.
  - Muhim sahifalar: **1** — nazariya, formulalar, 1–2 rasmlar; **2** — jihozlar, o'lchov jadvali, `T = 2*pi*sqrt(LC)`, `LC = (Delta t / 2*pi)^2`, natijalar.
- `9,10-L. Diod tasnifnomasi.pdf` — **6 sahifa** — `bjt-junctions` — aslida NPN/PNP tranzistorlarning BE, BK va KE o'tishlarini diod kabi ulab tok-kuchlanish tavsifnomasini tekshirish; CE o'tishi alohida ko'rinadi.
  - Muhim sahifalar: **1–3** — nazariya, tranzistor rasmlari, kirish/chiqish qarshilik va `alpha` formulalari; **4** — jihozlar + 3-sxema + o'lchash tartibi; **5–6** — 1–6 jadvallar va natijalar.
- `11-L. Va,Yoki,Emas.pdf` — **6 sahifa** — `logic-gates` — mantiq trenajori orqali VA, YOKI, XYOKI, EMAS va VAEMAS elementlari; Bul algebrasining kommutativlik, idempotentlik, absorbsiya, inversiya va qo'sh inversiya qonunlari.
  - Muhim sahifalar: **1** — nazariya + trenajor rasmi; **2** — ulanish ko'rsatmalari; **3–4** — topshiriqlar va 1–10 jadvallar; **5–6** — 7–14 jadvallar va xulosalar.
- `12-L. Tranzistorli kuchaytirgich.pdf` — **8 sahifa** — `ce-amplifier` — umumiy emitterli kuchaytirgich; ishchi nuqta, `U_BE ~ 0.57 V`, `U_CE ~ 4.5 V`, kirish/chiqish sinus va emitter kondensatori bilan/holda `K_u ~ 10.5 / 144`.
  - Muhim sahifalar: **1–4** — nazariya, 1–2 rasmlar/sxemalar, kuchaytirish formulalari; **5** — jihozlar + 2-sxema; **6–8** — o'lchash, 3–6 ossillogrammalar, natijalar.
- `13,14-L. Maydoni transiztor.pdf` — **7 sahifa** — `bjt-characteristics` — aslida bipolyar tranzistor statik kirish/chiqish xarakteristikalari; UB/UE/UK ulanishlari, `alpha`, `beta`, `I_C = f(U_CE)` va `I_B = f(U_BE)` oilalari.
  - Muhim sahifalar: **1–5** — nazariya, 1–5 rasmlar, `alpha`/`beta` formulalari; **6–7** — ES-4 stand sxemasi, 1–2 jadvallar, topshiriqlar.

Barcha sahifalar avval matn sifatida, so'ngra 200–300 dpi render + OCR orqali rasm sifatida ham tekshirildi; sxema, formula va jadval sahifalari alohida belgilab olindi.

## 2. Texnologik stack

- TypeScript (`strict`)
- React + Vite
- SVG asosidagi sxema va grafiklar
- Vitest — engine/model unit testlari
- Playwright — asosiy foydalanuvchi ssenariylari
- pnpm — paket menejeri
- Backend yo'q. `localStorage` ortidagi `LabStorage` interfeysi keyingi backend bosqichiga tayyor bo'ladi.
- Mikroservis yo'q.

## 3. Papka strukturasi

```text
Electonika_va_sxemalar/
  mavzular_Bo_yicha_pdflar/     # faqat o'qish, .gitignore ga qo'shiladi
  docs/
    MASTER_PROMPT.md
    plan.md
    pdf-errata.md
  src/
    core/                       # React'ga bog'liq UI primitives
      schematic/                # SVG sxema muharriri/stand renderer
      instruments/              # power supply, multimeter, oscilloscope, generator
      data/                     # table, chart, report, storage, noise, i18n
    engines/                    # sof TypeScript, React'siz
      circuit/                  # DC nodal solver, oddiy transient solver
      logic/                    # gate evaluator, truth tables
      physics/                  # diode/BJT/LC/vacuum modellari
    labs/
      wheatstone/
      vacuum-diode/
      pn-diode/
      led/
      lc-oscillation/
      bjt-junctions/
      logic-gates/
      ce-amplifier/
      bjt-characteristics/
  tests/                        # Playwright smoke tests
```

## 4. Plagin interfeysi

`core` laboratoriya nomlarini bilmaydi. `src/labs/index.ts` manifestlarni `import.meta.glob` yoki statik ro'yxat orqali yig'adi. Har bir laboratoriya quyidagi kontraktni eksport qiladi:

```ts
export interface LabManifest {
  id: string;                    // 'wheatstone', 'pn-diode', ...
  order: number;
  category: 'dc' | 'semiconductor' | 'logic' | 'oscillation' | 'amplifier';
  pdfFile: string;               // faqat hujjat yo'li, PDF kontenti public emas
  titleKey: string;
  descriptionKey: string;
  component: ComponentType<LabPageProps>;
}

export interface LabPageProps {
  locale: 'uz' | 'ru' | 'en';
  t: TFunction;
  noise: NoiseSettings;
  storage: LabStorage;
  report: ReportApi;
}
```

Qo'shimcha tavsiya:

```ts
export interface LabStorage {
  get<T>(key: string): T | undefined;
  set(key: string, value: unknown): void;
  remove(key: string): void;
}

export interface NoiseSettings {
  enabled: boolean;
  relativeAmplitude: number;     // default ~0.5-1%
  seed?: number;                 // testlarda o'chiriladi
}
```

Har bir `labs/<id>/` papkasi:

```text
manifest.ts       # id, title, order, component export
model.ts          # sof parametrlar/model entrypoint
ui.tsx            # virtual stend UI
schematic.tsx     # ixtiyoriy, agar lab maxsus sxema layoutiga ega bo'lsa
i18n/{uz,ru,en}.ts # lokalizatsiya
tests/*.test.ts   # model/unit testlar
```

`engines` React import qilmaydi. UI state lab ichida React state yoki kichik store bilan boshqariladi; `core` faqat umumiy asboblar, jadval, grafik, hisobot va i18n yordamchilarini beradi.

## 5. Core komponentlari

### 5.1 Sxema muharriri / virtual stend

- SVG renderer: rezistor, kondensator, g'altak, diode, transistor, kalit, generator, ampermetr, voltmetr.
- Faza 1 da to'liq erkin drag-and-drop sxema muharriri shart emas; avval "virtual stend" yondashuvi: lab o'z statik sxemasini SVG bilan chizadi, foydalanuvchi elementlarni almashtiradi, ulaydi va parametrlarni o'zgartiradi.
- Agar keyingi bosqichda erkin sxema kerak bo'lsa, `core/schematic` ni kengaytirish mumkin.

### 5.2 Asboblar

- DC power supply: 0–15 V (ba'zi lablarda 0–500 V simulated).
- Multimeter: DC V, DC mA, AC V.
- Function generator: sinus, chastota/amplituda sozlash.
- Oscilloscope: 2 kanal, AC/DC coupling, volt/div, time/div.
- Galvanometer/null detector.
- Resistance decade box.
- Switches/LED indicators for logic trainer.

### 5.3 Data/report/i18n

- Talaba jadvali: input cells, auto-computed cells, unit labels.
- Grafika: SVG line/scatter plot, log/linear axes.
- Hisobot: o'zbek/rus/ingliz matnlar, jadvallar, grafiklar va nazorat savollari javoblari; print-friendly HTML, brauzer `print` orqali PDF eksport.
- `localStorage` orqali lab state va hisobot draft'larini saqlash.

### 5.4 Noise

- Barcha o'lchovlarda kichik deterministik shovqin.
- `noise.enabled=false` test rejimida.
- Ogohlantirishlar: LED ortiqcha tok, vakum diod yuqori kuchlanish, LC kondensator razryadlanmagan holat, amplifier clipping.

## 6. Engine strategiyasi

- `engines/circuit`: avval sodda DC nodal analiz (chiziqli rezistorlar + ideal manbalar). Diode/BJT bo'lsa Newton-Raphson yoki sodda iterativ model.
- `engines/logic`: gate truth tables va Boolean expressions; 100% deterministik.
- `engines/physics`: vacuum diode, Shockley diode, LED, RLC transient, BJT Ebers-Moll/transport simplification.
- ngspice WebAssembly faqat yuqoridagi yechuvchi yetmasa va sababini yozib, tasdiqlangandan keyin qo'shiladi.

## 7. Laboratoriya bo'yicha model rejasi

### `wheatstone`

- Virtual 1 m lik sim gorizontal joylashadi. Manba simning ikkala uchiga ulanadi; `Rx` chap uchi bilan umumiy yuqori nuqta orasida, o'zgaruvchan `R` yuqori nuqta bilan o'ng uch orasida, galvanometr yuqori nuqta bilan siljuvchi kontakt orasida turadi.
- `s1` — kontaktning chap uchgacha bo'lgan kesimi, `s2` — kontaktning o'ng uchgacha bo'lgan kesimi; balansda `Rx = R*s1/s2`.
- Ikki usul: kontakt joyini o'zgartirib balanslash va `s = 50 cm` da `R` tanlash.
- Test qiymatlari: `10 Ω -> R ~ 10 Ω`, `100 Ω -> ~100 Ω`, `1 kΩ -> ~1 kΩ`; dekada usulida `101 Ω`, `996 Ω` kabi PDF qiymatlariga yaqin.
- Galvanometr ichki qarshiligi `100 Ω`; ko'rsatkich `µA` da.
- Noma'lum `Rx` nominal qiymatdan ±2% ichida yashirin haqiqiy qiymatga ega; testlarda aniq `rx` berish mumkin.
- Balans mezoni nisbiy xato bilan aniqlanadi: `|Rx_o'lchangan - Rx_haqiqiy| / Rx_haqiqiy <= 1%`; galvanometr `µA` da ko'rsatkich sifatida qoladi.
- Cheklovlar: `U <= 2 V`; `I <= 250 mA` cheklovi qarshiliklar dekadasi, ya'ni o'zgaruvchan `R` kolvari tokiga qo'llanadi.

### `vacuum-diode`

- Heater: 5.0 / 5.5 / 6.0 V.
- VAX uch sohatalik: teskari kichik tok, `I ~ U_A^(3/2)` fazoviy zaryadlar sohasi, to'yinish.
- Saturation current taxminan `0.058 / 0.29 / 1.15 mA`.
- Ogohlantirish: 500 V klassidagi kuchlanish, shisha lampa, issuerida ehtiyot.

### `pn-diode`

- Tasdiqlangan model: ikkita diod — bitta kremniy `1N4007` va bitta germaniy `1N34A`. Teskari tok `µA/nA` darajasida ko'rsatiladi; qiymatlar PDFda yo'q, shuning uchun model taxmin deb belgilanadi.
- Model: Shockley `I = Is*(exp(U/(n*Vt))-1)`, `Rs`, `Cj` (AC VAX uchun), breakdown; teskari zonada `Is` dan kelib chiqadigan kichik tok.
- Topshiriqlar: to'g'ri VAX, teskari VAX, turli diodlarni solishtirish, oscilloscope bilan dinamik VAX.

### `led`

- To'rtta LED: yashil, sariq, qizil, infraqizil.
- Bo'sag'a/turn-on taxminiy qiymatlar: `2.1 / 1.9 / 1.8 / 1.1 V`; tok `<= 30 mA`.
- VAX jadvalini PDFdagi namuna qiymatlarga yaqin keltirish; har bir LED uchun alohida `Is`, `n`, `Rs`.
- Ogohlantirish: teskari ulashda va 30 mA dan oshganda shikastlanish.

### `lc-oscillation`

- `C = 40 µF`, `L` virtual "high inductance coil".
- Model: `gamma = R/(2L)`, `omega0 = 1/sqrt(LC)`, damping bo'yicha tebranishlar.
- Amaliyot: kondensatorni zaryadlab, konturga ulash, maksimumlar orasidagi `Delta t` o'lchash.
- PDF `LC = 0.02 s^2` nazariya va `0.0172 s^2` tajriba farqini modelda tushuntirish yoki ko'rsatish.

### `bjt-junctions`

- `BD137` NPN va `BD138` PNP.
- BE va BK o'tishlarini diod kabi ulash; KE o'tishini alohida ko'rsatish.
- Model: ikkita p-n o'tish + ideal kirish `IB`; CE'da `IC ~ beta*IB` taxminiy yoki Ebers-Moll.
- Namuna: `U_BE ~ 0.7 V`, `I_B ~ 5 mA`; teskari `U = 2 V`, `I ~ 0`.

### `logic-gates`

- Trainer board: 8 kirish kalit, AND/OR/XOR/NOT/NAND elementlari, output LED.
- Topshiriqlar: har bir gate truth table, commutativity, idempotence, absorption, complement, double negation.
- Xatolar tuzatiladi: `EMAS` chiqishi `CHIQISH`ga ulanadi; `XYOKI` nomi ishlatiladi.

### `ce-amplifier`

- BD137 NPN, 9 V ta'minlash, bias divider, emitter resistor + bypass capacitor, input/output coupling capacitors.
- Ishchi nuqta: `U_BE ~ 0.57 V`, `U_CE ~ 4.5 V`.
- Signal: 1 kHz sinus; avval emitter kondensatorisiz `K_u ~ 10.5`, keyin kondensator bilan `K_u ~ 144`.
- Oscilloscope: kirish/chiqish, DC offset, clipping ogohlantirishlari.

### `bjt-characteristics`

- PDF ES-4 standida MP42 (germaniy, p-n-p) ko'rsatilgan. Boshlang'ich `beta ≈ 30`; `beta` sozlanadigan parametr bo'ladi. Bu qiymat PDFda aniq berilmaganligi uchun taxmin deb belgilanadi.
- Topshiriqlar: `I_B = f(U_BE)` oilasi (`U_CE = -4/-6/-10 V`), `I_C = f(U_CE)` oilasi (`I_B = 100/150/200 µA`), UB/UK farqlari.
- Model: MP42'ga yaqin Ge p-n-p taxmini, `alpha = beta/(beta+1)`, Early effektisiz yoki oddiy Early voltaji bilan; aniq SPICE parametri yo'q.

## 8. Ish bosqichlari

### Bosqich 1 (keyingi)

- Vite + React + TS skeleton.
- `core`: i18n, storage, noise, basic instruments, table/chart/report primitives.
- `engines/circuit`: sodda DC solver.
- `labs/wheatstone`: to'liq implementatsiya.
- Vitest + Playwright smoke.

### Bosqich 2

- `pn-diode`, `led`.

### Bosqich 3

- `vacuum-diode`, `bjt-junctions`, `logic-gates`.

### Bosqich 4

- `lc-oscillation`, `ce-amplifier`, `bjt-characteristics`.

## 9. Test strategiyasi

- Har bir engine/model uchun unit testlar.
- Har bir lab uchun kamida bir Playwright smoke test.
- Referens qiymatlar `MASTER_PROMPT.md` va `pdf-errata.md` dan olinadi.
- O'lchov modeli odatda ±5% ichida bo'lishi kerak; zero yaqin qiymatlar uchun absolyut xatolik.
- PDF o'lchovlari o'z-o'zidan notekis bo'lsa, farqni `docs/pdf-errata.md` yoki test comment'da tushuntiramiz, testni yashirmaymiz.

## 10. Foydalanuvchi qarorlari

- `pn-diode`: bitta kremniy `1N4007` va bitta germaniy `1N34A` diod modeli; teskari tok `µA/nA` da ko'rsatiladi. Qiymatlar taxmin.
- `bjt-characteristics`: PDFdagi MP42 (germaniy, p-n-p); boshlang'ich `beta ≈ 30`, sozlanadigan; qiymat taxmin.
- Stend: 2D, element joylari tayyor; talaba klemmalarni sim bilan o'zi ulaydi.
- Hisobot: brauzer `print` orqali PDF.
- Brending: oddiy neytral nom; universitet yoki LD Didactic logotipi/logosiz.
- `wheatstone` topologiyasi: manba 1 m simning ikki uchiga ulanadi; `Rx` chap uchi–yuqori nuqta orasida, o'zgaruvchan `R` yuqori nuqta–o'ng uch orasida, galvanometr yuqori nuqta–siljuvchi kontakt orasida; `Rx = R*s1/s2`, `s1` chap kesim, `s2` o'ng kesim.

Ochiq masala yo'q; keyingi bosqichlarda har bir lab uchun kerakli aniq ko'rsatkichlar PDF va test natijalaridan aniqlanadi.
