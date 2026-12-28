# Tranzistorning diod xususiyatlari — PDF bilan solishtiruv

Manba: `mavzular_Bo_yicha_pdflar/9,10-L. Diod tasnifnomasi.pdf` (6 sahifa),
jadvallar 1–6 (BD137 NPN, BD138 PNP).
Kod: `src/labs/bjt-junctions/model.ts`, `BjtJunctionsLab.tsx`.

## Model

Har bir o‘tish alohida Shockley diod (`Is=1e-14 A, n=1, Rs=0.2 Ω` — taxmin;
PDF aniq parametr bermagan). Qutblanish ulanishga qarab:

- NPN (BD137): BE/BK to‘g‘ri, baza `IN(+)` da; teskari — teskari.
- PNP (BD138): aksincha — to‘g‘ri, baza `OUT(−)` da.
- KE: ikkala yo‘nalishda ~0 (ikkita o‘tish ketma-ket, PDF jadvallar 3/6 bilan mos).

## PDF jadvallari vs model

PDFning barcha 6 jadvalida Progress/mezon bir xil: to‘g‘ri yo‘nalishda
`U ≈ 0.7 V, I = 5 mA`; teskari `U = 2 V, I = 0 mA`; KE `U = 2 V, I = 0 mA`
ikkala yo‘nalishda. `model.test.ts` buni kod orqali tekshiradi:
to‘g‘ri yo‘nalishda ~5 mA da `Vd ∈ (0.6, 0.8)` (PDF 0.7), teskari `|I| < 1 nA`,
KE `|I| < 1 nA` ikkala tipda.

## Farqlar

- **Dastur xatosi:** topilmadi.
- **PDF o'lchov xatosi:** PDF faqat 2 nuqta beradi (0 va 5 mA); model butun
  VAX egri chizig'ini beradi — nuqtalar orasidagi shakl testlanmagan.
- **Ataylab o'zgarishlar:** Is/n/Rs taxminiy (Si small-signal); KE uchun
  ideal blok (1 pA sizib o‘tish); reostat 10 Ω–10 kΩ (PDF faqat KE da 100 Ω
  ko‘rsatgan); 2 V cheklovi UI da max=2.

## Tekshirilmaganlar

- alpha/beta/tranzistor kuchaytirishi — bu lab faqat diod xususiyatlari.
- KE o‘tishining real (kichik lekin 0 bo‘lmagan) xatti-harakati.
