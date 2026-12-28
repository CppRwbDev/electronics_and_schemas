# Verify: 7,8-L Erkin elektromagnit tebranishlar (`lc-oscillation`)

Manba: `mavzular_Bo_yicha_pdflar/7,8-L. Erkin elektromagnit tebranishlar.pdf` (2 sahifa, LD Didactic P3.7.1.1a).
Tekshiruv sanasi: 2026-12-28, branch `tekshiruv`.

## 0. PDF ni o'qish usuli va cheklovlar

- Matn `pdftotext -layout` bilan olidi. **Barcha formulalar (I)–(VII) rasmlarda** — Kirchhoff tenglamasi, differensial tenglama, Tomson formulasi `T=2π√(LC)` va `LC=(T/2π)²` matn qatlami sifatida yo'q → **vizual tekshirilmadi**. Tomson formulasi standart ma'lum, `theoreticalPeriod`/`experimentalLC` shu formulani implement qiladi (sonda tasdiqlandi).
- 3-rasm (tajriba qurilmasi) ham rasm — vizual tekshirilmadi.
- PDF da alohida nazorat savollari yo'q; "Baholash-solishtirish" va "Natijalar" bo'limlari bor.

## 1. Moslik: maqsad, sxema, asboblar, tartib, formulalar

| PDF talabi | Dasturda | Holat |
|---|---|---|
| Maqsad: LC kontur, xususiy chastota, I/U o'zgarishini tahlil | `lc.goal`; scope'da u_C(t), LineChart v(t), i(t) modelda | mos |
| Kondensator 40 µF + yuqori induktivli g'altak ketma-ket | `C=40e-6 F`, `L_nom=500 H`; sxemada L va C konturda | mos |
| Kondensatorni 3 V gacha zaryadlash (doimiy manba) | `charge` tugmasi → `phase='charged'`, manba 0.5–10 V (default 3) | mos |
| Kalitni konturga ulash → tebranishlar | `startDischarge` → `simulateLc` (RK4, 0.2 ms qadam) | mos |
| Qo'l sekundomeri bilan ikki maksimum orasidagi Δt ni 5 marta o'lchash | `markPeak` tugmasi — ikki maximumni qo'lda belgilash (`manualDt`); **+ avto pik-tahlil** (`findPositivePeaks`/`measurePeriods`) — PDF dan ortiq | mos |
| Δt o'rtachasi → T=2π√(LC) → LC=(T/2π)² | `average`, `theoreticalPeriod`, `experimentalLC` | mos |
| Nazariya LC vs tajriba LC solishtirish | `theoryLC` vs `expLC` natijalar jadvalida | mos |
| Jihozlar: DC manba ±15 V, analog multimetr, sekundomer, simlar | Virtual sxema + raqamli o'qishlar + scope | mos (soddalashtirilgan) |
| L induktivligi tok kuchiga bog'liq (o'zag magnit singdiruvchanligi) | `coilInductanceAt` — amplitudaga bog'liq saturatsiya modeli (L 500→~373 H boshlang'ichda) | mos (fitted, taxmin) |
| Texnika xavfsizligi | Virtual — qo'llanilmaydi | tegishli emas |

**Bosqichlar:** PDF tartibi (razryadlash → o'rnatish → zaryadlash → ulash → 5 marta Δt o'lchash → manbani uzish) UI da alohida qadamlar sifatida yo'q — tugmalar bor, lekin yo'riqnoma yo'q. README ga qo'shildi.

**UI'da yo'q mashqlar:** yo'q — PDF ning yagona tajribasi (5 Δt o'lchov + LC solishtirish) to'liq qamrab olingan; hatto avto pik-tahlil qo'shilgan. Energiya hisobi (E=½CV²) UI da alohida ko'rsatilmaydi — lekin trace orqali hisoblanadi (pastda).

## 2. O'lchov jadvali — PDF 5 Δt vs dastur

PDF jadvali: Δt o'lchovlari 0.80, 0.84, 0.83, 0.82, 0.83 → o'rtacha **0.824 s**.
Dastur `measurePeriods` natijalari (koddan, `simulateLc(LC_DEFAULTS)`):

| # | PDF Δt, s | Dastur Δt, s | Farq |
|---|---|---|---|
| 1 | 0.80 | 0.7876 | −1.6% |
| 2 | 0.84 | 0.8036 | −4.3% |
| 3 | 0.83 | 0.8234 | −0.8% |
| 4 | 0.82 | 0.8440 | +2.9% |
| 5 | 0.83 | 0.8620 | +3.9% |
| **o'rtacha** | **0.824** | **0.8241** | **+0.01%** |

- Dastur davrlari **monoton o'sadi** (0.788→0.862) — L(t) saturatsiyasi so'nish bilan recovering bo'lgani uchun; PDF ning qo'lda o'lchovlari tasodifiy ±0.02 s sochilishga ega. Ikkalasi ham "o'rtacha 0.824" ni beradi — model fitting maqsadiga erishgan.
- `model.test.ts` `measured average period is close to the PDF value 0.824 s` bilan qamrab olingan.

## 3. Hisoblar — birliklar bilan

| Kattalik | PDF | Dastur (koddan) | Birlik | Farq |
|---|---|---|---|---|
| Nazariy LC = L·C | 0.02 (**"s⁻²"** deb yozilgan — xato) | 0.02 s² = 20 ms² | s² (H·F) | qiymat mos; **PDF birlik xatosi** |
| Tajriba LC = (T̄/2π)² | 0.0172 (shu xato birlik) | 0.017204 s² = 17.2 ms² | s² | +0.02% — fit bo'yicha deyarli aniq |
| T̄ (o'rtacha davr) | 0.824 s | 0.8241 s | s | +0.01% |
| Nazariy T = 2π√(LC) | (formuladagi keltirilmagan) | 0.8886 s | s | — |
| So'nish γ = R/(2L) | (PDF da yo'q) | 0.7 s⁻¹ (R=700 Ω, L=500 H) | s⁻¹ | model qo'shimchasi |
| Amplituda qobig'i decay | eksponensial (rasmda) | `envelopeDecayRate=0.77 s⁻¹` → exp(−0.77·0.824)=0.53 | s⁻¹ | taxmin/fitted |
| Piklar nisbati (V_{k+1}/V_k) | so'nadi | 0.496–0.522 | — | ~exp(−γT)=0.56 ga yaqin |
| Energiya E_C=½CV² | (hisoblanmagan) | ½·40µF·3² = **180 µJ** boshlang'ich; 1-pik ~43 µJ | J | UI da yo'q — modeldan hisoblanadi |
| L(t) | tok kuchiga bog'liq ( sifatiy ) | 372.7 H @t=0 → 487.4 H @6 s | H | taxmin/fitted |

- **PDF xatosi:** "0.02 s⁻²" va "0.0172 s⁻²" — LC ning birligi s² (sekund kvadrati) bo'lishi kerak, s⁻² emas. Dastur `ms²` da to'g'ri ko'rsatadi.
- **PDF xatosi (ehtimoliy):** "Elektr qarshilik nazariya qiymatidan taqriban 0.4% ga kamroq" — nazariy R manbai PDF da ko'rsatilmagan; dastur R=700 Ω fixed (fitted).
- **Taxmin:** L(t) saturatsiya qonuni butunlay fitting (model.ts header'da ochiq yozilgan) — `lc.modelNote` UI da ham bor.

## 4. Talaba uchun namunalar

**Namuna 1 — zaryadlash va ulash:**
- `Manba U = 3`, "Kondensatorni zaryadlash" → scope'da `+3.00 V` doimiy chiziq, plastinkalar yashil.
- "Konturga ulash" → cho'kkan sinusoid; `Simulyatsiya tezligi = 30×` da ~0.7 s da 6 s lik simulyatsiya.

**Namuna 2 — davrlar jadvali:**
- "Davrlar Δt" jadvalida 5 ta davr: 0.788, 0.804, 0.823, 0.844, 0.862 → `O'rtacha Δt = 0.824 s`.
- `Nazariy T = 0.889 s`, `Taj LB = 17.2 ms²` vs `Nazariy LC = 20 ms²` — PDF natijalari bilan solishtirish mumkin.

**Namuna 3 — qo'lda pik belgilash (sekundomer mashqi):**
- "Konturga ulash" → birinchi va keyingi maximumda "Maksimumni belgilash" → `Qo'lda Δt` ko'rsatiladi; avto jadval bilan solishtirish.

## 5. Tekshirishlar

- `npx vitest run src/labs/lc-oscillation` — 5/5 test.
- `npx playwright test e2e/lc.spec.ts` — 2/2.
- i18n: `lc.*` 26 kalit × 3 til — identik.
- **lc.spec beqarorligi tuzatildi:** sabab — test `O'rtacha Δt` qatorida `toContainText('s')` ni kutardi, lekin birlik `s` qiymat `—` bo'lganda ham mavjud; `startDischarge` dagi `simulateLc` (30000 RK4 qadam) sinxron ishlaydi, lekin React render.flush dan oldin `textContent()` o'qilsa `parseFloat('—')=NaN` → `toBeGreaterThan` yiqiladi. Tuzatish: `toContainText(/\d+\.\d{3}/)` bilan raqamli qiymatni kutish (chegara 0.79–0.86 o'zgarmadi); ikkinchi testda bir martalik `textContent` match o'rniga `toHaveText` regex (auto-retry). Model `model.ts` ga tegilmadi.
- PDF rasmlari (formulalar I–VII, qurilma sxemasi) — **vizual tekshirilmadi**.
- **Dastur xatosi:** yo'q. **PDF xatolari:** LC birliklari "s⁻²" (to'g'risi s²); "0.4% kamroq R" manbasi noaniq.
