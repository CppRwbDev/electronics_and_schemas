# LED laboratoriyasi — PDF bilan solishtiruv

Manba: `mavzular_Bo_yicha_pdflar/5,6-L. Yorug'lik diodlari.pdf` (10 sahifa).
Kod: `src/labs/led/model.ts`, `src/labs/led/LedLab.tsx`.

## 1. PDF jadvallari vs model

**Muhim cheklov:** model PDF jadvallarini fizik formuladan mustaqil hisoblamaydi.
`LED_MODELS[].points` — PDFdagi o'lchov nuqtalarining o'zi (U, I juftliklari)
kodga qo'lda ko'chirilgan; `ledCurrentAtVoltage` esa bu nuqtalar orasida
**chiziqli interpolatsiya** qiladi. Demak `model.test.ts` dagi
`reproduces the 4 LED V-I table points` testi modelni PDF bilan mustaqil
solishtirmaydi — u faqat "nuqtalar to'g'ri kiritilgan"ligini tekshiradi.
Nuqtalar orasidagi xatti-harakat (egri chiziq shakli) test bilan isbotlanmaydi.

| LED | PDF bo'sag'a (Uf) | Model | PDF VAX nuqtalari | Model |
|---|---|---|---|---|
| Yashil 578 57 | 2.1 V | 1.84–2.78 V oralig'i | 11 qator (0.5–30 mA) | bir xil |
| Sariq 578 47 | 1.9 V | 1.75–2.22 V | 11 qator | bir xil |
| Qizil 578 48 | 1.8 V | 1.40–1.66 V | 11 qator | bir xil |
| IR 578 49 | 1.1 V | 1.03–1.19 V | 11 qator | bir xil |

Masalan yashil: U=1.84→0.5 mA, 2.12→5, 2.30→10, 2.43→15, 2.57→20, 2.67→25, 2.78→30 —
hammasi `ledCurrentAtVoltage` orqali tekshirildi (kiritilgan nuqta aynan qaytariladi).

## 2. Sxema va cheklovlar

- PDF: diod + 100 Ω ketma-ket rezistor, tok ≤ 30 mA. Kod: `LED_SERIES_RESISTANCE_OHM = 100`,
  `LED_MAX_CURRENT_A = 0.03`; 30 mA oshsa `led.warn.overcurrent` ogohlantirish chiqadi
  (qattiq cheklov emas — LED "kuymaydi", faqat ogohlantiradi).
- Ulanish: A/K klemmalari `analyzeDutSocket` orqali aniqlanadi; to'g'ri (A→IN,K→OUT) va
  teskari yo'nalishlar PDF sxemasiga mos. Teskari tok ~1 nA (1 GΩ taxmini) — PDFda
  teskari tok o'lchanmaydi, shuning uchun qiymat **taxmin**.
- VAX grafiği va o'lchov jadvali (U, I, R=U/I) PDFdagi "volt-amper xarakteristikasi"
  topshiriqlariga mos.

## 3. Farqlar tasnifi

- **Dastur xatosi:** topilmadi — PDF jadval nuqtalari testda aynan tekshirildi.
  **Lekin:** test mustaqil isbot emas — nuqtalar PDFdan ko'chirilgan, orasi
  chiziqli taxmin. Haqiqiy LED egri chizig'i eksponentsial (Shockley kabi);
  nuqtalar orasidagi farq o'lchov aniqligidan oshmasligi kutiladi, lekin
  alohida validatsiya qilinmagan.
- **PDF o'lchov xatosi / chegarasi:** PDF jadvallari 0.5 mA qadam bilan diskret o'lchangan;
  model u nuqtalar orasini chiziqli interpolatsiya qiladi (real LED egri chizig'i
  eksponentsial, lekin o'lchov nuqtalari oralig'ida farq kichik).
- **Ataylab o'zgarishlar:** bo'sag'a kuchlanishlari alohida parametrlarga ajratilmagan —
  VAX nuqtalarining o'zidan keladi; yorug'lik spektri/rangi modelga kirmagan
  (faqat vizual rang); teskari yo'nalishda 1 GΩ taxminiy qarshilik.

## 4. Tekshirilmaganlar

- LEDlarning yorug'lik chiqishi, spektral chastota (nm), ravshanlik — modelda yo'q.
- PDF sxemasidagi aniq ulangich (batareya qutibi, milliampermetr joyi) piksel-solishtiruvi
  — stend sxemasi umumiy DUT-socket sxemasiga keltirilgan.
- Har bir PDF sahifasidagi nazariy matn formulalari kodda alohida testlanmagan
  (ularga mos keluvchi VAX nuqtalari testlangan).
