# 1-L. Uitston ko'prigi — PDF va loyiha solishtiruvi

Sana: 2026-12-28  
Manba: `mavzular_Bo_yicha_pdflar/1-L. Uitston ko'prigi.pdf` (5 sahifa)  
Loyiha: `src/labs/wheatstone/model.ts`, `src/labs/wheatstone/WheatstoneLab.tsx`

Tekshiruv usuli: PDF matn qatlami (`pdftotext -layout/-raw`), sahifa koordinatalari (`pdftohtml -xml`), 300 dpi render + OCR (`pdftoppm` + `tesseract`) bilan sahifalar 1–5 ko'rib chiqildi. 1–4-jadvallar `buildWheatstoneModel` va `solveDcCircuit` orqali qayta hisoblandi; formulaga tayangan holda emas. Yashirin ±2% qiymatlar ishlatilmadi; `Rx = 10`, `100`, `1000 Ω` nominal qabul qilindi. 1–3-jadvallar uchun `U = 1 V`, kontakt `1–99 cm` da `0.1 cm` qadam bilan `|Ig|` minimallashtirildi; 4-jadval uchun `s1 = s2 = 50 cm`, `R` skanerlandi. Balans mezoni galvanometr toki `|Ig| <= limit` bo'lib, `limit` `R`, `Rx` va `U` sezgirligidan 1% nisbiy xato uchun hisoblanadi. Jadvaldagi `sim s1` / `sim Rx` qiymatlari `src/labs/wheatstone/model.test.ts` dagi `PDF wheatstone-check rows` testi bilan bir xil solver orqali olingan.

## 1. Jadvallar

`farq, % = (simulyator Rx − PDF Rx) / simulyator Rx * 100`. `simulyator s1` solver topgan balans kontakt holati (cm), `simulyator Rx` esa o'sha holatda `buildWheatstoneModel` qaytargan `measuredRx` (balansda `R*s1/s2`).

### 1–3-jadvallar: S1/S2 ni o'rnatish bilan nul balans

| Jadval | Rx, Ω | R, Ω | PDF s1, cm | sim s1, cm | PDF Rx, Ω | sim Rx, Ω | farq, % |
|---|---:|---:|---:|---:|---:|---:|---:|
| 1-jadval | 10 | 3.00 | 77.1 | 76.9 | 10.1 | 9.9870 | -1.13 |
| 1-jadval | 10 | 5.00 | 67.0 | 66.7 | 10.2 | 10.0150 | -1.85 |
| 1-jadval | 10 | 10.0 | 50.0 | 50.0 | 10.0 | 10.0000 | +0.00 |
| 1-jadval | 10 | 15.0 | 40.0 | 40.0 | 10.0 | 10.0000 | +0.00 |
| 1-jadval | 10 | 20.0 | 34.0 | 33.3 | 10.3 | 9.9850 | -3.15 |
| 1-jadval | 10 | 30.0 | 26.0 | 25.0 | 10.5 | 10.0000 | -5.00 |
| 2-jadval | 100 | 30.0 | 77.3 | 76.9 | 103 | 99.8701 | -3.13 |
| 2-jadval | 100 | 50.0 | 67.0 | 66.7 | 102 | 100.1502 | -1.85 |
| 2-jadval | 100 | 100 | 51.0 | 50.0 | 104 | 100.0000 | -4.00 |
| 2-jadval | 100 | 150 | 41.0 | 40.0 | 104 | 100.0000 | -4.00 |
| 2-jadval | 100 | 300 | 26.0 | 25.0 | 105 | 100.0000 | -5.00 |
| 3-jadval | 1000 | 300 | 77.0 | 76.9 | 1004 | 998.7013 | -0.53 |
| 3-jadval | 1000 | 500 | 66.7 | 66.7 | 1002 | 1001.5015 | -0.05 |
| 3-jadval | 1000 | 1000 | 50.0 | 50.0 | 1000 | 1000.0000 | +0.00 |
| 3-jadval | 1000 | 2000 | 33.2 | 33.3 | 994 | 998.5007 | +0.45 |
| 3-jadval | 1000 | 3000 | 24.8 | 25.0 | 989 | 1000.0000 | +1.10 |

\* 2-jadval `R=150` qatorida PDF `s2` ustuni `59.0` (s1+s2=100 bo'lishi kerak; `s1=41.0`, `s2=59.0`). Yuqoridagi `sim s1` ideal qiymat `100/(100+150)=40.0 cm`.

Tekshiruv: PDF oxirgi ustun `R*s1/s2` ga mos keladi. Masalan, `R=30`, `s1=26.0`, `s2=74.0` uchun `30*26/74 = 10.54 ≈ PDF 10.5`; `R=300`, `s1=26.0`, `s2=74.0` uchun `300*26/74 = 105.4 ≈ PDF 105`. Ya'ni jadvallar o'z ichida formulaga mos, lekin `s1` o'qishlari ideal balansdan chetga chiqqan.

### 4-jadval: qarshiliklar dekadasi bilan nul balans (`s1 = s2 = 50 cm`)

Bu usulda balansda `Rx = R`; PDF `Rx` nominal ±2% berilgan, `R` esa o'lchangan dekada qiymati.

| Jadval | Rx nominal, Ω | R (=Rx natija), Ω | PDF s1 | sim s1, cm | PDF Rx natija, Ω | sim Rx, Ω | farq, % |
|---|---:|---:|---|---:|---:|---:|---:|
| 4-jadval | 10 ±2% | 10.0 | 50 cm | 50.0 | 10.0 | 10.0000 | +0.00 |
| 4-jadval | 100 ±2% | 101 | 50 cm | 50.0 | 101 | 100.0000 | -1.00 |
| 4-jadval | 1000 ±2% | 996 | 50 cm | 50.0 | 996 | 1000.0000 | +0.40 |

Solver `s1 = s2 = 50 cm` da nominal `Rx` uchun balans `R` ni `10 / 100 / 1000 Ω` topdi; PDF dagi `R = 10.0 / 101 / 996` esa haqiqiy ±2% rezistorlar bilan o'lchangan natija. Ya'ni 4-jadvaldagi farq nominal tekshiruvda rezistor toleransini aks ettiradi.

## 2. Bandma-band moslik

| Band | PDF | Loyiha | Xulosa |
|---|---|---|---|
| Sxema/topologiya | 1 m simning uchlariga manba; `Rx` chap uch–yuqori tugun orasida; o'zgaruvchan `R` yuqori tugun–o'ng uch orasida; galvanometr yuqori tugun–siljuvchi kontakt orasida. | `ReferenceSchematic` va `buildWheatstoneModel` xuddi shu topologiyani tekshiradi (`sameSet` tekshiruvlari bilan). | Mos. Stend 2D, elementlar joyi tayyor, talaba klemmalarni sim bilan ulaydi — bu foydalanuvchi qarori. |
| Formula | `Rx = R * s1 / s2`; `s1=s2` bo'lsa `Rx=R`. | `candidateRx = rValue*s1/s2` (`model.ts`), `measuredRx` shu qiymat; balans esa `|Ig| <= limit` bo'yicha. | Mos. PDF 1-formula rasm sifatida joylashgan; OCR to'liq ajratmadi, lekin `docs/pdf-errata.md`, jadvallar va solver test formulani tasdiqlaydi. |
| U cheklovi | `U <= 2 V`; usul bo'yicha `U = 1 V`. | `MAX_SOURCE_VOLTAGE = 2`, xato `wheatstone.err.voltage`; UI `max=2`. | Cheklov mos. Default `sourceVoltage=1.5 V` PDF dagi `1 V` dan farq qiladi — ataylab UI default, cheklov emas. |
| I cheklovi | `250 mA` — qarshiliklar dekadasidan o'tuvchi tok. | `DECREE_MAX_CURRENT_A = 0.25`, tekshiruv `branchCurrents.r` (o'zgaruvchan R kolvari) uchun. | Mos, lekin loyihada bitta `R` input bor; PDFdagi to'rtta dekada qutisi soddalashtirilgan. |
| 1-usul (S1/S2) | `U=1 V`, kontakt `s1/s2` ni o'zgartirib `I=0`; `Rx, R, s1, s2` yoziladi. | Kontakt slider/drag `1–99 cm`, qadam `0.1 cm`; `R` input; `Balanslash va o'lchash`. | Mos. Balans mezoni `|Ig| <= limit`; `limit` `R`, `candidateRx`, `U` bo'yicha 1% nisbiy xato sezgirligidan hisoblanadi, ekranda `|Ig| ≤ ...` ko'rsatiladi. |
| 2-usul (dekada) | `s1=s2=50 cm`, `U=1 V`, `R` ni eng sezgir diapazonida `I=0` bo'lguncha tanlash; `Rx=R`. | `contactCm=50`, `R` input bilan xuddi shu mumkin; `Rx=R` formulasi `s1=s2` da to'g'ri. | Mos. Galvanometr sezgirlik diapazonlari UI da alohida modelmagan — tekshirilmadi; balans chegarasi `|Ig| <= limit` sifatida hisoblanadi. |
| Bosqichlar tartibi | Avval `Rx` o'rnatish, ulanish, `U=1 V`, balans, yozish; keyin boshqa `Rx`/`R`; so'ng 2-usul. | UI bunday qat'iy bosqich tartibini majburlamaydi; barcha parametrlar erkin o'zgartiriladi. | Asosan mos; qat'iy sarlavha bosqichlari yo'q — ataylab soddalashtirilgan interfeys. |
| Hisobot | Talaba jadvallarni qo'lda to'ldiradi. | Alohida report view: ism/guruh/sana/maqsad/sxema/≥3 o'lchov/o'rtacha Rx/xulosa; print orqali PDF. | Qo'shimcha imkoniyat — ataylab o'zgarish. |

## 3. Farqlarni tasniflash

### Dasturdagi xato

Tasdiqlangan dastur xatosi topilmadi. Tekshirilgan formula, topologiya, `U<=2 V` va `250 mA` (o'zgaruvchan R kolvari) cheklovlari PDF bilan mos.

E'tibor beriladigan, lekin xato deb bo'lmaydigan holatlar:

- `balanced` endi yashirin `Rx` ga qarab emas: `|Ig| <= analysis.galvanometerCurrentLimit`. Limit `R`, `candidateRx` va `U` atrofida ±1% `Rx` o'zgarishiga mos galvanometr toki sezgirligidan (`solveDcCircuit` finite-difference) hisoblanadi. `measuredRx` baribir `R*s1/s2`; `model.test.ts` qabul qilingan har qanday balans holatida xato `<=1%` ekanini tekshiradi.
- `R` uchun `NumberInput step=1`, lekin `type=number` input qo'lda `0.1` kabi qiymat qabul qiladi; model `rOhm` ni istalgan musbat qiymatda qabul qiladi. Ya'ni 0.1 Ω qadam bloklanmaydi.

### PDFdagi o'lchov xatosi

Asosiy farqlar PDF o'lchovlarida:

- 1- va 2-jadvallarda `s1` solver balansidan `0.2–1.0 cm` farq qiladi. Ayniqsa `R=30 Ω` (`Rx=10 Ω`) va `R=300 Ω` (`Rx=100 Ω`) qatorlarida `s1` ideal `25.0 cm` o'rniga `26.0 cm` yozilgan; bu `Rx` ni ~5% yuqori ko'rsatadi.
- PDF oxirgi ustun `R*s1/s2` formulaiga mos keladi, ya'ni jadvallar arifmetik jihatdan to'g'ri; farq `s1` o'qish/balanslash aniqligidan kelib chiqadi.
- 3-jadval (`1 kΩ`) farqlari `±1.1%` ichida — bu `Rx = 1000 ±2%` rezistor toleransi va o'qish xatosi bilan mos.
- 4-jadval `R = 10.0 / 101 / 996` qiymatlari `10/100/1000 ±2%` oralig'ida; bu o'lchov xatosidan ko'ra rezistor toleransining natijasi.

### Ataylab kiritilgan o'zgarishlar

- Noma'lum `Rx` lar nominaldan farqli yashirin haqiqiy qiymatga ega: `A=10*1.013`, `B=100*0.992`, `C=1000*1.019` (`RX_OPTIONS`). Bu tekshiruvda nominal `10/100/1000` ishlatildi.
- Balans mezoni `|Ig| <= limit` ga o'tkazildi; `limit` sxema sezgirligiga mos (`R`, `candidateRx`, `U`) va 1% nisbiy xato targetidan hisoblanadi. Galvanometr `µA` ko'rsatkich sifatida qoldi, ekranda `|Ig| ≤ ...` chegarasi ko'rsatiladi.
- Galvanometr ichki qarshiligi `100 Ω`, sim qarshiligi `10 Ω` (1 m uchun) — PDF da bu qiymatlar aniq berilmagan, model taxmini.
- Bitta `R` input (0.1 Ω gacha qo'lda kiritish mumkin), to'rtta dekada qutisi o'rniga.
- Hisobot ko'rinishi, kartochka nomlari, default `U=1.5 V` — foydalanuvchi qarorlari/asosiy prompt bo'yicha.

## 4. Tekshirilmaganlar

- Galvanometr `C.A 403` ning real ichki qarshiligi va sezgirlik diapazonlari PDF da aniq berilmagan; loyihada `100 Ω` taxmin. Real diapazon modelini tekshirish kerak.
- Simning haqiqiy qarshiligi PDF da berilmagan; loyihada `10 Ω` taxmin. `s1+s2=1 m` bo'lgani uchun ideal nisbatda sim qarshiligi bekor bo'ladi, lekin tok ko'rsatkichlariga ta'sir qiladi.
- PDF 1-formula faqat rasm; OCR matn qatlami uni to'liq ajratmadi. Kontekst, `docs/pdf-errata.md` va jadvallar `Rx=R*s1/s2` ni tasdiqlaydi, lekin formula rasmini piksel-piksel solishtirish alohida tekshiruv talab qiladi.
- `measuredRx` hali ham `R*s1/s2`; galvanometr `100 Ω`, sim `10 Ω` va `GMIN` grounding off-balance holatda ideal formuladan biroz farq qilishi mumkin. Balans nuqtasida `Ig ≈ 0` bo'lgani uchun o'lchov formula yo'lida qoladi; 1% aniqlik solver testida tekshirildi.
- 2-usulda "eng kichik diapazon" tanlash amaliyoti UI da aniq emulyatsiya qilinmagan.
