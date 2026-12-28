# Virtual elektronika laboratoriyasi / Virtual Electronics Laboratory

**O'zbekcha** | [English](#english)

## Maqsad

Talabalar uchun brauzerda ishlaydigan statik elektronika laboratoriyasi:
9 ta virtual stend (Wheatstone ko'prigi, vakumli va yarim o'tkazgichli
diodlar, LED, LC tebranishlar, tranzistor ulanishlari, mantiq elementlari,
CE kuchaytirgich, BJT xarakteristikalari). Har birida sxema, boshqaruv,
o'lchovlar, grafik va hisobot bor. Backend yo'q — to'liq statik
(Vite + React + TypeScript).

## Ishga tushirish

```bash
pnpm install
pnpm dev        # http://localhost:5173
pnpm build      # tsc + vite build -> dist/
pnpm preview    # build ni lokal ko'rish
pnpm test       # vitest unit testlar
pnpm test:e2e   # playwright e2e + 390px mobil testlar
```

## Loyiha tuzilishi

- `src/labs/<lab-id>/` — har bir laboratoriya alohida plagin:
  `model.ts` (hisob), `*Lab.tsx` (UI), `model.test.ts`.
- `src/engines/` — umumiy fizik model engine'lari (`physics/bjt.ts`,
  `physics/diode.ts`, `circuit/mna.ts` va h.k.).
- `src/core/` — i18n (`i18n.tsx`, uz/ru/en), `labRegistry.ts`,
  umumiy komponentlar (`TerminalStand`, `LineChart`, `ReportView`...).
- `e2e/` — Playwright spec'lar; `e2e/mobile.spec.ts` dagi `LABS`
  massivi har bir lab uchun 390px tekshiruvini o'z ichiga oladi.
- `docs/<lab-id>-check.md` — har bir lab uchun PDF bilan solishtiruv
  hisobi (model, farqlar, taxminlar).

## Yangi laboratoriya qo'shish

1. `src/labs/<id>/` ichida `model.ts` + `<Name>Lab.tsx` + `model.test.ts`.
2. `src/core/labRegistry.ts` ga lazy import + `LabManifest` yozuvi qo'sh.
3. `src/core/i18n.tsx` da `labs.<id>.title/desc` va barcha `<id>.*`
   kalitlarni **uch tilda** (uz/ru/en) qo'sh.
4. `e2e/<id>.spec.ts` yoz va `e2e/mobile.spec.ts` `LABS` ga id qo'sh.
5. `docs/<id>-check.md` — manba PDF bilan solishtiruv.
6. `pnpm test && pnpm test:e2e && pnpm build` — hammasi yashil bo'lsin.

## Taxminiy (datasheet'siz) modellar

Quyidagi parametrlar PDF'da aniq yo'q — hammasi **taxmin** va UI/check
hujjatlarda belgilangan:

| Laboratoriya | Taxmin qilingan narsa |
|---|---|
| wheatstone | Galvanometr ichki qarshiligi 100 Ω va sim 10 Ω (PDF'da yo'q); yashirin Rx ±2% tolerans; default U=1 V |
| vacuum-diode | `Isat`, `a` — PDF jadvalidan fit qilingan, aniq formula emas |
| pn-diode | `Is`, `n`, `Rs` — taxmin |
| led | VAX nuqtalari PDF o'lchovlaridan interpolyatsiya |
| lc-oscillation | `L(t)` saturatsiya qonuni + parametrlar tajribaga (0.824 s) moslangan |
| bjt-junctions | O'tish diod parametrlari taxmin |
| ce-amplifier | BD137 `Is/β/VAF`; sxema qiymatlari PDF rasmidan, 10.5/144 ±5% ichida |
| bjt-characteristics | MP42 `Is/β≈30/VAF` — β sozlanadigan taxmin |
| logic-gates | Elektr model yo'q (sof Bul mantiq); yagona taxmin — VAEMAS=NAND talqini |

Sayt o'quv simulyatoridir — real o'lchov o'rnini bosmaydi.

---

## English

### Purpose

A browser-based static electronics laboratory for students: 9 virtual
stands (Wheatstone bridge, vacuum and semiconductor diodes, LEDs, LC
oscillations, transistor junctions, logic gates, CE amplifier, BJT
characteristics). Each has a schematic, controls, measurements, charts
and a report. No backend — fully static (Vite + React + TypeScript).

### Run

```bash
pnpm install
pnpm dev        # http://localhost:5173
pnpm build      # tsc + vite build -> dist/
pnpm preview    # serve the build locally
pnpm test       # vitest unit tests
pnpm test:e2e   # playwright e2e + 390px mobile checks
```

### Layout

- `src/labs/<lab-id>/` — each lab is a self-contained plugin:
  `model.ts` (math), `*Lab.tsx` (UI), `model.test.ts`.
- `src/engines/` — shared physics engines (`physics/bjt.ts`,
  `physics/diode.ts`, `circuit/mna.ts`, ...).
- `src/core/` — i18n (`i18n.tsx`, uz/ru/en), `labRegistry.ts`,
  shared components (`TerminalStand`, `LineChart`, `ReportView`, ...).
- `e2e/` — Playwright specs; `e2e/mobile.spec.ts` `LABS` array covers
  the 390px check for every lab.
- `docs/<lab-id>-check.md` — per-lab comparison against the source PDF
  (model, deviations, assumptions).

### Adding a lab

1. Create `src/labs/<id>/` with `model.ts`, `<Name>Lab.tsx`,
   `model.test.ts`.
2. Register a lazy import + `LabManifest` in `src/core/labRegistry.ts`.
3. Add `labs.<id>.title/desc` and all `<id>.*` keys in **all three**
   languages in `src/core/i18n.tsx`.
4. Write `e2e/<id>.spec.ts` and add the id to `LABS` in
   `e2e/mobile.spec.ts`.
5. Write `docs/<id>-check.md` comparing against the source PDF.
6. `pnpm test && pnpm test:e2e && pnpm build` must be green.

### Approximate (no-datasheet) models

These parameters are not given in the PDFs — all are **assumptions**,
labeled in the UI and check docs:

| Lab | Assumed values |
|---|---|
| wheatstone | galvanometer internal 100 Ω and wire 10 Ω (not in PDF); hidden Rx ±2% tolerance; default U=1 V |
| vacuum-diode | `Isat`, `a` — fitted to the PDF table, not an exact formula |
| pn-diode | `Is`, `n`, `Rs` — assumed |
| led | V-I points interpolated from PDF measurements |
| lc-oscillation | `L(t)` saturation law + constants fitted to the 0.824 s experiment |
| bjt-junctions | junction diode parameters assumed |
| ce-amplifier | BD137 `Is/β/VAF`; schematic values from the PDF figure, gains within ±5% of 10.5/144 |
| bjt-characteristics | MP42 `Is/β≈30/VAF` — β is an adjustable assumption |
| logic-gates | no electrical model (pure Boolean logic); only assumption — VAEMAS interpreted as NAND |

This is an educational simulator — it does not replace real measurements.
# electronics_and_schemas
