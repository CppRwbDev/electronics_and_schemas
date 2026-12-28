# Verify — keyingi tuzatishlar

Tekshiruvlarda topilgan, lekin hozircha tuzatilmagan umumiy kamchiliklar:

- [ ] **Bosqichma-bosqich topshiriqlar UI'da yo'q** (`wheatstone`, `vacuum-diode`, `pn-diode`) — PDF lardagi "Tajribalarni o'tkazish tartibi" ketma-ketligi alohida qadamlar sifatida berilmagan. `wheatstone.method1/method2/s1Length/s2Length/checkWiring/status.ok` i18n kalitlari yozilgan, lekin `WheatstoneLab.tsx` da ishlatilmaydi.
- [ ] **Teskari ulashda `Ua` = 0 V ko'rsatiladi** (`vacuum-diode`) — manba teskari qo'yilganda ham natija panelida `Ua = 0.00 V` chiqadi (fizikada −Ua bo'lardi); `Ia = 0` va ogohlantirish to'g'ri.
- [ ] **R < 1 Ω kiritib bo'lmaydi** (`wheatstone`) — `NumberInput min=1` va model `rOhm < 1` ni xato deb belgilaydi; PDF da 0–1 Ω qarshiliklar dekadasi bor (chekka holat).
- [ ] **Teskari tok hisobot jadvalida ko'rinmaydi** (`pn-diode`) — `MeasurementTable` tokni har doim mA da `toFixed(4)` ko'rsatadi; Si teskari tok −1 nA → `-0.0000` mA. Jonli panel `formatAmpere` orqali to'g'ri (`nA`/`µA`). PDF 14-jadval teskari VAX uchun — hisobotda aniqlik yetarli emas.
