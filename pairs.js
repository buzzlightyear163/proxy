// The pair list. Stocks are tokenized stocks on Solana (xStocks, Backpack Securities); `pool` is the stock's
// most-traded USDC pool, used for price history. Memes are handpicked from DexScreener searches on company
// and person names. Only memes with real volume are shown and scored (see `gate`).
// Meme rows: [stock, ticker, name, mint, pool, pairedInStock]
// pairedInStock = 1 when the meme trades against the stock token itself, so its dollar price moves with the
// stock automatically. That automatic part is taken out before scoring.
window.PROXY_PAIRS={
 gate:{vol:25000,liq:10000},
 stocks:{
  "ANT":{name:"Anthropic",issuer:"Backpack",mint:"ANTBTZQ1EUuTxUs3tfeampxdqTWPHmwyJmcWj4xoAyNe",pool:"4v6geaGFiFfQP9HbrxSLdwFKsda8V7jr99ADYq9NtJV1"},
  "SPCX":{name:"SpaceX",issuer:"Backpack",mint:"SPCXxcqXj6e5dJDVNovHN8744zkbhM2bYudU45BimGb",pool:"FjuBy7jjf9DXj9d3R7cHpvcnoFW2iQxf7F7P3vqx4Jza"},
  "NVDA":{name:"Nvidia",issuer:"xStocks",mint:"Xsc9qvGR1efVDFGLrVsmkzv3qi45LTBjeUKSPmx9qEh",pool:"49iMatQtoyabsYAQc8GafVq6aeBFVDxSRH44oiatyyw6"},
  "AMZN":{name:"Amazon",issuer:"xStocks",mint:"Xs3eBt7uRfJX8QUs4suhyU8p2M6DoUDrJyWBa8LLZsg",pool:"6m5aXAve4uh6Kt4ytKyCLWNMjd8PYP5vujwNCtycrUiD"},
  "GME":{name:"GameStop",issuer:"xStocks",mint:"Xsf9mBktVB9BSU5kf4nHxPq5hCBJ2j2ui3ecFGxPRGc",pool:"hSQxf9L7Tpwf1PKjWWSbnew2vyTPpGrfWwNa4gq2n2x"},
  "AMC":{name:"AMC Entertainment",issuer:"Backpack",mint:"AMC1qwR9KhiyrQBRPrxnfo4JfMeMZqEBvt5tgTytNNoc",pool:"Crq38vJWRE7tB4iABufAATTh6QUKaidQtMDueiJkGoX4"},
  "BRK.B":{name:"Berkshire Hathaway",issuer:"xStocks",mint:"Xs6B6zawENwAbWVi7w92rjazLuAr5Az59qgWKcNb45x",pool:"411qosogNzsx5UoRMwSgfXZV8actjDbC29M8SpJjXZzw"},
  "AAPL":{name:"Apple",issuer:"xStocks",mint:"XsbEhLAtcf6HdfpFZ5xEMdqW8nfAvcsP5bdudRLJzJp",pool:"ApniVWuZbZoruTAJdyJcLBA4AVw4DKGdV5fHxo6qrAZT"},
  "NFLX":{name:"Netflix",issuer:"Backpack",mint:"NFLX7qV57zuVxCoHy3s1jiGZyALraLNwttbxdvmYJLJ",pool:"E3mugzPiMhKGrDcfcz5ojo7HJBbYA6UMaJvSzbabPLAM"}
 },
 // Stocks on the watch list with no meme over the volume bar yet.
 watching:[
  {t:"TSLA",name:"Tesla",mint:"XsDoVfqeBukxuZHWhdvWHBhgEHjGNst4MLodqsJHzoB"},
  {t:"HOOD",name:"Robinhood",mint:"XsvNBAYkrDRNhA7wPHQfX3ZUXZyZLdnCQDfHZ56bzpg"},
  {t:"MU",name:"Micron",mint:"MUxEsUKSMACyw5fZf68wxf5FLnZVhtU9CwH8uNNGay1"}
 ],
 memes:[
  ["ANT","CLAUDIA","Claudia","2j5SaS7xy776qCBpyPQbZjyQSAtKiFgrwjfErthnW2ZM","Fe7bpDYCs74GqiCUF14HwgUMToPKV1d9mDYVX5BTohFr",0],
  ["SPCX","GROKAMI","Grokami","AUpmNmDVaBs5LZSef978pMwLmWSDXXjcxH23cC9kpump","Fwp2NqcjVWCA86mXXZwtCCAN2G3RgW25SQcGf7wedjRi",0],
  ["SPCX","GROKSIE","Groksie","5jjJWZfTTaZtG74zSpiEZbMBHNM2jieHEXM2UZvapump","4nQAmqgvSRKaAx4GJjQhgetCwipTqfAvaFqM75tPcof3",0],
  ["SPCX","GROKTORA","Groktora","rNP2o76s551BTvHSKxES2EDCkFsFzNqvcJqhzzJpump","moP6ESnchiZZWqLBZx58o4bLdYwbmKNM1CX7RMePYWZ",0],
  ["SPCX","MARVIN","Marvin The Martian","HkRQ6Qcadi5yuoNpZdA1Q7yVF3r7LdEmAw1aKkSxpump","5dEBrzrm8F8aXNGkDR4qXEwXm11h62sJgPuPJMXHxCta",1],
  ["SPCX","MOONBOY","MoonBoy","GXjSWDoMQkDEbhon9ALxz8chUUsVKg3x8V3NajjDpump","DkNJBoh2KngPNumX5BdEakmpX2fYPNu57xZFn6C2dRE1",1],
  ["SPCX","URANUS","URANUS","H23JNBNuqta89icum8DBu7m6LYwMj6xqosEQqywhjxQF","4U33wkMUtZDi8WV4ziQ4EkbYAfxJKUchbM8eX4ovZs8y",1],
  ["SPCX","ELONMAS","Elonmas","6B5X3keXJ4J8LLvswa2mbqMhrRDbt85Jo88sbB6apump","3HZez3ezzSDTZaT12pqMZwii8Ury9rknjQumsJQYwYt7",0],
  ["SPCX","ELONLUL","ELONLUL","2j572NZngGpGdxQBf2jeYRoMe4bpf8XDoUyeoCJfpump","F2foxjqvrVcS46kgn86phfKsyA2XbVKFZa36Kev6TGJq",1],
  ["NVDA","SI","Super Inu","DEW9dSN6QpWyNthphCpMmAbZP1Q4cEKR9xQXAri98WDP","B4VFURUHHzyt8YzBGBV9jiarBvjh1EbMAbRNBnNqaxUD",1],
  ["AMZN","XMAS","xmas inu","4jfRNGVvZCCe98hWLPtizGxMAGrCDCVgLzdBHgM2pump","CmNhLREBrAe4h5AjXqmq9uYgX4nAcoGwiwA9GSdLpuL6",1],
  ["AMZN","AI","Amazon Inu","ckwRoLEdVfFPXNNcKDHvQExg4cfJao9hnTDoFFwzwzJ","8FBaTmnjMYbHvftxjRufsbkazojj3G7tijAkSndgfSdt",1],
  ["GME","GME","GameStop","8wXtPeU6557ETkp9WHFY1n1EcU6NxDvbAggHGsMYiHsB","9tz6vYKiBDLYx2RnGWC5tESu4pyVE4jD6Tm56352UGte",0],
  ["AMC","DOOMSDAY","Avengers Doomsday","zK42Ztz6TdFUgd1f7cULoJMduX2B91auZpFK7hvpump","G81JD3ALyy4y1yknAyYyCz3aRZkQEEma2sH1oQcMx33h",1],
  ["BRK.B","WARREN","Warren Currency","F48FcVZSX7yj17mN8ig4GQKY6gM4QK3gzRgxTrTegam4","3xwCGDWimy9xYBiWBbjwfhsSMsVbVdGMFeapBBbve391",1],
  ["AAPL","TIMMY","timmy","TiMSdJrkVwUpeEWJpuqRvHt4wVS7uH77LbNPGGVJXNw","6H9LwRBATqsFTXtsiMmZhwncpXTezk1KLSJ4BC7jz1NU",0],
  ["AAPL","APPLEFORK","Apple Fork","D1kHD9qpaBs7GAGTKRp3LxxJcAAk5yMMvPsAh5iDpump","Ftv2CMn2o1jMGvYV5KCNVUzNnrj9GD6JRC1wRUzbk7Dn",0],
  ["NFLX","NETFLIX","Cancel Netflix","Dyie9LukixmNPyLYbqwKBxo16H7cMjH16tAPUjHg9z3j","FyevuNxx2SCQmCBj9zGzaK4CDL3y8KqdcHyVTUsx17C7",0]
 ]
};
