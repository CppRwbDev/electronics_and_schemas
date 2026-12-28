# Cloudflare Pages ga deploy qilish

Loyiha to'liq statik (Vite + React, backend yo'q). Routing hash asosida
(`# /lab/<id>`), shuning uchun `_redirects` yoki SPA fallback kerak emas —
`dist/` papkasini tayyor holda yuklash kifoya.

## 1. Build

```bash
pnpm install
pnpm build        # tsc --noEmit && vite build -> dist/
```

`dist/` ichida `index.html` + `assets/` (js/css) bo'ladi.

## 2a. Dashboard orqali (eng oson)

1. https://dash.cloudflare.com → **Workers & Pages** → **Create** →
   **Pages** → **Upload assets**.
2. `dist/` papkasini tanlab yuklang (yoki `dist` ichidagi fayllarni
   zip qilib yuklang).
3. Project name bering → **Deploy**. Tayyor bo'lgach
   `https://<project>.pages.dev` manzilida ochiladi.

Keyingi o'zgarishlarda qayta build qilib `dist/` ni qayta yuklang
(Drag-and-drop deploy'da eski assetlar almashadi, lekin toza bo'lishi
uchun yangi deploy qilib turing).

## 2b. Git integratsiyasi orqali

1. **Create** → **Pages** → **Connect to Git** → repo'ni tanlang.
2. Sozlamalar:
   - Framework preset: **None** (yoki Vite)
   - Build command: `pnpm build`
   - Build output directory: `dist`
   - Node version: 20+ (loiha `pnpm` ishlatadi — Pages `pnpm` ni
     `packageManager` maydonidan aniqlaydi; yo'q bo'lsa `pnpm/action-setup`
     kerak bo'lishi mumkin)
3. Har bir push `main`/`master` ga avtomatik deploy qilinadi.

## 2c. Wrangler CLI orqali

```bash
pnpm build
npx wrangler pages deploy dist --project-name=<project-nomi>
```

`wrangler login` birinchi safar auth talab qiladi.

## Tekshiruv

- `https://<project>.pages.dev` ochiladi → lab kartalari ko'rinadi.
- `https://<project>.pages.dev/#/lab/wheatstone` kabi hash routing ishlaydi.
- Til almashtirgich (O'zbek/Ru/En) `localStorage` da saqlanadi.
- Chop etish: brauzer `Ctrl+P` → hisobot chop etiladi (`no-print`
  header yashirin).

## Eslatmalar

- PDF manbalari (`mavzular_Bo_yicha_pdflar/`) repoga kirmaydi
  (`.gitignore`) — deploy bundle'iga ham tushmaydi.
- `dist/` ni git'ga commit qilmang.
