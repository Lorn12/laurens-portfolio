# Lauren Wooten Portfolio

Personal portfolio for Lauren Wooten — web designer and website developer focused on industrial, construction, and technical businesses.

**Live site:** [https://lorn12.github.io/laurens-portfolio/](https://lorn12.github.io/laurens-portfolio/)

## Stack

- Vite + Tailwind CSS v4
- Static HTML homepage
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
