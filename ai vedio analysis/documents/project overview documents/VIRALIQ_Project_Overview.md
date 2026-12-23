# VIRALIQ – Project Overview Document

**Project Version:** Simple V1  
**Project Type:** AI-Powered Web Application  
**Domain:** Artificial Intelligence + Social Media Content Analysis  
**Primary Platform:** Instagram Reels

---

## Document Information

| Item | Details |
|---|---|
| Project Name | VIRALIQ |
| Version | Simple V1 |
| Document Type | Project Overview |
| Primary Platform | Instagram Reels |
| Main Purpose | Analyse Instagram Reels and generate new content ideas using AI |
| Frontend | React + Vite |
| Styling | Tailwind CSS |
| Backend | Node.js + Express |
| AI Integration | One AI API |
| Database | Not required for the initial Simple V1 |

---

## Table of Contents

1. Project Introduction
2. Project Background
3. Problem Statement
4. Project Objectives
5. Project Scope
6. Target Users
7. Project Workflow
8. Technology Overview
9. Basic Project Folder Structure
10. Expected Project Output
11. Project Limitations
12. Future Enhancements

---

## 1. Project Introduction

VIRALIQ is an AI-powered web application designed to help content creators understand Instagram Reels and develop new content ideas.

A user can provide an Instagram Reel URL or upload an MP4 video. The application processes the available video content and uses an AI API to produce an analysis report.

Based on the analysis, VIRALIQ can also suggest new content ideas, hooks, a video script, captions, and relevant hashtags.

The goal of Simple V1 is to provide two focused features:

- AI Video Analysis
- AI New Content Generation

VIRALIQ is an analysis and content-planning assistant. It does not guarantee that a video will become viral.

## 2. Project Background

Instagram creators publish videos regularly, but understanding why a particular Reel may attract attention can be difficult.

Creators may need to study the opening hook, topic, presentation, and structure of a video before planning their next post. They may also find it difficult to develop fresh ideas and write scripts consistently.

AI can help organise this work by summarising available video content, identifying its hook and content type, and suggesting new content directions.

VIRALIQ brings these tasks together in one simple web application.

## 3. Problem Statement

Content creators commonly face the following challenges:

- **Understanding content:** It can be difficult to quickly understand the main message and structure of a Reel.
- **Identifying hooks:** Creators may not know how the opening seconds try to capture attention.
- **Finding new ideas:** Coming up with fresh and relevant content ideas regularly can be challenging.
- **Writing scripts:** Turning an idea into a complete video script takes time.
- **Planning captions and hashtags:** Creators need help preparing supporting text for their content.

VIRALIQ aims to make these tasks easier through AI-assisted analysis and content suggestions.

## 4. Project Objectives

The main objectives of VIRALIQ Simple V1 are to:

1. Accept an Instagram Reel URL or an MP4 video upload.
2. Analyse the video content that is successfully made available to the application.
3. Generate a short video summary.
4. Analyse the video's opening hook.
5. Identify the general content type.
6. Explain possible reasons the video may perform well.
7. Generate new content ideas based on the analysed video.
8. Provide hooks, a script, captions, and relevant hashtags.

## 5. Project Scope

Simple V1 contains only two main modules.

### 5.1 Module 01 – AI Video Analysis

**Input options**

- Instagram Reel URL
- MP4 video upload

**Analysis output**

| Feature | Description |
|---|---|
| Video Summary | A short explanation of the main video content |
| Hook Analysis | An explanation of how the video begins and attempts to capture attention |
| Content Type | The general category or format of the video |
| Possible Performance Factors | Content-related reasons the Reel may attract attention |

The analysis must be based on the video content and data actually available to the application. If a Reel URL cannot be accessed, the user should be able to use the MP4 upload option.

### 5.2 Module 02 – AI New Content Generation

Using the available analysis as context, VIRALIQ generates:

| Output | Quantity |
|---|---:|
| New Content Ideas | 2 |
| Unique Hooks | 3 |
| Complete Video Script | 1 |
| Caption | Generated |
| Relevant Hashtags | Generated |

The generated content should be original suggestions inspired by the topic or content pattern. It should not simply copy the source video's script.

### 5.3 Out of Scope for Simple V1

The following features are not part of the initial version:

- Automatic video generation
- Video editing
- Automatic Instagram posting
- Post scheduling
- Competitor analytics
- Advanced analytics dashboards
- Multi-platform analysis
- Paid subscription or billing system
- User authentication and account management

These may be considered in future versions.

## 6. Target Users

VIRALIQ is intended for:

- **Content Creators:** People who regularly create and publish social media videos.
- **Instagram Influencers:** Creators who want help planning their next Reels.
- **Digital Marketers:** People who prepare social media content for brands or clients.
- **Beginners:** People who are learning to create short-form video content.
- **Social Media Managers:** People who plan and manage social media content.

## 7. Project Workflow

The basic Simple V1 workflow is:

```text
        USER
         |
         v
  Choose Input Method
         |
    +----+----+
    |         |
    v         v
Instagram   MP4 Video
Reel URL     Upload
    |         |
    +----+----+
         |
         v
 Video Access / Processing
         |
         v
   AI Video Analysis
         |
         v
    Analysis Report
         |
         v
 AI New Content Generation
         |
         v
  2 Ideas + 3 Hooks
  + 1 Script + Caption
  + Relevant Hashtags
```

**Workflow explanation**

1. The user opens the VIRALIQ application.
2. The user enters an Instagram Reel URL or uploads an MP4 video.
3. The backend checks and processes the input using the supported processing method.
4. The available video content is sent for AI analysis.
5. The application displays the analysis report.
6. The user can request new content suggestions based on the analysis.
7. The application displays two ideas, three hooks, one complete script, a caption, and relevant hashtags.

## 8. Technology Overview

| Component | Technology | Purpose |
|---|---|---|
| Frontend | React + Vite | Builds the user interface and dashboard |
| Styling | Tailwind CSS | Creates the application's visual design |
| Backend | Node.js | Runs server-side JavaScript |
| Backend Framework | Express | Creates API routes and handles frontend requests |
| AI Integration | One AI API | Analyses available video content and generates suggestions |

**Important:** The AI API does not automatically provide access to every Instagram Reel. The application must use a supported and permitted method to obtain video content. MP4 upload is the fallback when a URL cannot be accessed.

A database is not required for the initial Simple V1 unless a later requirement makes persistent storage necessary.

## 9. Basic Project Folder Structure

```text
VIRALIQ/
│
├── frontend/
│   └── React + Vite application
│
├── backend/
│   └── Node.js + Express application
│
├── README.md
│
└── .gitignore
```

| Folder / File | Responsibility |
|---|---|
| `frontend/` | Contains the dashboard and user interface |
| `backend/` | Contains server logic and API endpoints |
| `README.md` | Explains the project and how to run it |
| `.gitignore` | Excludes unnecessary files and sensitive local files from Git |

The detailed frontend and backend file structure is documented separately in the **VIRALIQ – Project Folder Structure & File Responsibilities** document.

## 10. Expected Project Output

At the end of Simple V1 development, the application should allow a user to:

1. Open a clean VIRALIQ dashboard.
2. Enter an Instagram Reel URL or upload an MP4 video.
3. Start the AI video analysis.
4. View the video summary, hook analysis, content type, and possible performance factors.
5. Generate two new content ideas.
6. Receive three unique hooks.
7. Receive one complete video script.
8. View a caption and relevant hashtags.

The application should display clear error messages when a video cannot be accessed or processed. It must not show invented engagement statistics or claim that a video is guaranteed to go viral.

## 11. Project Limitations

The initial version has the following limitations:

- **Instagram URL access:** Some Instagram Reels may not be accessible because of platform restrictions, privacy settings, login requirements, or technical limitations.
- **MP4 fallback:** Users may need to upload the video directly when URL processing is unavailable.
- **Video and audio quality:** Analysis quality depends on the content that can be successfully extracted and understood.
- **AI accuracy:** AI-generated summaries and recommendations may contain mistakes and should be reviewed by the user.
- **No viral guarantee:** VIRALIQ cannot guarantee views, reach, engagement, or viral success.
- **No invented metrics:** The application must not make up views, likes, comments, shares, or other engagement statistics.
- **API dependency:** AI features depend on the selected AI provider, its availability, pricing, limits, and supported input formats.

## 12. Future Enhancements

The following ideas may be considered after Simple V1 is completed and tested:

| Future Feature | Description |
|---|---|
| Advanced Analytics | More detailed content analysis and reporting |
| Competitor Analysis | Compare publicly available content patterns from selected creators |
| Content Performance Tracking | Track performance data when a permitted data source is available |
| Multi-Platform Support | Extend analysis to other supported social media platforms |
| Video Generation | Generate videos from scripts and other user-provided inputs |

These are future possibilities only. They must not be added to the Simple V1 development scope without a separate project decision.

---

## Simple V1 – Final Scope Summary

| Area | Included in V1 |
|---|---|
| Instagram Reel URL input | Yes, where access is supported |
| MP4 video upload | Yes |
| AI Video Analysis | Yes |
| Video Summary | Yes |
| Hook Analysis | Yes |
| Content Type Identification | Yes |
| Possible Performance Factors | Yes |
| New Content Ideas | 2 |
| New Hooks | 3 |
| Complete Script | 1 |
| Caption | Yes |
| Hashtags | Yes |
| Automatic Video Generation | No |
| Video Editing | No |
| Automatic Posting | No |
| Advanced Analytics | No |

## Conclusion

VIRALIQ Simple V1 is a focused AI-powered application for Instagram Reel analysis and new content planning. By keeping the first version limited to two main modules, the project can be developed, tested, and improved step by step.

The first development priority is to build a working application that accepts supported video input, produces a useful AI analysis, and generates practical new content suggestions.

---

**Document Title:** VIRALIQ – Project Overview Document  
**Version:** Simple V1  
**Status:** Initial Project Scope
