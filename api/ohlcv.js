// 15-minute price history for one pool, from GeckoTerminal's free API (about 10 days, 1000 candles).
// GeckoTerminal only allows a few calls a minute, so every answer is cached at Vercel's edge for 15 minutes
// and served stale while it refreshes. Visitors never hit GeckoTerminal directly.
// GET /api/ohlcv?pool=<pool address>&token=<mint>  ->  {"l":[[unixSeconds, closeUsd], ...]} oldest first
const B58 = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
const sleep = ms => new Promise(r => setTimeout(r, ms));

module.exports = async (req, res) => {
  const pool = String((req.query && req.query.pool) || "");
  const token = String((req.query && req.query.token) || "");
  if (!B58.test(pool) || (token && !B58.test(token))) {
    res.setHeader("cache-control", "no-store");
    res.status(400).json({ error: "bad pool or token" });
    return;
  }
  const url = `https://api.geckoterminal.com/api/v2/networks/solana/pools/${pool}/ohlcv/minute?aggregate=15&limit=1000&currency=usd${token ? "&token=" + token : ""}`;
  let last = 0;
  for (let i = 0; i < 3; i++) {
    try {
      const r = await fetch(url, { headers: { accept: "application/json;version=20230302" } });
      last = r.status;
      if (r.status === 429) { await sleep(1500 * (i + 1)); continue; }
      if (!r.ok) break;
      const j = await r.json();
      const list = ((j.data && j.data.attributes && j.data.attributes.ohlcv_list) || [])
        .map(c => [c[0], +(+c[4]).toPrecision(8)])
        .filter(c => c[0] > 0 && c[1] > 0)
        .sort((a, b) => a[0] - b[0]);
      res.setHeader("content-type", "application/json; charset=utf-8");
      res.setHeader("cache-control", "public, s-maxage=900, stale-while-revalidate=86400");
      res.status(200).send(JSON.stringify({ l: list }));
      return;
    } catch (e) { last = 502; await sleep(800); }
  }
  res.setHeader("cache-control", "no-store");
  res.status(last === 429 ? 503 : 502).json({ error: "geckoterminal unavailable", status: last });
};
