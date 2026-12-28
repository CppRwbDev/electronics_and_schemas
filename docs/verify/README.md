# Verify — yakuniy hisobot

PDF tekshiruvlari `tekshiruv` branchida, `mavzular_Bo_yicha_pdflar/` asosida bittan-bitta bajarildi. Har bir lab uchun batafsil hisobot: `docs/verify/<lab>.md`.

## 1. Lablar bo'yicha umumiy jadval

| # | PDF | Lab (`src/labs/`) | Hisobot | Dastur xatosi | Asosiy farq/cheklov |
|---|---|---|---|---|---|
| 1 | 1-L Uitston ko'prigi | `wheatstone` | [wheatstone.md](wheatstone.md) | yo'q | Jadval ±5.8% — `rxActualForOption` taxmini + PDF o'lchov xatolari |
| 2 | 2-L Vakuumli diod | `vacuum-diode` | [vacuum-diode.md](vacuum-diode.md) | yo'q | 15/51 qator ±5% dan oshadi — smooth-min model fit cheklovi |
| 3,4 | 3,4-L p-n diod | `pn-diode` | [pn-diode.md](pn-diode.md) | yo'q | Parametrlar datasheet bo'yicha taxmin (tasdiqlangan) |
| 5,6 | 5,6-L Svetodiod | `led` | [led.md](led.md) | 1 ta — float tolerance (tuzatildi) | PDF jadvali interp nusxasi — 0.00% farq |
| 7,8 | 7,8-L Erkin EM tebranishlar | `lc-oscillation` | [lc-oscillation.md](lc-oscillation.md) | yo'q | Davr +0.01%; L(t) saturatsiya — fitting taxmini |
| 9,10 | 9,10-L Tranzistor diod xususiyatlari | `bjt-junctions` | [bjt-junctions.md](bjt-junctions.md) | yo'q | Reverse tok ideal saturation (Is=1e-14 taxmin) |
| 11 | 11-L Va, Yoki, Emas | `logic-gates` | [logic-gates.md](logic-gates.md) | yo'q | Rostlik jadvallari + Bul qonunlari — hammasi mos; PDF da ko'plab xatolar |
| 12 | 12-L Tranzistorli kuchaytirgich | `ce-amplifier` | [ce-amplifier.md](ce-amplifier.md) | yo'q | Ku −3.6%/+2.3%; BD137 param — taxmin |
| 13,14 | 13,14-L "Maydoni tranzistor" | `bjt-characteristics` | [bjt-characteristics.md](bjt-characteristics.md) | yo'q | **PDF sarlavhasi xato** — mazmun bipolyar; jadvallar bo'sh |

Umumiy: **9/9 lab tekshirildi, 1 ta kod xatosi topilib tuzatildi** (led 30 mA float tolerance, commit `4f873e7`). Boshqa barcha farqlar PDF xatolari, taxminiy modellar yoki vizual tekshirilmagan rasmlar.

## 2. Kamchiliklar — muhimlik bo'yicha

### Yuqori

| Kamchilik | Lab | Tavsif | Taxminiy ish |
|---|---|---|---|
| **AC VAX (3-mashq) UI'da yo'q** | `pn-diode` | PDF ning 3-mashg'i ossillografda X–Y VAX (pasaytiruvchi transformator + generator + scope); labda na scope, na AC manba. `MASTER_PROMPT.md` 4.2 "virtual stend" talabiga to'liq javob bermaydi | **Katta** — AC generator bloki + XY-scope rejimi + 3 til matnlar |
| **Bosqichma-bosqich topshiriqlar UI'da yo'q** | barcha 9 lab | PDF lardagi "Tajribalarni o'tkazish tartibi" ketma-ketligi alohida qadamlar sifatida berilmagan — faqat bitta `instructions` qatori. `wheatstone.method1/method2/s1Length/s2Length/checkWiring/status.ok` i18n kalitlari yozilgan lekin ishlatilmaydi | **O'rta** — har lab uchun 3–8 qadamli checklist UI + progress state (9 lab × ~1 soat) |

### O'rta

| Kamchilik | Lab | Tavsif | Taxminiy ish |
|---|---|---|---|
| **AChX (amplituda-chastota xarakteristikasi) yo'q** | `ce-amplifier` | Nazorat savol 4: "Kuchaytirgichni AChXni chizing"; generator f=1 kHz fiks, chastota sweep + AChX grafigi yo'q | **O'rta** — generator chastota input + Ko'rsatkichlarni chizlik |
| **Murakkab mantiq kaskad mashqi yo'q** | `logic-gates` | PDF da absorbsiya/inkor isbotlari EMAS+YOKI+VA kaskadlarini talab qiladi; dasturda bitta gate + `checkLaw` pass/fail, oraliq signallar ko'rinmaydi. Qonun jadvallari (PDF 8–14) hisobotda faqat pass/fail | **O'rta** — kaskad ulanish rejimi yoki composite gate sahifasi |
| **α koeffitsienti va UK β hisoblash to'liq emas** | `bjt-characteristics` | II mashq 5: "UE va UK kuchaytirish koeffitsientlarini hisobla" — β jonli ko'rsatiladi, α alohida yo'q va hisobotga kirmaydi | **Kichik** — α=β/(1+β) qatori + hisobot ustuni |
| **Bosqichma-bosqich mashqlar (bosqichlab)** | `bjt-characteristics`, `lc-oscillation`, `ce-amplifier`, `logic-gates` | Yuqoridagi umumiy band bilan bir xil — bu lablarda ham PDF tartibi bor, lekin UI'da faqat instructions matni | yuqoridagi band bilan bir xil |

### Past

| Kamchilik | Lab | Tavsif | Taxminiy ish |
|---|---|---|---|
| **Teskari ulashda `Ua` = 0 V** | `vacuum-diode` | Manba teskari qo'yilganda `Ua=0.00 V` ko'rsatiladi (fizikada −Ua); `Ia=0` va ogohlantirish to'g'ri | **Kichik** — ishora qo'shish |
| **R < 1 Ω kiritib bo'lmaydi** | `wheatstone` | `NumberInput min=1`; PDF da 0–1 Ω dekadasi bor | **Kichik** — min=0 + model chegarasi |
| **Teskari tok hisobotda mA da ko'rinadi** | `pn-diode` | Si teskari −1 nA → `-0.0000` mA; jonli panel `nA` da to'g'ri. Hisobot `toFixed(4)` mA | **Kichik** — `formatAmpere` ga o'tkazish |
| **Hisobot jadvalida LED ustuni yo'q** | `led` | `Measurement.led` saqlanadi lekin hisobotda chiqmaydi; 4 xil LED aralashadi | **Kichik** — ustun qo'shish |
| **Energiya hisobi ko'rsatilmaydi** | `lc-oscillation` | E=½CV²/½LI² PDF da ham alohida mashq emas, lekin so'nish tahlili uchun foydali | **Kichik** — natija qatori |
| **UK rejimida β yorlig'i `β = Ic/Ib`** | `bjt-characteristics` | Qiymat `Ie/Ib−1` to'g'ri, lekin yorliq UE formulasini ko'rsatadi | **Kichik** — shartli yorliq |
| **UB (umumiy baza) sxemasi yo'q** | `bjt-characteristics` | Nazorat savol 3: "ulanish sxemalarini chizing" — UE/UK bor, UB faqat nazariyada | **Kichik** — 3-rejim sxemasi qo'shish (ixtiyoriy) |
| **Bosqichma-bosqich topshiriqlar** | `vacuum-diode`, `pn-diode`, `bjt-junctions`, `led` | Yuqoridagi umumiy band — bu lablarda ham PDF tartibi bor | yuqoridagi band bilan bir xil |

## 3. PDF xatolari (dastur to'g'ri)

- **`13,14-L` sarlavhasi** "Maydoni tranzistor" — mazmun bipolyar (p-n-p MP42).
- **`11-L`** — bir xil Bul qonuni 4 xil nomda ("O'xshashlik/O'xshahslik/Idempotentik/Idempotence"), "Komminikativlik", "chinlik jadvali" imlo, VAEMAS isboti yarim, ortiqcha ingliz shablon matni.
- **`7,8-L`** — LC birliklari "s⁻²" deb yozilgan (to'g'risi s²); "5.4-rasm" havolasi ehtimoliy xato.
- **`12-L`** — "kucaytirgich", "kuchytirish", "Uass" imlo; formulalar rasmlarda.
- **`9,10-L`** — kirill/o'zbek aralash yozuvlar, "tranzistоr" kabi.
- **`1-L`** — `calc` ustuni bir xil Rx uchun ±3–5% tarqaladi (PDF o'lchov xatolari).

## 4. Tekshiruv usuli

- Har lab: PDF matni `pdftotext -layout` bilan olindi; rasmlar (sxemalar, formulalar, o'lchov jadvallari) vizual tekshirildi — agar o'qiy olmasa "tekshirilmadi" deb belgilandi.
- Dastur qiymatlari `*.tmp.test.ts` vitest fayllari orqali `model.ts`/`engine` dan hisoblandi (formuladan emas); kechici fayllar commit qilinmaydi.
- Har lab uchun `docs/verify/<lab>.md` da: maqsad/sxema/asboblar/tartib/formulalar mosligi, PDF jadvallari qatorma-qator solishtiruvi, talaba namunalar, farq tasnifi (dastur xatosi / PDF xatosi / taxmin / tekshirilmadi).
- Har bir lab commit qilindi; `model.ts` parametrlari va test chegaralari faqat siz tasdiqlagan hollarda o'zgartirildi (faqat `pn-diode` Is/n/Rs — datasheet bo'yicha).
