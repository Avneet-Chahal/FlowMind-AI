# FlowMind AI frontend refresh

This package contains the updated frontend source only. Backend code and API contracts were not changed.

## Main changes
- Replaced the app shell sidebar with a dark navy navigation matching the supplied reference.
- Updated the global design tokens to warm ivory, white surfaces, midnight navy and orange accents.
- Rebuilt Login and Register layouts with aligned labels, fields, spacing and responsive split-screen panels.
- Added a dedicated read-only Profile page using the authenticated user data; `/profile` no longer aliases Settings.
- Kept the existing page components, service calls, authentication store and routes for the other product areas.

## Run locally
1. Keep your existing local `.env` file. It was intentionally not included in this ZIP because it may contain API credentials.
2. Extract this folder over a copy of your existing `frontend` folder (keep a backup first).
3. In the frontend folder run:
   `npm install`
   `npm run dev`

## Notes
- `node_modules` and `dist` are not included; reinstall dependencies with npm.
- This environment could not run the project's Windows-specific native build dependencies, so run `npm run build` on your Windows machine and share any errors.
- The reference image shows a dedicated drag-and-drop workflow canvas and Google sign-in. The current frontend/backend do not expose those flows, so this visual refresh does not invent those features or add fake API behavior.
- The existing Settings page is retained as-is. Several settings actions are not backed by server endpoints yet; this refresh does not claim otherwise.
