# Jinglebox

Christmas cards that pop open in 3D, play a carol and read your greeting aloud.

## Run it

    npm install
    npm run dev        # http://localhost:5200

For production: `npm run build`, then `npm start`. `npm test` runs the checks.

## Voices

Voices are powered by Foundry Speech (Azure Speech). Copy `.env.example` to `.env` and set `SPEECH_KEY` and `SPEECH_REGION`; the region must offer HD voices, such as `eastus2`.

| Voices | Model | Languages |
|---|---|---|
| Emma, Andrew | Azure HD (`DragonHDLatestNeural`) | All ten |
| Paige | Azure HD (`DragonHDV3Neural`, preview) | All ten |
| Olivia, Ethan | `MAI-Voice-2` | English |
| Mei, Bo | `MAI-Voice-2` | Chinese |
| Diya | Azure HD (`DragonHDLatestNeural`) | Hindi |
| Arjun | `MAI-Voice-2` | Hindi |
| Marta, Alejo | `MAI-Voice-2` | Spanish (Spain, Mexico) |
| Soleil, Marc | `MAI-Voice-2` | French |
| Luana, Pedro | `MAI-Voice-2` | Portuguese (Brazil) |
| Masha, Lev | `MAI-Voice-2` | Russian |

MAI-Voice-2 is in public preview and does not speak Arabic, Bengali or Indonesian. Without a key, each receiver's browser reads the card in its own voice and the Foundry Speech credit is hidden. To change voices, edit `CAST` in `lib/voices.js`.

## Spending limit

Recordings stop when they have cost **HK$100 in total** (`VOICE_BUDGET_HKD`). The limit covers all time and does not reset. After that, new cards are read by the receiver's browser, and cards that already have a recording keep it. `/stats` shows what has been spent.

- The cost is an estimate: the characters Azure bills, times its list price. HD voices use the published price. Azure publishes none for MAI-Voice-2, so it is counted at a cautious HK$376 per million characters. Put the real price in `VOICE_PRICE_MAI_HKD` once it shows on your bill.
- The running total is in `data/spending.json`. Deleting that file starts again from zero.
- Run one copy of the site at a time. Two copies would not see each other's spending.

## Languages

English, Chinese, Hindi, Spanish, Arabic, French, Bengali, Portuguese (Brazil), Russian and Indonesian. `src/languages.js` holds the greetings and everything the receiver reads. The card maker itself is in English.

## Stats

`/stats` shows visitors, cards made and opened, and how often each voice is picked, listened to and used. On your own computer it opens directly. Online it needs `STATS_PASSWORD` and stays switched off without one; leave the user name blank or type anything.

Counts live in `data/stats`, one file per day. Names, messages, card links and IP addresses are not stored there, and no cookies are set. Visitors are told apart by a scrambled code whose secret changes daily, so a returning person counts again on another day.

## Put it online

The Dockerfile builds a small container that listens on port 8080. It needs:

- a persistent volume at `/data` (saved cards, voice recordings and stats)
- `SPEECH_KEY` and `SPEECH_REGION` for the HD voices
- `STATS_PASSWORD`, to see the stats page
- `PUBLIC_URL`, so link previews show the right address
- `TRUST_PROXY=1` if it sits behind a load balancer, so visitor counts and limits work

## Where things are

| Path | What it holds |
|---|---|
| `src/themes.js` | Scene colours, wrapping paper, default tune and voice |
| `src/languages.js` | Greeting templates and card text in ten languages; `{to}` becomes the name |
| `src/scenes/` | One file per 3D scene |
| `src/stage.js` | Gift box, opening animation, camera, lighting |
| `src/audio.js` | Carols, written as notes and played live |
| `public/scenes/` | Scene thumbnails and link-preview pictures |

All carols are in the public domain. Scene pictures come from `/?shot=<scene id>` in development.
