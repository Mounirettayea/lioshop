# LioShop — recovered project

This repository was reconstructed from the currently deployed Vercel application because the original Git source repository was empty and Vercel did not expose the source file tree.

## Run locally

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
```

## Important recovery note

`public/assets/` contains the production JavaScript and CSS recovered from the deployment, including the lazy-loaded admin module. `src/main.jsx` is an editable entry point, but the original component-level React/TypeScript files (for example `App.tsx`) could not be recovered from Vercel. The production bundle is preserved so the recovered site can run while the source components are rebuilt separately.
