# VIRALIQ (Simple V1)

AI-powered Instagram Reels analysis and content recommendation web application built strictly according to the VIRALIQ Simple V1 documentation.

## Features (Simple V1)

1. **AI Video Analysis**
   - Instagram Reel URL input (with validation and MP4 fallback when direct access is restricted)
   - MP4 video upload (drag & drop or file picker, validated by type, size, and MP4 header)
   - Outputs: Video Summary, Hook Analysis, Content Type, and Possible Performance Factors

2. **AI New Content Generation**
   - Generates fresh original content using a completed video analysis as context
   - Outputs: 2 new content ideas, 3 unique hooks, 1 complete video script, 1 caption, and relevant hashtags
   - Copy button for each generated section

## Tech Stack

- **Frontend:** React, Vite, Tailwind CSS
- **Backend:** Node.js, Express, CORS, Multer, dotenv
- **AI Integration:** Gemini API (`@google/genai`) via server-side endpoints only
- **Database:** None (Simple V1)

## API Endpoints

- `GET /api/health` — Backend health check and upload limit info
- `POST /api/analyze/url` — Validates an Instagram Reel URL and checks supported access
- `POST /api/analyze/upload` — Accepts an MP4 upload (`video` field) for AI video analysis
- `POST /api/content/generate` — Generates 2 ideas, 3 hooks, 1 script, caption, and hashtags from analysis context

## Run Commands

- Development server (serves frontend and backend on port 3000): `npm run dev`
- Type check: `npm run lint`
- Production build: `npm run build`
- Start server: `npm start`

## Environment Variables

See `.env.example` for required environment variable names (`GEMINI_API_KEY`, `PORT`, `MAX_UPLOAD_MB`). Never commit real secrets.
