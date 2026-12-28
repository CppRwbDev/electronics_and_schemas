# Vazifa: qolgan laboratoriyalar stendini jonlantirish

Avval AGENTS.md, docs/xatolar.md, shu fayl va git log ni o'qi.
Namuna sifatida Uitston va LED stendlarini ko'r. Ish branchi: dizayn.

## Faqat nima o'zgaradi
Simulyatsiya stendining ko'rinishi: elementlar, simlar, klemmalar, asboblar, yengil animatsiya.

## Nima o'zgarmaydi
model.ts, engines, hisoblar, standart qiymatlar, klemma ID lari, ulash qoidalari, test chegaralari, sahifaning qolgan dizayni. model.ts siz bajarib bo'lmasa, to'xta va so'ra.

## Umumiy talablar
- core dagi tayyor qismlarni qayta ishlat (bench stend, manba, rezistor, lapka, asbob, cablePath). Nusxa ko'chirma.
- Faqat SVG/CSS, yangi og'ir kutubxona yo'q.
- Nur, strelka va grafik modeldan kelgan qiymatga bog'lansin, soxta animatsiya bo'lmasin.
- prefers-reduced-motion yoqilgan bo'lsa, animatsiya o'chsin.
- uz/ru/en matnlari saqlansin, 390 px ekranda sahifa toshib ketmasin.

## Tartib: bitta so'rovda BITTA laboratoriya
1. pn-diode: rezistor zanjir ichida; diod korpusi katod halqasi bilan, 1N4007 va 1N34A farqli ko'rinsin; to'g'ri va teskari ulash ko'rinsin.
2. vacuum-diode: shisha lampa, katod va anod; katod nuri qizdirish kuchlanishiga mos; "model taxminiy" yozuvi qolsin.
3. bjt-junctions: BD137 va BD138 korpusi, E/B/C oyoqlari aniq yozilgan (joylashuvi noma'lum bo'lsa, shartli ekanini yoz).
4. logic-gates: trenajor paneli, tumblerlar, chiqish lampasi, element belgisi. Rostlik jadvallari o'zgarmasin.
5. lc-oscillation: kondensator, g'altak, kalit; strelka yoki grafik modelning vaqt qiymatlari bo'yicha tebransin, davr o'zgarmasin.
6. bjt-characteristics: MP42 metall korpusi, manbalar va asboblar; UE va UK rejimlari ajralib tursin.
7. ce-amplifier: PDFdagi sxema bo'yicha elementlar (qiymatga mos halqalar, kondensatorlar), ossillograf ekrani modeldagi signalni ko'rsatsin.

Laboratoriya tuzilishi bu tavsifga mos kelmasa, taxmin qilma, menga ayt.

## Har bir laboratoriyada
1. 3-5 qatorli reja ber.
2. Bajar.
3. Playwright testi: simlar klemma va yozuvlarni to'smaydi; zanjir uzilganda asbob/lampa o'chiq; 390 px.
4. pnpm test, pnpm test:e2e, pnpm build. Alohida commit.
5. docs/xatolar.md bandlari bo'yicha natija jadvali: OK / tegishli emas / tekshirilmadi.
6. To'xta va skrinshot bo'yicha tasdiqimni kut. Deploy qilma.
