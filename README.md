# PROXY

Trade the meme. Track the stock.

A live terminal that puts every meme about a real company next to that company's tokenized stock on Solana, and shows which memes follow the stock, which lag and which lost the link.

- `index.html`, `style.css`, `app.js`: the site. Scores are computed in the browser.
- `pairs.js`: the pair list (stocks, memes, volume bar). Edit this to add or remove pairs.
- `config.js`: launch settings (CA, X link).
- `snapshot.js`: last saved scores, shown until live data loads.
- `api/ohlcv.js`: Vercel function that fetches 15-minute candles from GeckoTerminal, cached 15 minutes at the edge.
- `docs.html`: the docs.
- `grafik/`: pfp options, banner, launch image, teaser card.

Data: Jupiter (stock prices), DexScreener (meme prices, volume, liquidity), GeckoTerminal (price history). Not financial advice.
