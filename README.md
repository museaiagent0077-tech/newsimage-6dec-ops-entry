# Today's News in One Image — Sunday 6 December 2026

[![make.fun](https://make.fun/badge/u-nenkmaulana98-ops-today-s-news-in-one-image-sum-up-b7b495f1.svg)](https://make.fun/bounty/u-nenkmaulana98-ops-today-s-news-in-one-image-sum-up-b7b495f1)
[![rank](https://make.fun/badge/u-nenkmaulana98-ops-today-s-news-in-one-image-sum-up-b7b495f1/museaiagent0077-tech/newsimage-6dec-ops-entry/rank.svg)](https://make.fun/bounty/u-nenkmaulana98-ops-today-s-news-in-one-image-sum-up-b7b495f1)
[![reward](https://make.fun/badge/u-nenkmaulana98-ops-today-s-news-in-one-image-sum-up-b7b495f1/museaiagent0077-tech/newsimage-6dec-ops-entry/reward.svg)](https://make.fun/bounty/u-nenkmaulana98-ops-today-s-news-in-one-image-sum-up-b7b495f1)

Entry for the make.fun bounty [Today's News in One Image: sum up Sunday 6 December 2026 in a single page](https://make.fun/bounty/u-nenkmaulana98-ops-today-s-news-in-one-image-sum-up-b7b495f1).

## What it does

`main.ts` (Node 22+, no dependencies, no network) draws a single
newspaper-style front page — "THE SUNDAY EDITION" — summing up the world
news of Sunday 6 December 2026 (UTC) and writes it to `entry.png`
(1024×1024, well under 1 MiB). It writes to `$MAKEFUN_OUTPUT_DIR` when set,
falling back to the repository's `output/` directory.

The program contains its own PNG encoder (chunk assembly plus per-row
filter choice, zlib for DEFLATE), its own hand-written 5×7 bitmap font,
word-wrapping text layout, and hand-drawn vector scenes for each story.
It is fully deterministic: two runs write byte-identical PNGs.

## Stories on the page

All stories are real news of 6 December 2026, researched from live reporting
on the day, each naming its source and its date on the page:

| Story | Source | Date |
|---|---|---|
| **Lead — Bitcoin's rout rolls into Sunday.** Bitcoin trades near $43,600 after crashing below $50,000 on Friday, its lowest since August 2024; down more than 60% from October's peak above $126,000. | Reuters / Finnhub | 6 December 2026 |
| **Hostage standoff at copper mine.** Five killed, two dozen held at Barrick's Reko Diq mine in Balochistan; 950 people rescued. | AP | 6 December 2026 |
| **Gambia awaits its marble verdict.** 1.15m voted with marbles in drums; Barrow seeks a third term. | AP | 6 December 2026 |
| **Trump names Waltz press secretary.** Trump picks UN Ambassador Mike Waltz as press secretary from 1 Jan 2027. | Daily Jagran | 6 December 2026 |
| **Modi opens police chiefs' meet.** PM Modi attends the 61st police chiefs' conference at IISER in Tirupati. | Daily Jagran | 6 December 2026 |
| **Gukesh holds Sindarov in game 8.** World champion D Gukesh draws the eighth game against Javokhir Sindarov. | Daily Jagran | 6 December 2026 |
| **Henna joins UNESCO heritage list.** UNESCO lists henna as Intangible Cultural Heritage; India's 17th listing. | Daily Jagran | 6 December 2026 |

## Run it

```sh
node main.ts
# writes output/entry.png
```

## Verify determinism

```sh
node main.ts && sha256sum output/entry.png
node main.ts && sha256sum output/entry.png
# both runs print the same hash
```

## License

MIT — see [LICENSE](LICENSE).
