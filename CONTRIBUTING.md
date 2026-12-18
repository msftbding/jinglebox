# Contributing to Jinglebox

Thanks for helping! Ideas, fixes, better greetings and new scenes are all welcome.

## Easy places to start

- **Check the greetings in your language.** They're in `src/languages.js` and `src/more-greetings.js` and haven't been reviewed by native speakers. Corrections are especially useful. Keep `{to}` in every greeting, and avoid wording that assumes the receiver's or sender's gender.
- **Add a language.** Copy an entry in `src/languages.js` and in `src/more-greetings.js` and translate everything in them.
- **Add a scene.** Each one is a file in `src/scenes/`. Add its colours and wrapping paper to `src/themes.js`, and load it in `src/stage.js`.

For anything big, open an issue first so we can agree on the approach.

## Set it up

You need Node 24 or newer.

    git clone https://github.com/msftbding/jinglebox.git
    cd jinglebox
    npm install
    npm run dev        # http://localhost:5200

You don't need an Azure account. Without a speech key, cards are read aloud by your browser's own voice. To try the Azure voices, copy `.env.example` to `.env` and add your own key.

## Send a change

1. Fork the repository and create a branch.
2. Make your change and run `npm test`.
3. If it changes how something looks, check it at phone size and with a long name.
4. Open a pull request that says what changed and why. Add a screenshot for visual changes.

## Please don't

- Commit keys, passwords or your `.env` file.
- Add music, pictures or fonts unless their licence allows it. The carols here are all in the public domain.

By contributing, you agree that your work is shared under the project's [MIT licence](LICENSE).

Merging a change doesn't update the live site. The maintainer publishes it separately.
