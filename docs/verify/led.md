# Verify: 5,6-L Yorug'lik diodlari (`led`)

Manba: `mavzular_Bo_yicha_pdflar/5,6-L. Yorug'lik diodlari.pdf` (10 sahifa).
Tekshiruv sanasi: 2026-12-28, branch `tekshiruv`.

## 0. PDF ni o'qish usuli va cheklovlar

- Matn `pdftotext -layout` bilan olindi. 1–6 rasmlar (p-n o'tish sxemalari, rekombinasiya, qurilma, VAX) matn qatlami sifatida yo'q — **vizual tekshirilmadi**.
- **Jadval tuzilishi:** PDF da 4 ta alohida jadval YO'Q — bitta "O'lchash namunalari" jadvali bor, unda 4 ta LED ustuni: Yashil (578 57), Sariq (578 47), Qizil (578 48), Infraqizil (578 49). Har birida 11 qator (U: 0/0.5/1.0 + 8 ta tokli nuqta).
- **Muhim:** jadvaldagi qiymatlar themselves interpolyatsiya/gometrik tozalashdan o'tgan ko'rinadi (0 tok bo'sag'agacha, keyin deyarli chiziqli) — bu PDF ning o'z xususiyati, model esa shu nuqtalarni aynan saqlaydi.

## 1. Moslik: maqsad, sxema, asboblar, tartib, formulalar

| PDF talabi | Dasturda | Holat |
|---|---|---|
| Maqsad: 4 xil rangli LED da I(U) ni o'rganish | `led.goal`; 4 ta model: green/yellow/red/ir | mos |
| U ni 0 dan oshirib I ni kuzatish; tok ≤ 30 mA | `NumberInput` 0–12 V; `LED_MAX_CURRENT_A = 0.03` → badge + ogohlantirish | mos |
| Rezistor 100 Ω, 2 W ketma-ket | `LED_SERIES_RESISTANCE_OHM = 100`, `AxialResistor` stendda, `led.seriesR` | mos |
| Ta'minlash manbai 0–12 V | `DcSource maxVolts=12` | mos |
| Multimetrlar (U va I) | Raqamli o'qishlar (U=diodeVoltage, I=current, P=U·I) | mos |
| Qolgan LED lar bilan takrorlash, bitta jadval | `Select` bilan LED almashtirish; hisobot jadvali `m.led` bo'yicha — lekin filtr YO'Q: barcha LED o'lchovlari bitta tarixda aralashadi | qisman — pastga qarang |
| VAX grafigi | `LineChart` model egri + o'lchov nuqtalari (dotsOnly) | mos |
| `led.interpNote` — interpolyatsiya ochiq aytilgan | UI'da 3 tilda ko'rsatiladi | mos (talab qilingan "ochiq yozish" bajarilgan) |

**Farqlar / e'tirozlar:**

- **Bosqichlar yo'q** — PDF tartibi (yashil → sariq → qizil → IR) UI da alohida ko'rsatilmagan; `Select` erkin. README dagi umumiy kamchilik.
- **Hisobot aralash:** `history` barcha LED larni saqlaydi, hisobot jadvalida `led` ustuni yo'q — qaysi qator qaysi LED ga tegishli ko'rinmaydi (`Measurement` da `led` bor, lekin jadval ustunlarida chiqmaydi). PDF jadvali 4 ustunli — virtual hisobot bitta aralash jadval. **Kichik kamchilik**, README ga qo'shildi.
- Reverse ulash: model `I ≈ −U/1GΩ` (nA), `led.warn.reverse` ogohlantirishi bor — PDF reverse ni o'rganmaydi, qo'shimcha sifatida OK.
- Rasmlar vizual tekshirilmadi.

## 2. PDF jadvali — qatorma-qator solishtirish

**Dastur modeli PDF jadvalining o'zini parça-parça linear interpolyatsiya qiladi** (`model.ts` dagi `points` massivlari PDF qatorlarining aynan nusxasi). Shuning uchun solishtirish ikki qatlamda:

1. **Nuqta nuqta:** `led.points` ≡ PDF jadvali — 44/44 nuqta mos (koddan tekshirildi, test bilan ham).
2. **Ishchi nuqta (`ledOperatingPoint`):** har bir tokli PDF qatori uchun `Usrc = U_LED + I·100 Ω` berilganda model aynan shu I va Vd ni qaytaradi — 28/28 qator 0.00% farq.

O'rta nuqtalarda (masalan U=2.0 V yashilda) qiymat ikki qo'shni PDF nuqtasi orasida chiziqli — **interpolyatsiya**, fizik formula emas; `led.interpNote` buni ochiq bildiradi.

| LED | Bo'sag'a (PDF yakuniy jadval) | Model da 30 mA da U_LED | Farq |
|---|---|---|---|
| Yashil | 2.1 V | 2.78 V @30 mA | jadvalga mos ("bo'sag'a" ta'rifi nomuvofiq — pastga) |
| Sariq | 1.9 V | 2.22 V @30 mA | xuddi shu |
| Qizil | 1.8 V | 1.66 V @30 mA | xuddi shu |
| Infraqizil | 1.1 V | 1.19 V @30 mA | xuddi shu |

**Izoh:** PDF oxirgi jadvalidagi "bo'sag'a kuchlanishi" (2.1/1.9/1.8/1.1) o'z navbatida boshqa, soddalashtirilgan jadval — u 30 mA bo'ylab emas, taxminiy chegaraviy kuchlanish. `MASTER_PROMPT.md` dagi tayanch qiymatlar shu oxirgi jadvalga mos. O'lchov jadvalidagi U esa LED klemasidagi kuchlanish bo'lib, 30 mA da 2.78/2.22/1.66/1.19 V — bular har xil, lekin ikkalasi ham PDF dan. **PDF xatosi emas — ikki xil "bo'sag'a" ta'rifi.**

## 3. Topilgan va tuzatilgan xato

- **30 mA chegara inkonsistensiyasi:** `overcurrent: current > LED_MAX_CURRENT_A` qat'iy `>` edi; PDF ning 30 mA li ish nuqtasida bisection float xatosi sariq va qizil LED da `true`, yashil/IR da `false` qaytardi — bir xil fizik shart, turli natija. Tuzatildi: `ledOverLimit()` + `OVERCURRENT_EPSILON_A = 1e-12`; `LedLab` dagi `extrapolated`/`measuredExtrapolated` ham shu yordamchiga o'tkazildi. Regression test qo'shildi: 4 LED ning 30 mA PDF nuqtasida `overcurrent === false`.

## 4. Talaba uchun namunalar

**Namuna 1 — yashil LED VAX nuqtasi:**
- Ulanish `A→IN, K→OUT`; manba `Usrc = 2.12 + 0.005·100 = 2.62 V`.
- Kutilgan: `I ≈ 5 mA`, `U(LED) ≈ 2.12 V`, lampa yonadi.

**Namuna 2 — 30 mA chegarasi (qizil):**
- Manba `1.66 + 0.030·100 = 4.66 V` → `I ≈ 30 mA`, ogohlantirish YO'Q (chegara).
- Manba 6 V → `I > 30 mA` → qizil `!` badge + "ekstrapolyatsiya" yozuvi.

**Namuna 3 — teskari ulash:**
- `A→OUT, K→IN`, manba 3 V → `I ≈ −3 nA`, lampa o'chiq, `led.warn.reverse`.

## 5. Tekshirishlar

- `npx vitest run src/labs/led` — 4/4 test (shu jumladan yangi 30 mA regression).
- `npx playwright test e2e/diode.spec.ts` — 4/4; `npm run build` — toza.
- i18n: `led.*` 31 kalit × 3 til — identik.
- PDF rasmlari — **tekshirilmadi**.
- **Tuzatilgan xato:** 30 mA chegara inkonsistensiyasi (yuqorida). Boshqa dastur xatosi yo'q.
