# Anime Scraper Nexus

Modern Anime Discovery Platform built with Next.js 14.

## Features

- Scrapes anime metadata from Anichin and Donghub.
- Responsive UI with TailwindCSS and Framer Motion.
- Serverless architecture on Vercel.
- Caching with Vercel KV and local JSON fallback.

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Run development server:
   ```bash
   npm run dev
   ```

3. Deploy to Vercel:
   ```bash
   vercel deploy
   ```

## Environment Variables

Create `.env.local`:
```
VERCEL_KV_URL=...
VERCEL_KV_TOKEN=...
```
