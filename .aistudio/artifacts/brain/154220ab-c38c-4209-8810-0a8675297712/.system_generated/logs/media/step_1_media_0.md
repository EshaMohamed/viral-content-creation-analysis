# VIRALIQ -- Project Folder Structure & File Responsibilities

**Version:** Simple V1\
**Project type:** AI-powered Instagram Reels analysis and content
recommendation web app

------------------------------------------------------------------------

## 1. Project Overview

VIRALIQ helps a user understand an Instagram Reel and generate fresh
content suggestions based on it.

The first version contains only two main features:

1.  **AI Video Analysis**
    -   Video summary
    -   Hook analysis
    -   Content type
    -   Reasons the content may perform well
2.  **AI New Content Generation**
    -   2 new content ideas
    -   3 hook suggestions
    -   1 complete video script
    -   Caption and hashtags

Users can provide an Instagram Reel URL or upload an MP4 video.
Instagram URL access may be restricted, so MP4 upload must be available
as a fallback.

## 2. Technology Stack

  Layer               Technology     Purpose
  ------------------- -------------- ------------------------------------------------
  Frontend            React          Build the website interface
  Frontend tooling    Vite           Run and build the React application
  Styling             Tailwind CSS   Style the interface
  Backend             Node.js        Run server-side JavaScript
  Backend framework   Express.js     Create API endpoints
  AI                  One AI API     Analyze video content and generate suggestions

**Database:** Not required for the initial Simple V1.

## 3. Main Project Structure

``` text
VIRALIQ/
├── frontend/
├── backend/
├── README.md
└── .gitignore
```

  -----------------------------------------------------------------------
  Folder / File                       Responsibility
  ----------------------------------- -----------------------------------
  `frontend/`                         Contains the React website and user
                                      interface

  `backend/`                          Contains the Express server and
                                      AI-related API logic

  `README.md`                         Explains the project, setup, and
                                      run commands

  `.gitignore`                        Excludes dependencies, secrets, and
                                      generated files from Git
  -----------------------------------------------------------------------

## 4. Frontend Folder Structure

``` text
frontend/
├── public/
├── src/
│   ├── assets/
│   ├── components/
│   ├── pages/
│   │   └── Dashboard.jsx
│   ├── services/
│   ├── App.jsx
│   ├── main.jsx
│   └── index.css
├── index.html
├── package.json
└── vite.config.js
```

### Frontend file and folder responsibilities

  -----------------------------------------------------------------------
  Path                                Responsibility
  ----------------------------------- -----------------------------------
  `public/`                           Static files served directly by
                                      Vite

  `src/assets/`                       Images, icons, and other frontend
                                      assets

  `src/components/`                   Reusable UI components such as
                                      buttons, cards, navigation, and
                                      upload controls

  `src/pages/`                        Main website pages

  `src/pages/Dashboard.jsx`           Main VIRALIQ dashboard

  `src/services/`                     Frontend functions for calling
                                      backend APIs

  `src/App.jsx`                       Main React application component

  `src/main.jsx`                      React application entry point

  `src/index.css`                     Global styles and Tailwind CSS
                                      entry

  `index.html`                        HTML page loaded by the browser

  `package.json`                      Frontend dependencies and scripts

  `vite.config.js`                    Vite development and build
                                      configuration
  -----------------------------------------------------------------------

### Dashboard responsibilities

The Simple V1 dashboard should provide:

-   Instagram Reel URL input
-   MP4 video upload
-   Analyze button
-   Video analysis results
-   New content suggestions
-   Clear loading, success, and error states

Keep the interface focused on these features. Do not add video editing,
video generation, auto-posting, scheduling, or multi-platform analytics
to V1.

## 5. Backend Folder Structure

``` text
backend/
├── src/
│   ├── routes/
│   ├── controllers/
│   ├── services/
│   ├── utils/
│   └── server.js
├── .env
├── .env.example
└── package.json
```

### Backend file and folder responsibilities

  -----------------------------------------------------------------------
  Path                                Responsibility
  ----------------------------------- -----------------------------------
  `src/routes/`                       Defines API endpoint paths

  `src/controllers/`                  Receives API requests, validates
                                      input, and sends responses

  `src/services/`                     Contains business logic and AI API
                                      integration

  `src/utils/`                        Holds small reusable helper
                                      functions

  `src/server.js`                     Configures and starts the Express
                                      server

  `.env`                              Stores private environment values
                                      such as the AI API key

  `.env.example`                      Shows the required environment
                                      variable names without real secrets

  `package.json`                      Backend dependencies and scripts
  -----------------------------------------------------------------------

**Important:** Never place a real AI API key in frontend code or commit
the `.env` file to Git.

## 6. Feature-to-File Mapping

  ---------------------------------------------------------------------------
  Feature                 Main frontend location      Main backend location
  ----------------------- --------------------------- -----------------------
  Dashboard interface     `src/pages/Dashboard.jsx`   Not applicable

  Reusable UI elements    `src/components/`           Not applicable

  Send URL or video to    `src/services/`             `src/routes/` and
  server                                              `src/controllers/`

  Video analysis          Display results in          `src/services/`
                          `Dashboard.jsx`             

  Content idea generation Display results in          `src/services/`
                          `Dashboard.jsx`             

  AI API communication    Not directly from the       `src/services/`
                          browser                     

  Server startup          Not applicable              `src/server.js`
  ---------------------------------------------------------------------------

The exact filenames for routes, controllers, and services can be created
when each feature is implemented. Keep the initial structure small.

## 7. Required Dependencies

### Frontend

-   `react`
-   `react-dom`
-   `vite`
-   `tailwindcss`

### Backend

-   `express`
-   `cors`
-   `dotenv`
-   `nodemon` (development dependency)

Install only the dependencies needed for the selected implementation.
Add a video-upload middleware only when implementing MP4 upload.

## 8. Windows Setup Commands

Run these commands in a terminal from the location where you want to
create the project.

### Create the main folder

``` bash
mkdir VIRALIQ
cd VIRALIQ
mkdir frontend backend
```

### Create the React frontend with Vite

``` bash
cd frontend
npm create vite@latest . -- --template react
npm install
```

Configure Tailwind CSS using the installation instructions for the
Tailwind version selected for the project.

### Set up the Express backend

``` bash
cd ../backend
npm init -y
npm install express cors dotenv
npm install --save-dev nodemon
```

Create the `src` folder and the subfolders shown in the backend
structure.

## 9. Environment Variables

Keep private configuration in `backend/.env`.

Example `.env.example`:

``` env
PORT=5000
AI_API_KEY=your_api_key_here
```

Use the actual variable name required by the chosen AI provider. Put
real credentials only in `.env`, keep `.env` out of Git, and do not
share API keys in screenshots or source code.

## 10. Development Rules

1.  Build and test one part at a time.
2.  Start with the frontend project setup.
3.  Create the basic dashboard before connecting AI.
4.  Set up and test the Express backend separately.
5.  Connect frontend and backend after both run correctly.
6.  Integrate one AI provider first.
7.  Test URL input and MP4 upload separately.
8.  Show clear errors when a URL cannot be accessed or a video cannot be
    processed.
9.  Do not invent views, likes, comments, or other engagement metrics if
    they are unavailable.
10. Use Instagram content only through permitted access methods and
    respect platform terms.

## 11. Simple V1 Scope

### Included

-   React dashboard
-   Instagram Reel URL input
-   MP4 upload fallback
-   AI video summary
-   Hook analysis
-   Content type identification
-   Explanation of why the content may perform well
-   2 new content ideas
-   3 hook suggestions
-   1 complete script
-   Caption and hashtags

### Not included in V1

-   AI video generation
-   Video editing
-   Automatic Instagram posting
-   Post scheduling
-   Competitor tracking
-   Advanced analytics
-   Multi-platform support
-   User subscription and payment system
-   Database-backed history

These can be considered for later versions after the Simple V1 works
reliably.

## 12. Recommended Development Order

  -----------------------------------------------------------------------
  Step                    Task                    Expected result
  ----------------------- ----------------------- -----------------------
  1                       Create the project      VIRALIQ folder
                          folders                 structure exists

  2                       Set up React with Vite  Frontend runs locally

  3                       Build the dashboard UI  User can see and use
                                                  the basic interface

  4                       Set up Node.js and      Backend server runs
                          Express                 locally

  5                       Connect frontend and    Frontend can call a
                          backend                 test API

  6                       Integrate one AI API    Backend can communicate
                                                  with the AI provider

  7                       Implement video         Analysis results appear
                          analysis                in the dashboard

  8                       Implement content       Ideas, hooks, script,
                          generation              caption, and hashtags
                                                  appear
  -----------------------------------------------------------------------

Complete and test each step before moving to the next one.

------------------------------------------------------------------------

**Document:** VIRALIQ -- Project Folder Structure & File
Responsibilities\
**Version:** Simple V1
