# Verify: 12-L Tranzistorli kuchaytirgich (`ce-amplifier`)

Manba: `mavzular_Bo_yicha_pdflar/12-L. Tranzistorli kuchaytirgich.pdf` (8 sahifa).
Tekshiruv sanasi: 2026-12-28, branch `tekshiruv`.

## 0. PDF ni o'qish usuli va cheklovlar

- Matn `pdftotext -layout` bilan olindi. **Barcha formulalar (Ki, Uchiq=ik·Ri, Ukir=ib·Rkir, ΔU=USS, gain nisbatlari) rasmlarda** — vizual tekshirilmadi. Standart kuchaytirish formulalari, `ceSmallSignalGain` ularni implement qiladi.
- 1–6 rasmlar (sxemalar, ossillogrammalar, aChX) rasm — **vizual tekshirilmadi**; 5-rasm (kuchaytirgich sxemasi) sxemaning topologiyasini aniqlash uchun zarur edi — dastur `CE_DEFAULTS` dagi izohlar "PDF fig.5" ga mos ekanini ko'rsatadi, lekin rasm o'zi ko'rilmagan → sxema mosligi **qisman tekshirildi** (komponentlar va qiymatlar matndan, ulanish chizig'i rasmdan).
- PDF da tayyor o'lchov jadvali yo'q — faqat 3.4 bo'limida 4 ta misol qiymat bor.

## 1. Moslik: maqsad, sxema, asboblar, tartib, formulalar

| PDF talabi | Dasturda | Holat |
|---|---|---|
| Maqsad: UE kaskadi, ishchi nuqta, U/I amplitudalar | `ce.goal`; natijalar: UBE/UCE/Ic/Ib, Ku (model/o'lchangan), Ue/Uss, Ua/Uss | mos |
| BD137 NPN + UE sxema (R1=47k, R2=47k var, Rc=10k, Re=1k, Rv=10k+Ce=470µF, C1=47µF, C2=100µF) | `CE_DEFAULTS` — xuddi shu qiymatlar; sxemada barchasi chizilgan | mos |
| Vcc=9 V | `vcc: 9` | mos |
| Ishchi nuqta: 47k pot bilan simmetrik chiqish | `r2` NumberInput 500 Ω–47 kΩ; default 5.9 kΩ → UCE=4.50 V ≈ Vcc/2 | mos |
| Ossillograf 2 kanal (CH1 kirish, CH2 chiqish, AC) | `Scope` komponenti — CH1 ko'k, CH2 qizil, inverted output | mos |
| Funksional generator f=1 kHz | Sxemada "~ 1 kHz" generator bloki (fiks, mos) | mos |
| DC o'lchov: UBE=0.57 V, UCE=4.5 V | `vbe=0.5710`, `vce=4.5036` | mos |
| AC: Ue,ss=0.44 → Ua,ss=4.6, Ku≈10.5 (Rv=10k) | `gain=10.12`, out.pp=4.45 V, Ku_meas=10.12 | mos (−3.6%) |
| AC: Ue,ss=43 mV → Ua,ss=6.2, Ku≈144 (Rv→0) | `gain=147.3`, out.pp=6.33 V, Ku_meas=147.3 | mos (+2.3%) |
| Faza 180° teskari | `trace(outputPp, invert=true)` — CH2 teskari chiziladi | mos (vizual) |
| Qirqilish (clipping) | `outputAmplitude` headroom modeli + `ce.warn.clip` + clipped sinus | mos |
| To'yinish/cutoff ogohlantirishlari | `ce.warn.saturation` (UCE<1 V), `ce.warn.cutoff` (UCE>Vcc−1) | qo'shimcha |
| Emitter Rv bilan Ku o'zgaradi | `reVar` 0–10 kΩ; gain 10.1→147.3 monoton | mos |
| Jihozlar (panel, rezistorlar, kondensatorlar, generator, ossillograf) | Virtual stend — hammasi chizilgan | mos |

**Bosqichlar:** PDF ning a)–d) tartibi (ishchi nuqta → DC o'lchov → AC amplituda → Rv bilan Ku) UI da alohida qadamlar sifatida yo'q — bitta `ce.instructions` qatori. README ga qo'shildi.

**UI'da yo'q mashqlar:**
- **AChX (amplituda-chastota xarakteristikasi)** — nazorat savoli 4 da so'raladi ("Kuchaytirgichni AChXni chizing"); dasturda chastota o'zgartirish/AChX grafigi yo'q (generator f=1 kHz fiks). Mashq emas, savol — lekin qamrov bo'shligi sifatida qayd etildi.
- 3.4 dagi aniq qiymatlar jadvali yo'q — natijalar paneli bitta qiymat to'plamini ko'rsatadi (Rv o'zgarganda yangilanadi), eski o'lchovlarni solishtirish uchun hisobot ketma-kellikda saqlanadi.

## 2. Qiymatlar — PDF vs dastur (koddan)

| Ko'rsatkich | PDF qiymati | Dastur qiymati | Farq | Baho |
|---|---|---|---|---|
| UBE (ishchi nuqta) | 0.57 V | 0.571 V | +0.2% | mos |
| UCE (ishchi nuqta) | 4.5 V | 4.504 V | +0.1% | mos |
| Vcc/2 simmetriya | ~Vcc/2 | 4.504 ≈ 4.5 | — | mos |
| Ib | (yo'q) | 3.91 µA | — | model |
| Ic | (yo'q) | 0.408 mA | — | model |
| c) Ue,ss kirish | 0.44 V | (input param) | — | — |
| c) Ua,ss chiqish | 4.6 V | 4.452 V | −3.2% | mos |
| c) Ku = Ua/Ue | ~10.5 | 10.12 | −3.6% | mos (±5% test) |
| d) Ue,ss kirish | 43 mV | (input param) | — | — |
| d) Ua,ss chiqish | 6.2 V | 6.334 V | +2.2% | mos |
| d) Ku | ~144 | 147.3 | +2.3% | mos (±5% test) |
| Faza | 180° | inverted trace | — | mos |
| Qirqilish | (PDF da signal buzilmasligi talab qilinadi) | `clipped` flag + trapezoidal-ish cap | — | mos |

**Eslatma:** PDF c) dagi "Ku≈10.5" — `Rc/(Re+Rv)` taxminiga to'g'ri keladi (10k/909Ω≈11); d) dagi "Ku≈144" — bypassed Re bilan gm·Rc≈147. Dastur bu ikki rejimni ham reproduksiya qiladi (Rv=10k → 10.1, Rv→0 → 147.3).

## 3. Alohida tekshiruvlar

- **U_BE / U_CE ishchi nuqtasi:** `solveCeOperatingPoint` — 2-o'zgaruvchili Newton (BJT Ebers-Moll). vbe=0.571 V (Si BD137 uchun tipik), vce=4.50 V — PDF ning "simmetrik" talabiga mos (vc=4.92, ve=0.41 → swing up=4.08/down=4.20 V — deyarli simmetrik).
- **Kuchaytirish:** `ceSmallSignalGain` — gm=15.8 mS, rpi=6.6 kΩ, ro=256 kΩ, rth=5.2 kΩ, rin=5.0 kΩ; `degeneration` va `vbFactor` atrofiy hisoblar bilan. gainMin=10.1, gainMax=147.3 — PDF oralig'iga tushadi.
- **Faza teskariligi:** sxema va Scope'da CH2 `invert=true` bilan chiziladi; 180° ko'rsatiladi. Hisobotda matn yo'q — vizual.
- **Signal qirqilishi:** `outputAmplitude` — ideal=Ku·Ue_pp, headroom=2·min(vcc−vc, vce−0.3). Rv→0, Ue=120 mV → ideal 17.7 V → clipped 8.17 V pp, `Ku (o'lchangan)`=68.1 (ideal 147 dan tushgan) — clipping model to'g'ri ishlaydi; `ce.warn.clip` + truncated sinus.

## 4. Talaba uchun namunalar

**Namuna 1 — ishchi nuqta (PDF b):**
- Standart holat (R2=5.9k, Rv=10k, Ue=40 mV): UBE=0.57 V, UCE=4.50 V, Ic=0.41 mA — PDF b) bilan solishtirish.

**Namuna 2 — kichik signal Ku≈10 (PDF c):**
- Rv=10 kΩ (maks), Kirish Ue,ss=440 mV → Chiqish Ua,ss≈4.45 V, Ku(o'lchangan)=10.1 — PDF c) (0.44/4.6/10.5) bilan mos.

**Namuna 3 — katta Ku≈147 va clipping (PDF d + qo'shimcha):**
- Rv=0, Kirish Ue,ss=43 mV → Ua,ss≈6.33 V, Ku=147 — PDF d) (43 mV/6.2 V/144) bilan mos.
- Kirish 120 mV → clipping ogohlantirishi + buzilgan sinus — "signal buzilmasdan kuchaytiriladigan chegarasi" tushunchasi.

## 5. Farqlar tasnifi

- **Dastur xatosi:** yo'q.
- **PDF xatolari:** (a) formulalar rasmlarda — vizual tekshirilmadi; (b) 5-rasm sxemasi vizual tekshirilmadi — komponent mosligi matndan; (c) "5.4-rasm" havolasi PDF da 4-rasmni nazarda tutadi (imlo/raqam xatosi ehtimoli); (d) "kucaytirgich", "kuchytirish", "Uass" kabi imlo.
- **Taxmin:** BD137 parametrlari (Is=1e-13, β=100, VAF=100) datasheet yo'qligi uchun tanlangan — `model.ts`/`ce.modelNote` da ochiq; gain analitik kichik-signal model (to'liq waveform sim yo'q — clipping soddalashtirilgan amplitude cap); R2 default 5.9k simmetrik nuqtani topish uchun tanlangan.
- **Tekshirilmadi:** PDF rasmlari 1–6 (sxemalar, ossillogrammalar), formulalar.

## 6. Tekshirishlar

- `npx vitest run src/labs/ce-amplifier` — 8/8 test (PDF nuqtasi, Ku 10.5/144 ±5%, monotonic Rv, clipping).
- `npx playwright test e2e/ce.spec.ts` — 2/2.
- i18n: `ce.*` 20 kalit × 3 til — identik.
- **Qayd etilgan bo'shliqlar:** AChX mashqi yo'q; bosqichlar yo'q (README); PDF rasmlari vizual tekshirilmadi.
