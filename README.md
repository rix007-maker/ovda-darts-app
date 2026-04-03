# Ogmore Valley Darts Academy Tablet App

A tablet-friendly React + Vite darts scoring app with:

- up to 50 registered players
- X01 scoring
- Cricket scoring
- Killer scoring
- local storage persistence
- dashboard statistics
- match history
- webhook-based spreadsheet sync fields
- optional shared JSON pull for multi-tablet syncing

## Run locally

```bash
npm install
npm run dev
```

## Build for deployment

```bash
npm install
npm run build
```

The production files will be created in `dist/`.

## Deploy to Vercel

1. Create a GitHub repository and upload these files.
2. Import the repository into Vercel.
3. Framework preset: **Vite**.
4. Build command: `npm run build`
5. Output directory: `dist`

## Deploy to Netlify

1. Upload this folder or connect the GitHub repository.
2. Build command: `npm run build`
3. Publish directory: `dist`

## Multi-tablet use

For 5 tablets simultaneously, the app needs a shared backend or Google Apps Script service:

- `POST webhook URL` = where match/player data gets pushed
- `GET shared data URL` = where each tablet can pull the shared state

Without that, each tablet works independently using its own local storage.
