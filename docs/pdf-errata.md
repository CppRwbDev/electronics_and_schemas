# PDF xatolari va tuzatishlar

Bu fayl `mavzular_Bo_yicha_pdflar/` ichidagi qo'llanmalarda topilgan xato, nom-mosliksizligi va noto'g'ri formulalarni qayd etadi. Saytda to'g'ri fizikani va `docs/MASTER_PROMPT.md` dagi tayanch qiymatlarni qo'llaymiz.

## 1-L. Uitston ko'prigi

- PDFdagi 1-formula faqat rasm sifatida joylashgan; matn qatlami uni ajratmaydi. Fizik formula `Rx = R * s1 / s2` bo'lishi kerak (`MASTER_PROMPT.md` bilan mos).
- 1–3 jadvallardagi oxirgi ustun sarlavhasi buzilgan, lekin qiymatlar `Rx, calc = R * s1 / s2` formulaiga mos keladi.

## 2-L. Vakumli diod

- Lengmyur-Chayld formulasi `IA ~ UA^(3/2)` yoki `IA^(2/3) ~ UA` bo'lishi kerak.
- 1-jadvalda `U3 = 6.0 V` ustunining birliklari `mA` sifatida talqin qilinadi; `A` deb yozilishi xato yoki chalg'itadi.
- Jadvaldagi `IA, mA` sarlavhasi `U3` ustuni uchun ham `mA` bo'lishi kerak.

## 3,4-L. Yarim o'tkazgichli diod

- PDF tayyor o'lchov jadvallarini bermaydi; 13- va 14-jadvallar talaba to'ldirishi uchun bo'sh.
- Formuladagi teskari tok chegarasi `I -> -I0` bo'lishi kerak (PDF matnida belgi noaniq).

## 5,6-L. Yorug'lik diodlari

- PDFda umumiy p-n o'tish nazariyasi va keyin alohida amaliy topshiriq bo'limi bor; ikkalasini alohida virtual sahifalarda berish mumkin.
- Bo'sag'a kuchlanishi formulasi `e*U = h*c/lambda` sifatida yoziladi; zamonaviy LEDlar uchun bu faqat taxminiy bog'liqlik.

## 7,8-L. Erkin elektromagnit tebranishlar

- So'nish koeffitsiyenti `gamma = R / (2L)` bo'lishi kerak.
- `LC` ko'paytmasining birligi `s^2`; PDF jadvvalida `s^-2` deb yozilgan bo'lishi mumkin.
- O'lchangan `Delta t = 0.824 s` va nazariy `LC = 0.02 s^2` qiymatlari farq qiladi; sababi induktivlikning tokka bog'liqligi. Simulyatsiyada buni modelga kiritish yoki xato sifatida tushuntirish kerak.

## 9,10-L. Diod tasnifnomasi

- Fayl nomi "Diod tasnifnomasi", lekin mazmuni `n-p-n` va `p-n-p` tranzistorlarning `BE`, `BK` va `KE` o'tishlarini diod kabi tekshirish.
- PDFda faqat chekka holatlar uchun namunaviy qiymatlar bor (`U ~ 0.7 V`, `I ~ 5 mA`; teskari yo'nalishda `U = 2 V`, `I = 0`). To'liq VAX jadvali yo'q.

## 11-L. Va, Yoki, Emas

- Sarlavhada `YOKIEMAS` yozilgan, lekin ishda `XYOKI` (exclusive OR) tushuntirilgan.
- `EMAS` amali bo'limida ulanish natijasi xato yozilgan: `EMAS` chiqishi `XYOKI` ga emas, `CHIQISH` ga ulanadi.
- Inkor qilish qonunlarida PDF matnida inkor belgisi ko'rinmaydi; to'g'ri qonunlar `a AND NOT a = 0` va `a OR NOT a = 1`.
- "chinlik jadvali" ifodasi "haqiqat jadvali" (truth table) bo'lishi kerak.
- Sahifa 1 da PDF shablonidan qolgan inglizcha satr bor: `Set the correct author code and P number.`

## 12-L. Tranzistorli kuchaytirgich

- Kuchaytirish formulalari PDFda rasm/vektor sifatida joylashgan; matn qatlami ularni to'liq bermaydi.
- `K_u = deltaU_chiq / deltaU_kir`; `K_i = I_chiq / I_kir`; `K_p = P_chiq / P_kir` bo'lishi kerak.
- Kuchlanish bo'yicha kuchaytirish `K_u ~ R_C / R_E` taxminiy formulasi faqat `R_C << beta * R_E` shartida ishlatiladi.
- Namuna natijalar: `U_BE = 0.57 V`, `U_CE = 4.5 V`; emitter kondensatorisiz `K_u ~ 10.5`, kondensator bilan `K_u ~ 144`.

## 13,14-L. Maydoni transiztor

- Fayl nomi "maydoniy tranzistor", lekin mazmuni qo'sh qutibli (bipolyar) tranzistor statik xarakteristikalari.
- Matnda `n-p-n` deyilgan bo'lsa-da, aktiv rejim tushuntirilishi `p-n-p` va `n-p-n` uchun bir-biriga qarama-qarshi qutbiylikka ega; ikkala holatni ham to'g'ri belgilash kerak.
- PDF ES-4 stendi va MP42 tranzistorini eslatadi; tayyor o'lchov jadvallari yo'q. Virtual model uchun parametrlarni alohida tasdiqlash kerak.
- `alpha = dI_k/dI_e | U_k=const` (0.900–0.997 oralig'i) va `beta = dI_k/dI_b | U_k=const` (odatda `beta >> 1`) formulalari to'g'ri; lekin `beta = alpha/(1-alpha)` yaqinlashuvi faqat `alpha ~ 1` bo'lganda aniq.

## Qo'shimcha e'tirozlar

- Ba'zi PDFlarda formulalar, sxemalar va rasmlar matn qatlami sifatida ajralmaydi; implementatsiyada ularni alohida rasm sifatida qayta tiklash kerak.
- `mavzular_Bo_yicha_pdflar/` papkasi litsenziya uchun himoyalangan manba; saytga PDF matni yoki rasmlarini ko'chirish mumkin emas.
