# Verify — keyingi tuzatishlar

Tekshiruvlarda topilgan, lekin hozircha tuzatilmagan umumiy kamchiliklar:

- [ ] **Bosqichma-bosqich topshiriqlar UI'da yo'q** (`wheatstone`, `vacuum-diode`, `pn-diode`, `bjt-junctions`, `logic-gates`, `lc-oscillation`, `ce-amplifier`) — PDF lardagi "Tajribalarni o'tkazish tartibi" ketma-ketligi alohida qadamlar sifatida berilmagan. `wheatstone.method1/method2/s1Length/s2Length/checkWiring/status.ok` i18n kalitlari yozilgan, lekin `WheatstoneLab.tsx` da ishlatilmaydi.
- [ ] **AChX (amplituda-chastota xarakteristikasi) yo'q** (`ce-amplifier`) — PDF nazorat savoli 4: "Kuchaytirgichni AChXni chizing". Dasturda generator f=1 kHz fiks, chastota o'zgartirish va AChX grafigi yo'q.
- [ ] **Energiya hisobi ko'rsatilmaydi** (`lc-oscillation`) — E=½CV²/½LI² PDF da ham alohida mashq emas, lekin so'nish tahlili uchun foydali; hozir faqat trace'dan qo'lda hisoblanadi.
- [ ] **Murakkab mantiq sxemalarini ulash mashqi yo'q** (`logic-gates`) — PDF da absorbsiya/inkor isbotlari EMAS+YOKI+VA kabi kaskad ulanishlarni talab qiladi; dasturda bitta gate + `checkLaw` pass/fail bor, oraliq signallar ko'rinmaydi. Qonun jadvallari (PDF 8–14) hisobotda faqat pass/fail.
- [ ] **Teskari ulashda `Ua` = 0 V ko'rsatiladi** (`vacuum-diode`) — manba teskari qo'yilganda ham natija panelida `Ua = 0.00 V` chiqadi (fizikada −Ua bo'lardi); `Ia = 0` va ogohlantirish to'g'ri.
- [ ] **R < 1 Ω kiritib bo'lmaydi** (`wheatstone`) — `NumberInput min=1` va model `rOhm < 1` ni xato deb belgilaydi; PDF da 0–1 Ω qarshiliklar dekadasi bor (chekka holat).
- [ ] **Teskari tok hisobot jadvalida ko'rinmaydi** (`pn-diode`) — `MeasurementTable` tokni har doim mA da `toFixed(4)` ko'rsatadi; Si teskari tok −1 nA → `-0.0000` mA. Jonli panel `formatAmpere` orqali to'g'ri (`nA`/`µA`). PDF 14-jadval teskari VAX uchun — hisobotda aniqlik yetarli emas.
- [ ] **AC VAX (3-mashq) UI'da yo'q** (`pn-diode`, **muhim**) — PDF ning 3-mashg'i ossillografda X–Y VAX kuzatish (pasaytiruvchi transformator/tovush generatori + ossillograf); labda na scope, na AC manba bor. `MASTER_PROMPT.md` 4.2 bandidagi "virtual stend" talabiga to'liq javob bermaydi.
- [ ] **Hisobot jadvalida LED ustuni yo'q** (`led`) — `Measurement.led` saqlanadi, lekin hisobot jadvalida chiqmaydi; 4 xil LED o'lchovlari aralashadi. PDF jadvali 4 ustunli.
