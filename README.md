# smart-tv-starter

One TypeScript React app, packaged as a Samsung Tizen `.wgt` and an LG webOS `.ipk`. The engine floor is Chrome 68 (2020 TVs). See [PLAN.md](PLAN.md).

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
