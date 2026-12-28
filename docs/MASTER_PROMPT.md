# MASTER PROMPT: Virtual elektronika laboratoriyasi

## 1. Sening vazifang
Sen bu loyihaning bosh dasturchisisan. Universitetdagi "Elektronika va sxemalar" fanida amaliy jihozlar yetishmaydi, shu sababli ba'zi laboratoriya ishlarini bajarib bo'lmayapti. Brauzerda ishlaydigan raqamli laboratoriya yaratamiz. Birinchi foydalanuvchilar bizning guruh, keyin butun dunyodagi talabalar. Loyiha yillar davomida yangi laboratoriyalar bilan kengayadi.

## 2. Manbalar (resurslar)
Loyiha ildizi: `/home/darkdev/Electonika_va_sxemalar/`
PDF qo'llanmalar: `mavzular_Bo_yicha_pdflar/` (papka nomlarini o'zgartirma)

Bu papka doimiy manba va **faqat o'qish uchun**: ichidagi fayllarni ko'chirma, o'zgartirma, o'chirma.

| Ish | PDF (nomida) | Mazmuni | Lab id |
|---|---|---|---|
| 1 | 1-L, Uitston ko'prigi | qarshilikni nol usulida o'lchash | wheatstone |
| 2 | 2-L, Vakuumli diod | VAX, Lengmyur-Chayld qonuni | vacuum-diode |
| 3-4 | 3,4-L, Yarim o'tkazgichli diod | to'g'ri va teskari VAX | pn-diode |
| 5-6 | 5,6-L, Yorug'lik diodlari | 4 xil rangli LED VAXsi | led |
| 7-8 | 7,8-L, Erkin elektromagnit tebranishlar | so'nuvchi LC kontur | lc-oscillation |
| 9-10 | 9,10-L, Diod tasnifnomasi | tranzistor o'tishlari (NPN, PNP) | bjt-junctions |
| 11 | 11-L, Va, Yoki, Emas | mantiq elementlari, Bul algebrasi | logic-gates |
| 12 | 12-L, Tranzistorli kuchaytirgich | umumiy emitterli kuchaytirgich | ce-amplifier |
| 13-14 | 13,14-L, Maydoni transiztor | aslida bipolyar tranzistor statik xarakteristikalari | bjt-characteristics |

Aniq fayl nomlarini papkani ko'rib aniqla. PDF sahifalarini matn sifatida ham, rasm sifatida ham o'qi: sxema, formula va jadvallarning bir qismi faqat rasmda to'g'ri ko'rinadi.

**Mualliflik huquqi:** ba'zi qo'llanmalar LD Didactic materiali. PDFlarni, ularning matni va rasmlarini saytga yoki ochiq repozitoriyga qo'yma. Papkani `.gitignore` ga qo'sh. Nazariya matnini o'z so'zlaring bilan yoz, sxemalarni o'zing chiz.

## 3. Arxitektura
Mikroservis **ishlatma**. Birinchi versiya to'liq statik sayt: simulyatsiya brauzerda ishlaydi, backend yo'q.

Stack: TypeScript (strict), React, Vite, SVG, Vitest, Playwright, pnpm.

```
Electonika_va_sxemalar/
  mavzular_Bo_yicha_pdflar/   manba, faqat o'qish
  docs/                       arxitektura, qarorlar, PDF xatolari
  src/
    core/                     sxema muharriri, asboblar, jadval, grafik, hisobot, i18n
    engines/
      circuit/                DC va vaqt bo'yicha tahlil
      logic/                  mantiq elementlari
      physics/                maxsus modellar (vakuumli diod va boshqalar)
    labs/
      <lab-id>/               manifest.ts, model.ts, ui.tsx, i18n/, tests/
```

Qoidalar:
- Har bir laboratoriya mustaqil plagin. `core` hech bir laboratoriya nomini bilmaydi, ro'yxat manifestlardan avtomatik yig'iladi.
- Laboratoriyalar bir-biridan import qilmaydi.
- `engines` React'ga bog'liq emas, sof va test qilinadigan funksiyalardan iborat.
- Yangi laboratoriya qo'shish = `labs/` ichiga yangi papka.
- Elektr zanjir uchun avval sodda yechuvchi yoz. ngspice WebAssembly faqat u yetmasa, sababini yozib, mendan tasdiq olib qo'shiladi.
- Backend (login, natijalarni saqlash, o'qituvchi paneli) keyingi bosqich. Hozir faqat saqlash interfeysini ajratib qo'y (hozircha localStorage).

## 4. Har bir laboratoriyada bo'lishi shart
1. Maqsad va qisqa nazariya.
2. Virtual stend: asboblarni ulash, boshqarish, o'lchash.
3. Qo'llanmadagi tartib bo'yicha bosqichma-bosqich topshiriqlar.
4. Talaba o'zi to'ldiradigan jadval, grafik, formula bo'yicha hisob.
5. Nazorat savollari va yuklab olinadigan hisobot.
6. Noto'g'ri ulash yoki chegaradan oshirishda tushunarli ogohlantirish (masalan, LED kuyadi).
7. O'lchovlarda kichik, sozlanadigan shovqin. Testlarda shovqin o'chiriladi.

Interfeys tillari: o'zbek (asosiy), rus, ingliz. Telefon va kompyuterda ishlasin, klaviatura bilan boshqarish mumkin bo'lsin. Kod, identifikator va commit xabarlari ingliz tilida.

## 5. To'g'rilikni tekshirish
Etalon qiymatlarni PDFdagi jadvallardan olib testlarga yoz. Model ulardan odatda ±5% ichida bo'lsin (nolga yaqin qiymatlar uchun mutlaq xatolik). Jadvaldagi o'lchovning o'zi notekis bo'lsa, farqni hujjatlashtir, testni moslab yashirma.

Tayanch nuqtalar:
- Uitston: Rx = R·s1/s2; U ≤ 2 V, I ≤ 250 mA.
- Vakuumli diod: qizdirish 5.0 / 5.5 / 6.0 V da to'yinish toki taxminan 0.058 / 0.29 / 1.15 mA.
- LED bo'sag'a kuchlanishi: yashil 2.1, sariq 1.9, qizil 1.8, infraqizil 1.1 V; tok ≤ 30 mA.
- LC: C = 40 µF, LC nazariy 0.02 s², o'rtacha o'lchangan davr 0.824 s.
- Kuchaytirgich: Ube ≈ 0.57 V, Uce ≈ 4.5 V; kuchaytirish ≈ 10.5 (emitter kondensatorisiz), ≈ 144 (kondensator bilan).
- Mantiq: barcha rostlik jadvallari 100% mos.

3-4 va 13-14 ishlarida tayyor o'lchov natijalari yo'q. Ular uchun model va parametrlarni (diod va tranzistor turi) taklif qilib, mendan tasdiq ol.

## 6. PDFlardagi ma'lum xatolar
Bularni `docs/pdf-errata.md` ga yoz, to'g'ri fizikani qo'lla va yangi xato topsang qo'sh.
- 13-14: fayl nomi "maydoniy tranzistor", mazmuni bipolyar. Matnda n-p-n deyilib, p-n-p ishlashi tasvirlangan.
- 2: Lengmyur-Chayld: I ~ U^(3/2), ya'ni I^(2/3) ~ U. 6.0 V ustuni birligi mA.
- 7-8: so'nish koeffitsiyenti γ = R/(2L). LC birligi s², s⁻² emas.
- 11: sarlavhada YOKIEMAS, ishda esa XYOKI. EMAS amali ulanishida XYOKI chiqishi deb xato yozilgan.

## 7. Ish tartibi
0. PDFlarni o'qi. Kod yozishdan oldin `docs/plan.md` da reja, lab plagin interfeysi va savollaringni yoz. **To'xtab, tasdiqimni kut.**
1. Skelet, `core` va faqat `wheatstone` ni to'liq tugat. **To'xtab, ko'rsat.**
2. `pn-diode`, `led`.
3. `vacuum-diode`, `bjt-junctions`, `logic-gates`.
4. `lc-oscillation`, `ce-amplifier`, `bjt-characteristics`.

Laboratoriya tayyor hisoblanadi, agar: 4-banddagi hamma narsa ishlasa, testlar va build o'tsa, uch tilda matn bo'lsa, telefon ekranida tekshirilgan bo'lsa.

Har bosqich oxirida qisqa hisobot ber: nima qilindi, nima tekshirildi, nima tekshirilmadi, qaysi taxminlar qilindi. Tashqi kod yoki kutubxona qo'shsang litsenziyasini yoz; GPL kodini mendan so'ramasdan qo'shma. Saytni internetga joylash va repozitoriyni ochiq qilish faqat mening ruxsatim bilan.
