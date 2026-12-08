# Lauren Wooten Portfolio

Personal portfolio for Lauren Wooten — web designer and website developer focused on industrial, construction, and technical businesses.

## Stack

- Vite + Tailwind CSS v4
- Static HTML homepage built from Figma frames
- Express server with `GET /health` for VPS monitoring
- Docker image for production deploy

## Local development

```bash
npm install
npm run dev
```

## Production build

```bash
npm run build
npm start
```

Health check: `GET /health` → `{ "status": "healthy" }`

## Design source

Figma file: Portfolio (`xN8y5wwemMGPbJAAY0UqVv`)

- Desktop homepage: `6444:92`
- Mobile homepage: `6543:932`
- Cursor handoff: `6533:537`
