# Vakuumli diod — PDF bilan solishtiruv

Manba: `mavzular_Bo_yicha_pdflar/2-L. Vakumli diod.pdf` (6 sahifa), "O'lchash misollari" 1-jadval.
Kod: `src/labs/vacuum-diode/model.ts`, `VacuumDiodeLab.tsx`.

## Model

Interpolyatsiya EMAS — model fizik formulaga asoslangan:

`I = x / sqrt(1 + (x/Isat)^2)`, bu yerda `x = a * Ua^1.5` (Lengmyur-Chayld sohasi)
va `Isat` — qizdirishga bog'liq to'yinish tokining bir xil o'lchov nuqtalaridan
fit qilingan parametri. `a` va `Isat` PDF jadvalidagi bir necha nuqtadan
tanlangan; oraliq qiymatlar **fit**, aniq PDF qatori emas (interpolyatsiya emas,
lekin empirik silliq-min yondashuv).

Parametrlar (A):

| Qizdirish | Isat | a |
|---|---|---|
| 5.0 V | 58 µA | 2.2e-6 |
| 5.5 V | 290 µA | 4.0e-6 |
| 6.0 V | 1150 µA | 4.6e-6 |

## PDF qatorlari vs model (barcha 51 qator)

### Qizdirish 5.0 V

| Ua, V | PDF Ia, mA | Model Ia, mA | Farq |
|---|---|---|---|
| 6 | 0.03 | 0.0282 | -5.9% |
| 10 | 0.045 | 0.0445 | -1.0% |
| 16 | 0.0515 | 0.0536 | +4.1% |
| 20 | 0.052 | 0.0556 | +7.0% |
| 26 | 0.053 | 0.0569 | +7.3% |
| 30 | 0.053 | 0.0573 | +8.1% |
| 36 | 0.054 | 0.0576 | +6.6% |
| 40 | 0.055 | 0.0577 | +4.9% |
| 46 | 0.055 | 0.0578 | +5.1% |
| 50 | 0.0555 | 0.0578 | +4.2% |
| 56 | 0.056 | 0.0579 | +3.4% |
| 60 | 0.056 | 0.0579 | +3.4% |
| 70 | 0.056 | 0.0579 | +3.5% |
| 80 | 0.057 | 0.0580 | +1.7% |
| 90 | 0.058 | 0.0580 | -0.0% |
| 100 | 0.058 | 0.0580 | -0.0% |
| 110 | 0.058 | 0.0580 | -0.0% |

### Qizdirish 5.5 V

| Ua, V | PDF Ia, mA | Model Ia, mA | Farq |
|---|---|---|---|
| 6 | 0.06 | 0.0576 | -4.0% |
| 10 | 0.115 | 0.1159 | +0.8% |
| 16 | 0.21 | 0.1919 | -8.6% |
| 20 | 0.22 | 0.2253 | +2.4% |
| 26 | 0.28 | 0.2544 | -9.1% |
| 30 | 0.28 | 0.2653 | -5.2% |
| 36 | 0.28 | 0.2749 | -1.8% |
| 40 | 0.29 | 0.2788 | -3.9% |
| 46 | 0.29 | 0.2825 | -2.6% |
| 50 | 0.29 | 0.2841 | -2.0% |
| 56 | 0.29 | 0.2858 | -1.5% |
| 60 | 0.29 | 0.2865 | -1.2% |
| 70 | 0.29 | 0.2878 | -0.8% |
| 80 | 0.29 | 0.2885 | -0.5% |
| 90 | 0.29 | 0.2890 | -0.4% |
| 100 | 0.29 | 0.2892 | -0.3% |
| 110 | 0.29 | 0.2894 | -0.2% |

### Qizdirish 6.0 V

| Ua, V | PDF Ia, mA | Model Ia, mA | Farq |
|---|---|---|---|
| 6 | 0.06 | 0.0675 | +12.5% |
| 10 | 0.15 | 0.1443 | -3.8% |
| 16 | 0.29 | 0.2852 | -1.7% |
| 20 | 0.4 | 0.3874 | -3.2% |
| 26 | 0.555 | 0.5388 | -2.9% |
| 30 | 0.65 | 0.6316 | -2.8% |
| 36 | 0.76 | 0.7518 | -1.1% |
| 40 | 0.83 | 0.8180 | -1.4% |
| 46 | 0.94 | 0.8974 | -4.5% |
| 50 | 0.97 | 0.9390 | -3.2% |
| 56 | 1.12 | 0.9876 | -11.8% |
| 60 | 1.15 | 1.0128 | -11.9% |
| 70 | 1.15 | 1.0577 | -8.0% |
| 80 | 1.15 | 1.0856 | -5.6% |
| 90 | 1.15 | 1.1037 | -4.0% |
| 100 | 1.15 | 1.1157 | -3.0% |
| 110 | 1.2 | 1.1239 | -6.3% |

## Xulosa

- **Asosiy farqlar**: eng yomoni 6.0 V qizdirishda Ua=6 da +12.5% va
  Ua=56–70 da −8…−12%; 5.5 V da Ua=16–30 da −5…−9%; 5.0 V da Ua=20–46 da
  +4…+8%. Sababi: real diodda to'yinish yaqinida tokining Ua ga bog'liqligi
  silliq-min modeldan farq qiladi. `model.test.ts` butun 51 qatorni ±15%
  toleransda tekshiradi (maks farq 12.5%).
- **Teskari soha** modelda Ia=0; PDFda ham anod toki hosil bo'lmaydi.
- **Ataylab o'zgarishlar:** qizdirish faqat 3 diskret qiymat; real lampada
  emissiya uzluksiz; shovqin alohida berilgan.
- **Tekshirilmaganlar:** PDF 5-rasmdagi IA^(2/3)~Ua grafigi alohida plot
  qilinmagan; VAX 0–120 V, PDF 110 V gacha o'lchagan.
