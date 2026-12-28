# Mantiq amallari — PDF bilan solishtiruv

Manba: `mavzular_Bo_yicha_pdflar/11-L. Va,Yoki,Emas.pdf` (6 sahifa).
Kod: `src/labs/logic-gates/model.ts`, `LogicGatesLab.tsx`.

## Qamrov

PDF: VA, YOKI, XYOKI, EMAS, VAEMAS elementlari + Bul algebrasi qonunlari
(kommunikativlik, o'xshashlik, absorbsiya, inkor, qo'sh inkor).

- **VAEMAS** — PDF'da aniq belgilanmagan; "VA + EMAS" kombinatsiyasi sifatida
  **NAND** qabul qilindi (taxmin, `logic.gate.nand.desc` da yozilgan).
- 5 ta elementning to'liq rostlik jadvallari `model.test.ts` da PDF/Bul
  algebrasidan olingan sonlar bilan solishtiriladi; e2e `logic.spec.ts` ham
  shu sonlarni hardcode qiladi.
- Qonunlar `checkLaw` bilan barcha (a,b) kombinatsiyalarda tekshiriladi.

## Farqlar

- **Ataylab o'zgarishlar:** jismoniy trenajor (kalit 0–7, LED chiqish) o'rniga
  virtual tugmalar; VAEMAS=NAND talqini; aralash sxemalar (masalan absorbsiya
  isboti uchun alohida ulanishlar) alohida simulyatsiya qilinmaydi — qonunlar
  funksiya darajasida tekshiriladi.
- **Tekshirilmaganlar:** PDF'dagi alohida ulanish sxemalari (1–2-rasmlar)
  bosqichma-bosqich takrorlanmagan; faqat mantiqiy natijalar tekshirilgan.
