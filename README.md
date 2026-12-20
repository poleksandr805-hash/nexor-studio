# NEXOR STUDIO — Portfolio

Статичний сайт-портфоліо NEXOR STUDIO: 8 демопроєктів для бізнесу та інтерактивний 3D-концепт. Без збірки — GitHub Pages віддає файли як є.

**Сайт:** https://poleksandr805-hash.github.io/nexor-studio/
**Instagram:** [@nexor.studio_official](https://www.instagram.com/nexor.studio_official/)

## Структура

- `index.html` — розмітка сторінки
- `css/site.css` — стилі; `css/fonts.css` + `fonts/` — Inter Tight і Spectral (SIL OFL, локально, кирилиця + латиниця)
- `js/silk.js` — живий графітовий фон (WebGL, адаптація шейдера Silk з React Bits)
- `js/main.js` — анімації: SplitText-заголовки, Lenis, паралакс обкладинок, магнітні кнопки, логіка відео-прев'ю
- `vendor/` — офіційні збірки GSAP 3.15.1 (+ScrollTrigger, SplitText) і Lenis 1.3.32, без змін (див. `vendor/README.md`)
- `media/` — прев'ю проєктів, записані з живих демосайтів через Playwright: `<id>.mp4/.webm` (1280×800), `<id>-720.mp4/.webm` (телефони), `<id>.jpg` (постер)
- `favicon.*`, `apple-touch-icon.png`, `icon-*.png`, `site.webmanifest`, `og-image.jpg` — іконки й обкладинка для соцмереж

## Як працює motion

- Відео підвантажуються лише після `load` і коли картка наближається до екрана; одночасно грає одне прев'ю (на десктопі — ще й те, що під курсором). Якщо автоплей заблоковано — лишається постер.
- Lenis вмикається тільки на десктопі з мишею; на телефонах і в Instagram-браузері — нативний скрол.
- `prefers-reduced-motion`: без анімацій тексту, без відео, фон — один статичний кадр.
- Фон і відео ставляться на паузу, коли вкладка прихована.

Публікується через GitHub Pages з гілки `main`. Резервна копія попередньої версії: тег `backup-pre-motion-2026-12-20`.

## Update 2026-12-20 (desktop fixes)
- Silk shader: neutral grey base (equal RGB), lime added only as light, no reversed `smoothstep`, no negative light, static 1/255 dither; film grain moved to a full-resolution CSS overlay (`.grain`). Removes the coloured speckles/banding seen on some desktop GPUs.
- Videos: H.264 MP4 first on every device (WebM as fallback); dark clips re-encoded with more shadow detail; posters 4:4:4.
- Desktop card reveal uses transform/opacity (touch keeps the crop reveal).
- Shiny text: vanilla port of React Bits "Shiny Text" on «проєкти» and «твій сайт?» (silver → white → faint lime), pauses off-screen, static with reduced motion.
- Contact heading smaller on desktop (`clamp(44px,5.4vw,92px)`), two-column composition; mobile unchanged.
