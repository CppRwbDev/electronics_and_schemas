# Tranzistorli kuchaytirgich — PDF bilan solishtiruv

Manba: `mavzular_Bo_yicha_pdflar/12-L. Tranzistorli kuchaytirgich.pdf` (8 sahifa).
Kod: `src/engines/physics/bjt.ts`, `src/labs/ce-amplifier/model.ts`, `CeAmplifierLab.tsx`.

## Model

- BD137 (Si NPN), soddalashtirilgan Ebers-Moll + birinchi tartibli Early effekt.
- **Parametrlar taxmin** (datasheet yo'q): `Is=1e-13 A`, `βF=100`, `βR=1`, `VAF=100 V`.
  `Is` shunday tanlanganki, ishchi nuqtada `U_BE ≈ 0.57 V` chiqadi (PDF bilan mos).
- Sxema: `Vcc=9 V`, `R1=10 kΩ`, `R2=1.15 kΩ` (o'zgaruvchan, ishchi nuqta),
  `Rc=10 kΩ`, `Re=850 Ω` (o'zgaruvchan), kirish/chiqish ulash kondensatorlari,
  `Ce` bypass. Aniq sxema PDFda faqat rasm (5-rasm) sifatida — qiymatlar
  PDF jihozlar ro'yxatidan va o'lchov nuqtalaridan tanlangan.
- Ishchi nuqta hisob-kitobi: 2×2 Newton (`solveCeOperatingPoint`).
- Kuchaytirish **modeldan hisoblanadi** (small-signal: gm, rπ, ro, Rth||Rin,
  generator 50 Ω, emitter degeneratsiyasi bypass holatiga qarab) — 10.5 va 144
  sonlari kodga yozilmagan.

## Model vs PDF

| Parametr | PDF | Model |
|---|---|---|
| U_BE | ≈0.57 V | 0.571 V |
| U_CE | ≈4.5 V | 4.53 V |
| I_C | ~0.4–0.5 mA (hisobiy) | 0.41 mA |
| Ku (Ce'siz) | ≈10.5 | 10.4 |
| Ku (Ce bilan) | ≈144 | 145.0 |

`model.test.ts` hammasini ±15% ichida tekshiradi.

## UI

- Virtual CE sxemasi (R1/R2 bias, C1, VT, Rc, Re+Ce, C2), Ce on/off.
- R2 va Re sozlash, kirish amplitudasi (mV ss), "Standart holat".
- Ossillograf: CH1 kirish (ko'k), CH2 chiqish (qizil, teskari faza,
  clipping'da qirqilgan).
- Natijalar: UBE, UCE, Ic, Ib, Ku (model), Ku (o'lchangan = Ua,ss/Ue,ss),
  Ua,ss; ogohlantirishlar: clipping, saturation (UCE<1 V), cutoff, katta signal.

## Farqlar / taxminlar

- **Sxema qiymatlari taxmin**: 5-rasmdagi aniq ulanish rasm bo'lib, matnda yo'q.
  `Rc=10 kΩ` tanlandi — `Rc=1 kΩ` bilan Ku≈144 ga yetib bo'lmaydi
  (Ic=4.5 mA da re≈5.7 Ω, gm·Rc≈29). `Re=850 Ω`, `R2=1.15 kΩ` — ideal
  qiymatlar; standda ikkalasi ham sozlanadi.
- **Ku taxminiy farq sababi**: model 145/10.4 vs PDF 144/10.5 — Early
  voltaji va generator/bias yuklanishi taxminiy, lekin ±%5 ichida.
- PDF "Ue,ss = 0.44 V" qiymati ehtimoliy xato (0.44 V kirish 10.5 gain bilan
  4.6 V chiqish beradi, lekin bunday signal tranzistorni to'yinish/sinchish
  zonasiga olib borardi); biz chiziqli model + clipping ogohlantirishi qo'llaymiz.
- Tekshirilmagan: 180° faza siljishi grafada ko'rsatilgan lekin alohida
  o'lchanmaydi; 3.4dagi to'liq o'lchov jadvallari PDFda keltirilmagan.
