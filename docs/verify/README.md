# Verify — keyingi tuzatishlar

`wheatstone` tekshiruvida topilgan, lekin hozircha tuzatilmagan kamchiliklar:

- [ ] **Bosqichma-bosqich topshiriqlar UI'da yo'q** — PDF ning "Tajribalarni o'tkazish tartibi" 2 usuli alohida qadamlar sifatida berilmagan; `wheatstone.method1/method2/s1Length/s2Length/checkWiring/status.ok` i18n kalitlari yozilgan, lekin `WheatstoneLab.tsx` da ishlatilmaydi.
- [ ] **R < 1 Ω kiritib bo'lmaydi** — `NumberInput min=1` va model `rOhm < 1` ni xato deb belgilaydi; PDF da 0–1 Ω qarshiliklar dekadasi bor (chekka holat).
