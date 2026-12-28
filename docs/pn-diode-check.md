# p-n diod laboratoriyasi — PDF bilan solishtiruv

Manba: `mavzular_Bo_yicha_pdflar/3,4-L.Yarimo'tkazgichli diod.pdf` (5 sahifa).
Kod: `src/labs/pn-diode/model.ts`, `src/labs/pn-diode/PnDiodeLab.tsx`,
`src/engines/physics/diode.ts` (Shockley + ketma-ket rezistor solver).

## 1. PDF vs model

PDF faqat diod tenglamasini beradi: `I = I0*(exp(eU/kT) − 1)` va topshiriqlar:
to'g'ri VAX (jadval 13), teskari VAX (jadval 14), oscilloscope VAX, `R = U/I`
va to'g'rilash koeffitsienti `K = I_to'g'ri / I_teskar` bir xil |U| da.

- **To'g'ri VAX:** `vaxForwardPoints` Shockley bo'yicha 0–1.0 V oralig'ida
  mA da chiziladi; o'lchov nuqtalari jadvalga tushadi.
- **Teskari VAX:** `vaxReversePoints` −20…0 V, tok µA da; to'yinish `I → −Is`.
- **R = U/I:** `dynamicResistance` — har bir o'lchov qatorida `|U/I|`.
- **K:** `rectificationCoefficient(model, compareU)` — talaba belgilagan
  taqqoslash kuchlanishida `|I(+U)| / |I(−U)|`; model uchun `K ≈ exp(U/(n·Vt))`.

## 2. Parametrlar — ATAYLAB TAXMIN

PDFda aniq `I0`, `n`, `Rs` yo'q (real diod o'lchanadi). Foydalanuvchi qarori bilan:

| Diot | Is | n | Rs | Izoh |
|---|---|---|---|---|
| 1N4007 (Si) | 1 nA | 1.8 | 0.5 Ω | teskari tok nA darajasida |
| 1N34A (Ge) | 1 µA | 1.4 | 0.5 Ω | teskari tok µA darajasida, Vf pastroq |

Ikkala qiymat ham `model.assumption` sifatida UI da ko'rsatiladi
(`pn.assumption` i18n kaliti). Testlar (`model.test.ts`) bu taxminlar doirasida
fizikani tekshiradi: teskari to'yinish `−Is`, Ge Vf < Si Vf (~10 mA da),
VAX monoton, K katta va U bilan o'sadi.

## 3. Farqlar tasnifi

- **Dastur xatosi:** topilmadi — tenglama va solver (`solveSeriesDiode`)
  bir o'zgaruvchili monoton funksiya uchun bisection ishlatadi.
- **PDF o'lchov xatosi:** PDF jadvallari 13/14 tayyor o'lchov jadvali
  sifatida berilgan (real diodga xos); bizda diod ideal Shockley —
  real diodlardagi shovqin, junction sig'imi, breakdown va Rs ning
  tokka bog'liqligi modelga kirmagan.
- **Ataylab o'zgarishlar:** Is/n/Rs taxminlari; breakdown voltaj modellashtirilmagan
  (teskari VAX −20 V gacha saturatsiya); oscilloscope rejimi alohida UI emas —
  VAX grafiklari o'rniga o'tadi; reostat 1 Ω–10 kΩ.

## 4. Tekshirilmaganlar

- PDFdagi jadval 13/14 ning aniq sonli qiymatlari (real 1N4007/1N34A namunalari
  o'lchangan) — bizda yo'q, shuning uchun "mos keldi" deyib bo'lmaydi;
  faqat model xatti-harakati fizikaga mosligi testlangan.
- Oscilloscope orqali AC VAX olish topshirig'i — alohida rejim qilinmagan.
- Termal vaqtda (kT/e ≈ 25.85 mV) parametr sifatida belgilangan, lekin
  harorat o'zgarishi simulyatsiya qilinmaydi.
