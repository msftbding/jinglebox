# Jinglebox

Christmas cards that pop open in 3D, play a carol and read your greeting aloud.

**[Try it](https://jinglebox.azurewebsites.net)** or [open a card](https://jinglebox.azurewebsites.net/c/fDGVTsN8hGgu), with your sound on. Want to help? See [CONTRIBUTING.md](CONTRIBUTING.md).

## Run it

    npm install
    npm run dev        # http://localhost:5200

For production: `npm run build`, then `npm start`. `npm test` runs the checks.

## Voices

Voices are powered by Foundry Speech (Azure Speech). Copy `.env.example` to `.env` and set `SPEECH_KEY` and `SPEECH_REGION`; the region must offer HD voices, such as `eastus2`.

| Voices | Model | Languages |
|---|---|---|
| Emma, Andrew | Azure HD (`DragonHDLatestNeural`) | All except Chinese |
| Paige | Azure HD (`DragonHDV3Neural`, preview) | All except Chinese |
| Olivia, Ethan | `MAI-Voice-2` | English |
| Xiaoke, Xiaoqi, Yunyi, Yunxiao | Azure HD Flash (`DragonHDFlashLatestNeural`) | Chinese |
| Diya | Azure HD (`DragonHDLatestNeural`) | Hindi |
| Arjun | `MAI-Voice-2` | Hindi |
| Marta, Alejo | `MAI-Voice-2` | Spanish (Spain, Mexico) |
| Soleil, Marc | `MAI-Voice-2` | French |
| Luana, Pedro | `MAI-Voice-2` | Portuguese (Brazil) |
| Masha, Lev | `MAI-Voice-2` | Russian |

MAI-Voice-2 is in public preview and does not speak Arabic, Bengali or Indonesian. Without a key, each receiver's browser reads the card in its own voice and the Foundry Speech credit is hidden. To change voices, edit `CAST` in `lib/voices.js`.

## Spending limit

Recordings stop when they have cost **HK$784 in total**, about US$100 (`VOICE_BUDGET_HKD`). The limit covers all time and does not reset. After that, new cards are read by the receiver's browser, and cards that already have a recording keep it. `/stats` shows what has been spent.

- The cost is an estimate: the characters Azure bills, times its list price. HD and HD Flash voices use the published prices. Azure publishes none for MAI-Voice-2, so it is counted at a cautious HK$376 per million characters. Put the real price in `VOICE_PRICE_MAI_HKD` once it shows on your bill.
- The running total is in `data/spending.json`. Deleting that file starts again from zero.
- Run one copy of the site at a time. Two copies would not see each other's spending.

## Languages

English, Chinese, Hindi, Spanish, Arabic, French, Bengali, Portuguese (Brazil), Russian and Indonesian. `src/languages.js` and `src/more-greetings.js` hold the greetings (seven for each tone in each language), and `languages.js` also holds everything the receiver reads. The card maker itself is in English.

## Stats

`/stats` shows visitors, cards made and opened, and how often each voice is picked, listened to and used. On your own computer it opens directly. Online it needs `STATS_PASSWORD` and stays switched off without one; leave the user name blank or type anything.

Counts live in `data/stats`, one file per day. Names, messages, card links and IP addresses are not stored there, and no cookies are set. Visitors are told apart by a scrambled code whose secret changes daily, so a returning person counts again on another day.

## Put it online

It runs at https://jinglebox.azurewebsites.net on Azure App Service (`rg-jinglebox`, West US 3, Linux, Node 24) as a single copy with permanent storage in `/home`. `npm run build`, then upload `dist`, `lib`, `src/languages.js`, `src/more-greetings.js`, `src/themes.js`, `server.js` and `package.json`. No packages are needed at run time.

| Setting | Value |
|---|---|
| `NODE_ENV` | `production` |
| `DATA_DIR` | `/home/data` (cards, recordings, stats and the spending record) |
| `TRUST_PROXY` | `1`, so visitor counts and limits work behind Azure |
| `PUBLIC_URL` | The site's address, for link previews |
| `SPEECH_REGION`, `SPEECH_RESOURCE_ID` | The speech resource. No key is stored: the site's own identity has the role "Cognitive Services Speech User" on it |
| `VOICE_BUDGET_HKD` | `784` |
| `STATS_PASSWORD` | Your password for `/stats` |

The Dockerfile is for hosting anywhere else. It listens on port 8080 and needs a permanent volume at `/data`, plus `SPEECH_KEY` instead of `SPEECH_RESOURCE_ID`.

## Where things are

| Path | What it holds |
|---|---|
| `src/themes.js` | Scene colours, wrapping paper, default tune and voice |
| `src/languages.js` | Greeting templates and card text in ten languages; `{to}` becomes the name |
| `src/more-greetings.js` | Five more greetings for each tone in each language |
| `src/scenes/` | One file per 3D scene |
| `src/stage.js` | Gift box, opening animation, camera, lighting |
| `src/audio.js` | Carols, written as notes and played live |
| `public/scenes/` | Scene thumbnails and link-preview pictures |

All carols are in the public domain. Scene pictures come from `/?shot=<scene id>` in development.

## Licence

The code is under the [MIT licence](LICENSE). The fonts in `public/fonts` are under the SIL Open Font License; their licence texts sit beside them.
