# Tranzistorli kuchaytirgich — PDF bilan solishtiruv

Manba: `mavzular_Bo_yicha_pdflar/12-L. Tranzistorli kuchaytirgich.pdf` (8 sahifa).
Kod: `src/engines/physics/bjt.ts`, `src/labs/ce-amplifier/model.ts`, `CeAmplifierLab.tsx`.

## Model

- BD137 (Si NPN), soddalashtirilgan Ebers-Moll + birinchi tartibli Early effekt.
- **Parametrlar taxmin** (datasheet yo'q): `Is=1e-13 A`, `βF=100`, `βR=1`, `VAF=100 V`.
  `Is` shunday tanlanganki, ishchi nuqtada `U_BE ≈ 0.57 V` chiqadi (PDF bilan mos).
- **Sxema PDF 5-rasmga mos**: `Vcc=+9 V`, `R1=47 kΩ` (doimiy),
  `R2=47 kΩ` o'zgaruvchan (ishchi nuqta), `Rc=10 kΩ`, `Re=1 kΩ`,
  `Re` ga parallel `Rv=10 kΩ` o'zgaruvchan + `Ce=470 µF` ketma-ket,
  kirishda `C1=47 µF`, chiqishda `C2=100 µF`, signal 1 kHz.
- Ishchi nuqta hisob-kitobi: 2×2 Newton (`solveCeOperatingPoint`).
  `R2` default = 5.9 kΩ — simmetrik chiqish (UCE≈Vcc/2) uchun;
  bu ishchi nuqta sozlash, kuchaytirish moslashtirish emas.
- **DC**: Ce tarmog'i ochiq → emitter qarshiligi faqat `Re=1 kΩ`.
- **AC (1 kHz)**: Ce≈qisqa (Xc≈0.34 Ω) → emitter qarshiligi `Re || Rv`;
  `Rv: 10k→0` bo'lganda `Re_ac: 909 Ω→0`.
- Kuchaytirish **modeldan hisoblanadi** (small-signal: gm, rπ, ro,
  Rth||Rin, generator 50 Ω, emitter degeneratsiyasi `Re_ac` ga bog'liq) —
  10.5 va 144 sonlari kodga yozilmagan.

## Model vs PDF

| Parametr | PDF | Model |
|---|---|---|
| U_BE | ≈0.57 V | 0.571 V |
| U_CE | ≈4.5 V | 4.50 V |
| I_C | ~0.4 mA | 0.41 mA |
| Ku (Rv=10k, ~bypass'siz) | ≈10.5 | 10.1 |
| Ku (Rv→0, to'liq bypass) | ≈144 | ~150 |

`model.test.ts` va e2e chegaralari PDF qiymatlaridan **±5%**: Ku(Rv=10k)
∈ 10.5·(0.95–1.05), Ku(Rv→0) ∈ 144·(0.95–1.05) —ikkalasi ham modeldan
hisoblangan, sonlar qattiq kiritilmagan.

## KU farqi sababi ( foydalanuvchi so'rovi)

- `Rc/Re = 10k/1k = 10` — nominal nisbat. Modelda `Rv=10k` da
  `Re_ac = 1k||10k = 909 Ω`, ya'ni ideal 10 dan **kamroq** (~10.1 ga
  yaqin, ya'ni 9.4–10.1 oralig'i): emitter ichki qarshiligi
  `re = VT/Ie ≈ 26 mV / 0.41 mA ≈ 63 Ω` va generator/bias yuklanishi
  (Rth=47k||5.9k≈5.2k, Rin) qo'shiladi.
- `Rv→0` da `Re_ac→0`, degeneratsiya yo'qoladi: `Ku ≈ gm·Rc·vbFactor ≈
  150`. PDFdagi 144 bilan ~%4 farq — Early ro, rπ yuklanishi va
  BD137 parametrlarining taxminiyligidan.
- Demak 10.5 va 144 ideal formulalar (`Rc/Re` va `gm·Rc`) atrofida;
  model ikkalasini ham hisoblaydi, sonlar qattiq kiritilmagan.

## UI

- Virtual CE sxemasi (PDF 5-rasm): R1/R2 bias, C1=47µF, VT BD137,
  Rc=10k, Re=1k || (Rv=10k + Ce=470µF), C2=100µF.
- Boshqaruv: R2 (500 Ω–47 kΩ), Rv (0–10 kΩ), kirish amplitudasi (mV ss).
- Ossillograf: CH1 kirish (ko'k), CH2 chiqish (qizil, teskari faza,
  clipping'da qirqilgan).
- Natijalar: UBE, UCE, Ic, Ib, Ku (model), Ku oralig'i (Rv: 10k→0),
  Ku (o'lchangan), Ua,ss; ogohlantirishlar: clipping, saturation,
  cutoff, katta signal.

## Farqlar / taxminlar

- **BD137 parametrlar taxmin** (Is, β=100, VAF=100) — datasheet yo'q.
- **R2=47k "o'zgaruvchan"** — potentsiometr 0–47k deb modellangan;
  ishchi nuqta uchun ~5.9k kerak.
- **Rv+Ce tarmog'i**: "Re ga parallel 10k var + 470µF ketma-ket" deb
  talqin qilindi — DC'da Ce ochiq (faqat Re=1k), AC'da Ce≈qisqa
  (`Re||Rv`). Agar PDF sxemada Ce to'g'ridan-to'g'ri Re bo'ylab
  (bypass) bo'lsa, `Rv` ni `Re` bilan ketma-ket qo'yish kerak bo'lardi —
  bu talqinda `Re_ac = Rv + Re||…` bo'lardi; biz foydalanuvchi
  tavsifidagi parallel tarmoqni qo'lladik.
- **C1/C2 ideal** — 47µF/100µF 1 kHz'da reaktiv qarshiligi e'tiborsiz
  (Xc≈0.07/0.034 Ω), ulanish ideal deb olinadi.
- PDF "Ue,ss = 0.44 V" qiymati ehtimoliy xato (0.44 V kirish 10.5 gain
  bilan 4.6 V chiqish beradi); biz chiziqli model + clipping
  ogohlantirishi qo'llaymiz.
- Tekshirilmagan: 180° faza siljishi grafada ko'rsatilgan lekin alohida
  o'lchanmaydi; 3.4dagi to'liq o'lchov jadvallari PDFda keltirilmagan.
