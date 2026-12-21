# Majlis aur Nikah Card Maker

Live: https://card-maker-nu.vercel.app

## Yeh kya hai

Majlis (Muharram) ka poster aur nikah/aqiqa ka card banane wala free tool. Ghar
ka koi bhi banda phone par form bharta hai — title, tareekh, jagah, khatib ya
dulha-dulhan ke naam — aur turant A4 poster, A3 poster ya A5 landscape card ka
print-ready PDF nikal leta hai. Kuch bhi server par nahi jaata: na account, na
database, na upload.

Kiske liye: un gharon ke liye jo majlis ka poster ya nikah ka card print shop
se chaptwate hain aur har baar kisi designer ke paas nahi jaana chahte. Form
Roman Hindi mein hai, card Urdu (Nastaliq) mein chhapta hai.

## Kaise chalayein (local)

```
git clone <is repo ka url>
cd card-maker
python3 -m http.server 8000
```

Phir browser mein `http://localhost:8000/` kholein. Bas — koi build step nahi,
koi npm install nahi (test ke liye node chahiye, neeche dekhein). Site static
hai: koi bhi static host (Vercel, Netlify, GitHub Pages) chalayega.

## Files

```
index.html          tool ka pura interface (form + preview + SEO copy)
css/app.css         tool ka apna UI (mobile-first)
css/card.css        card/poster ka sheet: size, trim-safe margins, print rules
js/print-engine.js  reusable engine: koi bhi sheet node -> PDF / print / auto-fit
js/cards.js         templates (majlis, nikah, aqiqa), fields, sheet markup
js/app.js           form -> preview -> PDF wiring, preview scale-to-fit
fonts/              Noto Nastaliq Urdu + Noto Sans Devanagari (self-hosted woff2)
test/               puppeteer tests: PDF size, preview fit, screenshots
```

## Kaghaz ke sizes

| Template | Size | mm |
|---|---|---|
| Majlis poster | A4 portrait | 210 × 297 |
| Majlis poster | A3 portrait | 297 × 420 |
| Nikah / aqiqa card | A5 landscape | 210 × 148 |

Trim-safe rule: 8 mm trim zone, text 12 mm se pehle shuru nahi hota, taaki print
shop ke kaatne ke baad bhi kuch na kate.

## PDF kaise banta hai

`js/print-engine.js` sheet node ko SVG `foreignObject` mein daalta hai, canvas
par 2.6x draw karta hai, aur us JPEG ko ek hand-written one-page PDF mein wrap
karta hai. Isi wajah se Nastaliq shaping browser ka apna text engine karta hai —
koi Arabic shaping library nahi, koi bhaari PDF library nahi.

Preview aur PDF ek hi object hain: preview usi sheet ka clone hai jo print hota
hai, sirf `transform: scale()` se chhota dikhaya jaata hai. Isliye jo dikh raha
hai wahi chhapega.

## Tests

```
node test/formats.mjs   # teeno size ka asli PDF, MediaBox check
node test/fit.mjs       # phone width par preview fit (390px, 320px)
node test/shots.mjs     # screenshots
```

`puppeteer-core` + system Chrome chahiye (`/usr/bin/google-chrome`).

## Free cheezein jo use hui

- Noto Nastaliq Urdu, Noto Sans Devanagari — Google Fonts, OFL licence, self-hosted
- Chrome ka built-in PDF print (`page.pdf`) tests ke liye
- Vercel free hosting
- Koi paid API, koi account, koi card nahi

## Note

Naam ki spelling user ke haath mein hai. Tool kisi naam ko "theek" nahi karta —
jo type hua wahi chhapta hai.
