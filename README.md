# smart-tv-starter

The home screen is a 10-foot streaming layout: a left menu, a hero banner, category rows, genres, a details page, and an account page. Play uses a CC0 sample clip, [Flower](https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4), for every title. `src/shared/data/catalog.json` stands in for a remote catalog API. Samsung's TV design principles (10-foot type, four-way grid focus, a signed-in name, a visible loading state) and LG's 20px safe area set the layout floor. See [PLAN.md](PLAN.md).

```bash
npm install
npm run build          # both packages, then engine and manifest checks
npm test
npm run test:e2e       # Chromium at 1920x1080; does not drive a TV
npm run dev:tizen      # http://127.0.0.1:5173
npm run dev:webos      # http://127.0.0.1:5174
```

Packaging and install need the Tizen and webOS CLIs, which are not assumed to be installed. Copy `.env.example` and set the device name and Tizen certificate profile for an emulator or developer-mode TV that is already running.

```bash
npm run package:tizen
npm run install:tizen
npm run package:webos
npm run install:webos
```
