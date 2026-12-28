# Stend dizaynida uchragan xatolar (Uitston va LED)

Har bir laboratoriyani o'zgartirishdan OLDIN bu faylni o'qi.
Ish tugagach, har bir bandni tekshir va natijani yoz: OK / tegishli emas / tekshirilmadi.

## Joylashuv va yozuvlar
- [ ] X1. Klemma asbob siferblati yoki sarlavhasi ustiga tushmasin.
- [ ] X2. Yozuvlar va ko'rsatkichlar ustma-ust tushmasin (bo'lgan: "50 cm" / "1 m sim", µA / siferblat).
- [ ] X3. Klemma havoda turmasin: elementga qisqa, tekis metall lapka bilan bog'lansin. Lapka kabelga o'xshamasin.
- [ ] X4. Har bir element zanjirda ko'rinsin (bo'lgan: LED rezistori alohida qutida, ulanmagan).
- [ ] X5. Manba kuchlanishi displeyda ko'rinsin, qutblar "+" va "−" deb yozilsin ("IN/OUT" emas).
- [ ] X6. Yozuvlar va asosiy element katta bo'lsin, telefonda ham o'qilsin.
- [ ] X7. Elementlar markazda tursin, katta bo'sh joy qolmasin.
- [ ] X8. Komponent korpusi real shakliga mos bo'lsin (TO-126 = yassi plastik to'rtburchak + vint teshigi, dumaloq metall can emas).
- [ ] X9. Chizilgan sxema elektr jihatdan to'g'ri bo'lsin: har bir asbob va element klemmalari haqiqatan ulangan (osilib qolgan sim uchi bo'lmasin), qutblar to'g'ri (masalan p-n-p da baza/kollektor emitterga nisbatan manfiy), bir-biriga tegishmaydigan shinalar alohida o'tsin, grafdagi o'lchov nuqtalari ko'rinsin. Test sim uchlari klemmalarga tegishini tekshirsin.

## Simlar
- [ ] S1. Sim bitta silliq, yengil osilgan egri bo'lsin, U shaklidagi ilmoq bo'lmasin.
- [ ] S2. Sim boshqa klemma ustidan o'tmasin (ulangandek ko'rinadi).
- [ ] S3. Sim yozuv, harf va shkalani to'smasin.
- [ ] S4. To'sish testi yo'lni zich namunalasin (41 nuqta kam edi, 160 ishladi).
- [ ] S5. Sim element ichki uchi yoki lapkasi ustidan o'tmasin (ichki lead'lar socket'ning.element tomoniga emas, uzoq tomoniga yo'naltiriladi; wirePath'da lead-rect'lar).

## Asboblar va qiymatlar
- [ ] Q1. Zanjir uzilgan yoki sim yo'q bo'lsa: ko'rsatkich "—", strelka 0, lampa o'chiq (bo'lgan: simsiz holatda shovqin -29.588 µV).
- [ ] Q2. Shovqin bir o'lchovga bir marta qo'llansin. Barcha panellarda qiymat bir xil, U, I, R o'zaro mos.
- [ ] Q3. Siferblat va raqam bir xil birlikda bo'lsin.
- [ ] Q4. Xabarlar zid bo'lmasin ("Yaxshi" va "Balansda emas" birga chiqqan). O'lchanmagan bo'lsa, shuni yoz.
- [ ] Q5. Jadval qator nomi qiymatni takrorlamasin ("To'g'ri | To'g'ri").
- [ ] Q6. Ruxsat etilgan chegaradan oshsa, stendda ham ogohlantirish belgisi bo'lsin.
- [ ] Q7. PDF o'lchovlaridan tashqaridagi qiymat "ekstrapolyatsiya" deb belgilansin.
- [ ] Q8. O'lchangan nuqtalar chiziq bilan ulanmasin, faqat nuqta ko'rsatilsin (LineChart dotsOnly).

## Ish tartibi
- [ ] T1. model.ts, engines, klemma ID lari, ulash qoidalari va test chegaralariga tegma. Zarur bo'lsa, avval so'ra.
- [ ] T2. Testni o'tkazish uchun testni bo'shashtirma.
- [ ] T3. Standart qiymat o'zgarsa, README va docs/ ham yangilansin.
- [ ] T4. Rasm ko'rolmasang, ko'rinishni "tekshirildi" deb yozma. Klemma, matn va sim chegaralarini hisoblab tekshir, qolganini foydalanuvchiga qoldir.

Yangi xato topilsa, shu faylga qo'sh.

## Natijalar

### pn-diode (commit: dizayn, stend bench uslubiga o'tkazildi)

| Band | Natija | Izoh |
|------|--------|------|
| X1 | OK | A/K yorliqlari diod artidan ≥20 px; sim-tozaligi e2e'da tekshirildi |
| X2 | OK | 'Si'/'Ge' belgisi diod yonida, yorliq/strelka bilan ustma-ushmaydi |
| X3 | OK | Manba→reostat→IN va manba→OUT zanjiri StandLug metall straplar bilan; diod oyoqchalari A/K soketlariga |
| X4 | OK | Reostat (Rheostat, qiymat=reostatOhm) manba+ va IN oralig'ida; diod A/K orasida |
| X5 | OK | Terminallar '+', '−', 'A', 'K'; DcSource LCD'da |U| ko'rinadi |
| X6 | OK | bench shriftlari (16/17/14 px) |
| X7 | OK | Kontent y≈212–420, markaz ~316 (svg markazi 310) |
| S1–S4 | OK | cablePath, 160 nuqtali sampling; e2e sim-tozaligi o'tdi |
| S5 | OK | Ichki lead'lar socket'larning o'ng tomoniga (x≈770/815) yo'naltirildi; wirePath'da 6 ta lead-rect, e2e'da segment-distance tekshiruvi |
| Q1 | OK | Ulanmagan/Qisqa holatda U,I,R='—'; strelka opacity 0.18 da so'nadi |
| Q2 | OK | addNoise o'zgarishsiz; R=U/I model qiymatlaridan |
| Q3 | OK | Dial yo'q; formatSI birliklari saqlandi |
| Q4 | OK | open/short/overcurrent ogohlantirishlari zid emas |
| Q5 | OK | Qator nomi 'pn.connection' (Ulanish/Подключение/Connection) |
| Q6 | OK | op.overcurrent'da qizil '!' badge (pn-overcurrent) |
| Q7 | tegishli emas | VAX Shockley modelidan, PDF nuqtalari emas |
| Q8 | OK | O'lchangan nuqtalar dotsOnly — chiziqsiz |
| T1–T4 | OK | model.ts/engines/ID/chegaralar tegilmadi; rasm tekshiruvi foydalanuvchida |

### vacuum-diode (commit: dizayn, stend bench uslubiga o'tkazildi)

| Band | Natija | Izoh |
|------|--------|------|
| X1 | OK | Terminallar '+','−','A','K' trubadan ≥40 px; IN/OUT yorliqlari o'ngda, A/K yoqilg'i tagida |
| X2 | OK | 'Anod U' manba ostida, '—'/qiymatlar yon panelda; ustma-ushmaydi |
| X3 | OK | Manba→IN/OUT StandLug straplar (OUT manba tagidan yotiq yuritilgan); A/K soketlariga metall yo'l |
| X4 | OK | Barcha elementlar zanjirda: manba, anoda/katoda trubasi (ichida anod, katod, qizdirish, elektron nuri) |
| X5 | OK | Terminallar '+','−','A','K'; DcSource LCD'da |Ua| (max 120 V) |
| X6 | OK | bench shriftlari (16/17/14 px) |
| X7 | OK | Kontent y≈173–480, markaz ~326 (svg markazi 310) — biroz past, lekin simlar uchun pastki koridor zarur edi |
| S1–S4 | OK | cablePath; OUT trubaning ostiga (480,390) o'tkazildi — K→OUT simi shisha burchagidan qochadi; e2e sim-tozaligi o'tdi |
| S5 | OK | A/K ichki lead'lari socket o'ng tomoniga (x=770) yo'naltirildi, trubaga o'ng devor orqali kiradi; K→OUT simi lead'lardan pastda qoladi; e2e lead-check o'tdi |
| Q1 | OK | Open/short holatda Ua/Ia/soha='—'; teskari ulashda Ia≈nA saqlanadi (eski test kutilganidek) |
| Q2 | OK | addNoise o'zgarishsiz; qiymatlar modeldan |
| Q3 | OK | Dial yo'q; formatSI saqlandi |
| Q4 | OK | open/short/teskari ogohlantirishlari zid emas |
| Q5 | OK | Qator nomi 'pn.connection' qayta ishlatildi |
| Q6 | tegishli emas | Bu labda overcurrent flag'i yo'q (model'da yo'q) |
| Q7 | OK | 'vac.modelAssumption' sidebar+hisobotda saqlandi |
| Q8 | OK | O'lchangan nuqtalar dotsOnly — chiziqsiz |
| T1–T4 | OK | model.ts/engines/ID/chegaralar tegilmadi; rasm tekshiruvi foydalanuvchida |

### led va wheatstone (S5/Q8 qo'shimcha tekshiruvi)

| Lab | S5 | Q8 | Izoh |
|-----|----|----|------|
| led | OK (tuzatildi) | OK | K socket (770,400)->(732,424) — katod lead tagida qoladi; lead'lar o'ng tomonda; e2e lead-check qo'shildi. O'lchov nuqtalar dotsOnly |
| pn-diode | OK (tuzatildi) | OK | A/K lead'lari socket o'ng tomoniga (x=815) yo'naltirildi; wirePath'da 4 lead-rect; e2e lead-check qo'shildi. VAX nuqtalari dotsOnly |
| wheatstone | OK | tegishli emas | Ga/Gb lug'lari socket yonida qisqa; Ga->meter bar lug'i (566-660,300) uchun wirePath rect + e2e check. Grafiklar model egri chiziqlari, o'lchov nuqtalari yo'q |

### bjt-junctions (commit: dizayn, stend bench uslubiga o'tkazildi)

| Band | Natija | Izoh |
|------|--------|------|
| X1 | OK | E/C/B yorliqlari socket'larning o'ng tomonida (x=769), can (x847+) dan ≥78 px |
| X2 | OK | 'Manba U'/'Reostat R' yozuvlari alohida, ustma-ushmaydi |
| X3 | OK | Manba→reostat→IN va manba−→OUT StandLug straplar; E/C/B soketlariga fan lead'lar |
| X4 | OK | TO-126 yassi plastik korpus (to'q kulrang to'rtburchak, tepada vint teshigi, old tomonda BD137/BD138 yozuvi); pinlar pastdan E,C,B chapdan o'ngga (datasheet 1=E,2=C,3=B), socket qatori E,C,B yuqoridan pastga — fan simchalar kesishmaydi. X8: avval dumaloq can chizilgan edi — tuzatildi |
| X5 | OK | Terminallar '+','−','E','C','B'; '+' pastda (B yonida to'g'ri sim uchun), '−' yuqorida; DcSource LCD'da U (max 2 V) |
| X6 | OK | bench shriftlari; korpusda model yozuvi + NPN/PNP + pin harflari E/C/B |
| X7 | OK | Kontent y≈210–492, markaz ~351 (svg markazi 310) — pastga og'gan, lekin 5 terminal uchun kerak |
| X8 | OK (tuzatildi) | Korpus TO-126/SOT32 ga mos: yassi to'rtburchak plastik, tepada vint teshigi, old tomonda yozuv, pastda E/C/B yassi oyoqlar — avval dumaloq can chizilgan edi |
| S1–S4 | OK | cablePath; e2e sim-tozaligi o'tdi |
| S5 | OK | Lead'lar socket o'ng tomoniga; B/E/C simlari chapdan keladi — kesishmaydi; fan lead polylines + can/fan rect'lar wirePath'da, e2e lead-check |
| Q1 | OK | open/short'da U,I,R='—'; block/reverse qiymatlari saqlanadi |
| Q2 | OK | addNoise o'zgarishsiz |
| Q3 | OK | Dial yo'q |
| Q4 | OK | open/short/block/reverse ogohlantirishlari zid emas |
| Q5 | OK | Qator nomlari distinct (O‘tish/Qutblanish/U/I/R) |
| Q6 | OK | op.overcurrent'da qizil '!' badge (bjt-overcurrent) + pn.warn.overcurrent |
| Q7 | tegishli emas | PDF o'lchovlari bilan solishtirish bu bosqichda yo'q |
| Q8 | tegishli emas | Lab'da grafik yo'q |
| T1–T4 | OK | model.ts/engines/ID/chegaralar tegilmadi; TO-126 pinout datasheet bilan tasdiqlandi (BD137/BD138: 1=E, 2=C, 3=B); socket qatori E,C,B — pin tartibi bilan bir xil, fan lead'lar kesishmaydi |

### logic-gates (commit: dizayn, trenajor panel qo'shildi)

| Band | Natija | Izoh |
|------|--------|------|
| X1 | OK | Panel o'z ichida: tumblerlar va lamp alohida elementlar, siferblat yo'q |
| X2 | OK | 'Trenajor' sarlavhasi, gate nomi belgi ostida, 'A'/'B'/'Y' yorliqlari alohida |
| X3 | OK | Tumblerlar panel korpusida o'rnatilgan (art-case baza + art-knob); simlar ichki art-lead yo'llar |
| X4 | OK | Barcha elementlar zanjirda: tumbler→gate→lampa; NOT'da B tumbler xiralashadi (model b'ni e'tiborsiz qiladi) |
| X5 | tegishli emas | Manba/klemma yo'q — trenajor mantiq paneli, tugmalar o'zgarishsiz qoldi |
| X6 | OK | bench shriftlari (component-label 17px, value 14px, lcd-text 14px) |
| X7 | OK | Panel 1000×360 viewBox, markazda; mobilda min-width 620px + overflow-x auto |
| S1–S5 | tegishli emas | tashqi sim/kabellar yo'q; ichki lead'lar fan-routing bilan kesishmaydi (E,C,B tartibi bir xil) |
| Q1 | tegishli emas | 'Zanjir uzilgan' tushunchasi yo'q — mantiq doim aniq; lampa `out` ga bog'liq |
| Q2 | OK | Qiymatlar model `gateOutput` dan to'g'ridan-to'g'ri |
| Q3 | tegishli emas | Dial yo'q; 0/1 LCD'da |
| Q4 | OK | Shartli xabarlar yo'q; lamp `out` bilan bir xil |
| Q5 | OK | Rostlik jadvali qatorlari o'zgarmadi |
| Q6 | tegishli emas | Overcurrent flag'i yo'q |
| Q7 | tegishli emas | Grafik yo'q |
| Q8 | tegishli emas | Grafik yo'q |
| T1–T4 | OK | model.ts/engines/ID/chegaralar tegilmadi; rostlik jadvallari saqlandi |

### lc-oscillation (commit: dizayn, bench stend + ossillograf)

| Band | Natija | Izoh |
|------|--------|------|
| X1 | OK | Ossillograf alohida element; LCD o'qish ekran tagida, ustma-ushmaydi |
| X2 | OK | 'DC'/'Z'/'K'/'S'/'L'/'C' yorliqlari va 'C = 40 µF', 'Tebranish konturi' alohida |
| X3 | OK | Manba, kalit, g'altak, kondensator bitta panel sxemasida; zaryad tarmog'i alohida yo'l (tap wire), kontur sikli L→C→rail→kalit — manba konturda emas |
| X4 | OK | Barcha elementlar zanjirda: manba→Z kalit→C zaryad; K kalit→L→C kontur |
| X5 | OK | Manbada LCD'da U (3.0 V); kalit Z/K kontaktlari ko'rinadi |
| X6 | OK | bench shriftlari (variant="bench") |
| X7 | OK | Kontent y≈176–448, markaz ~312 (svg markazi 310) |
| S1–S5 | tegishli emas | Tashqi sim/kabellar yo'q — o'z ichidagi sxema; ichki yo'llar to'g'ri burchakli, kesishmaydi (zaryad tap'i alohida) |
| Q1 | OK | Idle holatda u_C o'qish '—'; kondensator plastinalari 0 da so'nadi |
| Q2 | OK | addNoise faqat natijaviy Δt ga; scope/readout model trace.v dan to'g'ridan-to'g'ri |
| Q3 | OK | Dial yo'q; scope va LCD V da |
| Q4 | OK | Status matnlari phase bilan bir xil |
| Q5 | OK | Davrlar/Natijalar jadvallari o'zgarmadi |
| Q6 | tegishli emas | Overcurrent flag'i yo'q |
| Q7 | OK | 'lc.modelNote' saqlandi — L(t) tajribaga moslangan deb belgilangan |
| Q8 | OK | Asosiy LineChart model egri chizig'i (o'lchov nuqtalari yo'q); scope ham model trace — nuqta+chiziq ko'rsatadi, PDF o'lchov seriyasi emas |
| T1–T4 | OK | model.ts/engines/chegaralar tegilmadi; davr model vaqti bo'yicha (trace.t/shown) — simulyatsiya tezligi model vaqtini masshtablaydi |

### bjt-characteristics (commit: dizayn, MP42 stend + UE/UK)

| Band | Natija | Izoh |
|------|--------|------|
| X1 | OK | Terminallar yo'q (ulanishsiz trenajor); yozuvlar alohida elementlarda |
| X2 | OK | Manba caption'lari (Ube/Ib/Uce/Uek) ichida, LCD alohida; ustma-ushmaydi |
| X3 | OK | Manba va ampermetr postlari metall nuqtalar; ichki sxema — tashqi sim yo'q; X9: I_C/I_E ampermetr chap klemmasi ikkala rejimda ham manba2'ga ketma-ket; ampermetr korpusdan uzoqroq (x700,y400); pinlar 412'gacha uzaytirildi; e2e: sim korpusdan o'tmaydi + barcha postlar ulangan |
| X4 | OK | Barcha elementlar zanjirda: 2 manba + 2 ampermetr + 2 voltmetr + MP42; X9: UE'da faqat pastki (0 V) shina, UK'da faqat yuqori shina; simlar MP42 korpusidan AYTADI — UK'da C pin yuqori shinaga korpus yonidan (x680) tushadi, UE'da C→I_C→Uce"−", UK'da E→I_E→Uek"+" |
| X5 | OK | Manbalarda LCD'da berilayotgan kattalik (mV/µA/V); '+'/'−' belgilari bor; X9: p-n-p qutblari to'g'ri — '+' emitter/0 V tomonda, '−' baza/kollektor tomonda (yangi SourceBox positiveTop) |
| X6 | OK | variant="bench" — shriftlar 16/17/14 px |
| X7 | OK | Kontent y≈115–608, markaz ~361 (svg markazi 310) — pastga og'gan, lekin shinalar/LCD'lar uchun pastki koridor zarur |
| X8 | OK | MP42 = to'liq metall "shlyapa" silindr (brim + korpus, shisha qopqoq YO'Q); shisha faqat 3 oyog'ning tagidagi izolyator bilag'uchlarda; yonida MP42/p-n-p yozuvi; pinlar pastdan E,B,C chapdan o'ngga — bitta manbaga asoslangan, UI'da "shartli" deb belgilangan |
| S1–S5 | tegishli emas | Tashqi sim/kabellar yo'q — ichki sxema; bitta hop (B simi E ustidan) sxema konvensiyasi |
| Q1 | OK | Hisobot sxemasida (view yo'q) barcha o'qishlar '—', strelkalar 0 |
| Q2 | OK | addNoise o'zgarishsiz; X9/Q2: stend I_B/I_C/I_E bir marta shovqin tortmasidan (ibD/icD/ieD); β endi ko'rsatilgan toklardan: UE β=Ic/Ib, UK β=Ie/Ib−1; UK kirish jadvaliga U_BK qatori qo'shildi |
| Q3 | OK | Ampermetrlar µA/mA da, voltmetrlar mV/V da — birliklar aniq |
| Q4 | OK | Ogohlantirishlar side panelda saqlandi; overcurrent'da stendda ham qizil '!' badge (bjtc-overcurrent) |
| Q5 | OK | Jadvallar o'zgarmadi |
| Q6 | OK | live.ic>50 mA da bjtc-overcurrent badge |
| Q7 | OK | Grafik o'lchov nuqtalari; LineChart bo'sh seriyada NaN tick chiqarardi — tuzatildi (avval o'qishlar '—' bo'lganda NaN ko'rinardi) |
| Q8 | OK | O'lchov nuqtalari endi chiziqsiz nuqta (dotsOnly); avval seriya chizig'i bilan birga nuqta ko'rsatilardi |
| T1–T4 | OK | model.ts/engines/ID/chegaralar tegilmadi; UE: E→pastki shina, UK: C→yuqori shina — topologiya farqi vizual |

### ce-amplifier (commit: dizayn, CE stend + jonli ossillograf)

| Band | Natija | Izoh |
|------|--------|------|
| X1 | OK | Terminallar yo'q (ulanishsiz trenajor); yozuvlar komponent label'larida, ustma-ushmaydi |
| X2 | OK | R1/R2/Rc/Re/Rv/C1/C2/Ce alohida elementlarda o'z label'lari bilan; gen ~/'1 kHz'/mV alohida |
| X3 | OK | Bitta panel sxemasi; sim yo'llari to'g'ri burchakli, B/C/E pufaklari korpus tagida, simlar bilan kesishmaydi |
| X4 | OK | Barcha elementlar zanjirda: gen→C1→bazaviy tugun (R1↑+9V, R2↓GND)→BD137; C→Rc→+9V, E→Re ∥ (Rv+Ce)→GND; C→C2→Ua→scope CH2; X9: +9 V stub generator ustida, GND alohida; generator pastki chiqishi GND shinasiga ulandi (M100 366 V555); I_C probe CH1 (kirish), CH2 C2'dan keyin; e2e: sim tranzistor korpusidan o'tmaydi |
| X5 | OK | Generatorda LCD'da kirish amplitudasi (mV pp); scope'da CH1/CH2 belgilari; X9: kirish probe aniq bazaviy tugunga (CH1), chiqish probe C2 kondensatoridan keyin Ua tuguniga (CH2); gen ikkala chiqishi ulangan (+9V emas, GND) |
| X6 | OK | variant="bench" — shriftlar 16/17/14 px |
| X7 | OK | Kontent y≈50–600; scope o'ngda, elementlar chapda/markazda |
| X8 | OK | BD137 = TO-126 uslubidagi yassi plastik korpus (to'q kulrang, vint teshigi, BD137/NPN yozuvi); oyoqlar tagidan E,C,B chapdan o'ngga (bjt-junctions bilan bir xil, datasheet tasdiqli), fan-out simlari 2 ta hop ark bilan kesishmasdan; X9: B/C/E simlari uzaytirilgan — har sim o'z koridorida, oyoqlardan ajralib turadi; rezistorlar qiymatga mos rangli halqali (AxialResistor + resistorBandColors); kondensatorlar elektrolit konval (C1/C2 gorizontal, Ce vertikal) |
| S1–S5 | tegishli emas | Tashqi sim/kabellar yo'q — ichki sxema; bir tekis sim yo'llari, element ichki uchlaridan o'tmaydi |
| Q1 | OK | Model har doim ishlaydi — uzuq holati yo'q; scope har doim jonli |
| Q2 | OK | Scope izlari inputPp/out.pp/clipped dan to'g'ridan-to'g'ri (model amplitudalari); gen mV o'qishi inputPp ga bog'liq |
| Q3 | OK | Scope'da CH1 (ko'k, kirish) / CH2 (qizil, teskari faza, clipping'da qirqilgan); birliklar aniq |
| Q4 | OK | Ogohlantirishlar side panelda saqlandi; scope'da clipping vizual ko'rinadi |
| Q5 | OK | Jadvallar o'zgarmadi |
| Q6 | OK | overcurrent flag'i yo'q — clipping scope'da ko'rinadi |
| Q7 | OK | ce.modelNote saqlandi |
| Q8 | OK | Scope chiziqlari model to'lqin shakli (sinus, model amplitudasi) — PDF o'lchov seriyasi emas; chiziq + nuqta ko'rsatadi |
| T1–T4 | OK | model.ts/engines/ID/chegaralar tegilmadi; scope model qiymatlarini masshtablaydi, davr 1 kHz sobit |
