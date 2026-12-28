# Erkin elektromagnit tebranishlar — PDF bilan solishtiruv

Manba: `mavzular_Bo_yicha_pdflar/7,8-L. Erkin elektromagnit tebranishlar.pdf` (2 sahifa).
Kod: `src/labs/lc-oscillation/model.ts`, `LcOscillationLab.tsx`.

## Model

- C = 40 µF, nominal L = 500 H → nazariy LC = 0.02 s², T = 2π√(LC) ≈ 0.889 s.
- So'nish: γ = R/(2L), R = 700 Ω.
- O'lchamli davr 0.824 s (nazariyadan ~7% qisqa) — model `L_eff(t)` ni tebranish
  amplitudasi qobig'iga bog'laydi: `L = L_nom·(1 − 0.28·A/(A+0.3))`,
  `A(t) = U0·e^(−0,77t)`. Bu PDF dagi tushuntirish bilan bir xil: g'altak o'zagi
  magnit singdiruvchanligi maydon (tok) kuchiga bog'liq, shuning uchun real
  induktivlik nominaldan kichik.
- **Induktivlik modelining manbai**: PDF faqat sifatiy tushuntirish beradi
  (singdiruvchanlik maydon kuchiga, u esa tokka chiziqli bog'liq) — aniq
  `L(i)` formulasi yo'q. Biz `L_eff(t)` saturatsiya-modelini o'zimiz
  kiritdik (amplituda qobig'iga bog'liq induktivlik kamayishi) va uning
  konstantalarini — `L_nom=500 H`, `saturationDepth=0.28`,
  `saturationAmplitudeV=0.3`, `envelopeDecayRate=0.77`, `R=700 Ω` —
  **tajribaga moslab** tanladik: simulyatsiya o'rtacha davri PDF o'lchovi
  0.824 s ga tenglashishi uchun. Ya'ni butun `L(t)` qonuni "model taxminiy"
  va "tajribaga moslangan" deb belgilanadi (UI `lc.modelNote` va shu
  hujjat).
- Simulyatsiya: RK4, dt = 0.2 ms, 6 s.

## O'lchovlar (model vs PDF)

| Parametr | PDF | Model |
|---|---|---|
| O'rtacha Δt | 0.824 s | ≈ 0.822 s |
| LC tajriba | 0.0172 s² | ≈ 0.0172 s² |
| LC nazariya | 0.02 s² | 0.02 s² |
| T nazariya | ~0.89 s | 0.889 s |

`model.test.ts` Δt ni 0.79–0.85 s, LC_exp ni 0.015–0.019 oralig'ida tekshiradi.

## UI

- Kondensator zaryadlash (U = 3 V, sozlanadi) → kalit "konturga ulash" →
  v_C(t) so'nuvchi grafik jonli animatsiya (1×/10×/30×).
- Maksimumlar avto-analiz: bir xil qutblangan positive peak'lar orasidagi
  Δt lar jadvali + o'rtacha; qo'lda "Maksimumni belgilash" ham bor.
- Natijalar: o'rtacha Δt, nazariy T, LC tajriba/nazariya, γ.

## Farqlar / taxminlar

- L, R, saturatsiya chuqurligi va qobiq so'nish tezligi (0.77 s⁻¹) tanlangan
  parametrlar — PDF faqat "yuqori induktivli g'altak" deydi, son yo'q.
- Δt oralig'i 0.79–0.90 s gacha o'zgaradi (amplituda so'ngani sari davr
  uzayadi) — PDF 5 o'lchovda shunga o'xshash tarqalish ko'rsatgan.
- Peak aniqlash ijobiy maksimumlarga asoslangan; |v| maksimumlari T/2 oralig'ida
  bo'lardi — UI da "bir xil qutblangan" deb tushuntirilgan.
- Tekshirilmagan: 1-rasmdagi analog zanjir sxemasi animatsiyasi; shovqin faqat
  o'rtacha Δt ga qo'llanadi.
