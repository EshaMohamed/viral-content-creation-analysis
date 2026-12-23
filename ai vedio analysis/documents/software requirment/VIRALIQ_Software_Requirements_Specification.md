# VIRALIQ – Software Requirements Specification (SRS)

**Project Version:** Simple V1  
**Document Type:** Software Requirements Specification  
**Project Type:** AI-Powered Web Application  
**Primary Platform:** Instagram Reels  
**Status:** Initial Requirements Baseline

---

## Document Control

| Item | Details |
|---|---|
| Project Name | VIRALIQ |
| Version | Simple V1 |
| Document | Software Requirements Specification (SRS) |
| Main Modules | AI Video Analysis, AI New Content Generation |
| Frontend | React + Vite |
| Styling | Tailwind CSS |
| Backend | Node.js + Express |
| AI Integration | One AI API |
| Database | Not required for the initial V1 scope |

## Table of Contents

1. Purpose
2. Product Scope
3. User Classes
4. Overall System Description
5. Functional Requirements
6. Input Requirements
7. Output Requirements
8. External Interface Requirements
9. Non-Functional Requirements
10. Error Handling Requirements
11. Data and Privacy Requirements
12. Constraints and Assumptions
13. Acceptance Criteria
14. Out of Scope
15. Future Enhancements

---

## 1. Purpose

This document defines the software requirements for VIRALIQ Simple V1. It describes what the application must do, how users interact with it, what inputs and outputs are expected, and the conditions that must be satisfied before the initial version can be considered complete.

This SRS is intended to guide development and testing. It does not prescribe every internal implementation detail.

## 2. Product Scope

VIRALIQ is an AI-powered web application that helps users analyse Instagram Reel content and generate new content suggestions.

The initial version contains only two main modules:

1. **AI Video Analysis**
2. **AI New Content Generation**

Users can provide a Reel URL where supported or upload an MP4 video. The system analyses only the video content that it can legitimately and successfully access.

### 2.1 Product Goals

- Make Reel content easier to understand.
- Explain the opening hook and general content type.
- Describe possible content-related performance factors.
- Help users create fresh ideas and scripts.
- Provide a simple and understandable interface.

### 2.2 Success Outcome

A user should be able to submit supported video input, receive an analysis report, and generate the defined content suggestions without needing to use separate tools for each task.

## 3. User Classes

| User Type | Description | Main Activities |
|---|---|---|
| Content Creator | Creates short-form videos | Analyse Reels and plan new content |
| Instagram Influencer | Publishes content for an audience | Understand hooks and generate ideas |
| Digital Marketer | Plans social media content | Review content patterns and prepare scripts |
| Beginner Creator | Is learning to create Reels | Get help with ideas, hooks, and scripts |
| Social Media Manager | Plans content for a brand or client | Prepare content suggestions |

Simple V1 does not require separate user roles or account permissions.

## 4. Overall System Description

### 4.1 Product Perspective

VIRALIQ is a browser-based web application with a React frontend and a Node.js + Express backend. The backend communicates with one selected AI API.

### 4.2 High-Level Architecture

```text
+----------------------+
|        User          |
|    Web Browser       |
+----------+-----------+
           |
           v
+----------------------+
|   React + Vite UI    |
|     Dashboard        |
+----------+-----------+
           |
           v
+----------------------+
|  Node.js + Express   |
|      Backend        |
+----------+-----------+
           |
           v
+----------------------+
| Video Input Handling |
| URL / MP4 Upload     |
+----------+-----------+
           |
           v
+----------------------+
|   AI API Service     |
| Analysis / Generation|
+----------+-----------+
           |
           v
+----------------------+
| Results to Dashboard |
+----------------------+
```

This diagram shows the logical flow. The actual video-processing method must be selected and implemented according to the capabilities and permitted usage of the chosen services.

### 4.3 Operating Environment

- A modern desktop or mobile web browser.
- Frontend development environment using React and Vite.
- Backend runtime using a supported Node.js version.
- Internet connection for backend and AI API communication.
- Server access to the selected AI provider.
- Sufficient server resources and upload limits for supported MP4 files.

## 5. Functional Requirements

Functional requirements describe the actions the system must perform.

### 5.1 Module 01 – AI Video Analysis

| ID | Requirement | Priority |
|---|---|---|
| FR-01 | The system shall provide an input field for an Instagram Reel URL. | Must |
| FR-02 | The system shall provide an option to upload an MP4 video. | Must |
| FR-03 | The system shall validate that the submitted URL is in an accepted format before processing. | Must |
| FR-04 | The system shall validate the uploaded file type and configured file-size limit. | Must |
| FR-05 | The system shall allow the user to start video analysis. | Must |
| FR-06 | The backend shall process only video content that is accessible through a supported and permitted method. | Must |
| FR-07 | The system shall send the available video content or supported representation to the selected AI service. | Must |
| FR-08 | The system shall display a short video summary when analysis succeeds. | Must |
| FR-09 | The system shall display an explanation of the opening hook. | Must |
| FR-10 | The system shall identify the general content type. | Must |
| FR-11 | The system shall display possible content-related reasons the Reel may perform well. | Must |
| FR-12 | The system shall show a clear error if the video cannot be accessed or analysed. | Must |

### 5.2 Module 02 – AI New Content Generation

| ID | Requirement | Priority |
|---|---|---|
| FR-13 | The system shall allow content generation using a successful video analysis as context. | Must |
| FR-14 | The system shall generate exactly two new content ideas in the normal successful response. | Must |
| FR-15 | The system shall generate three distinct hooks. | Must |
| FR-16 | The system shall generate one complete video script. | Must |
| FR-17 | The system shall generate a caption for the suggested content. | Must |
| FR-18 | The system shall generate relevant hashtags. | Must |
| FR-19 | The system shall display generated content in clearly labelled sections. | Must |
| FR-20 | The system should avoid copying the source video's script and should provide original suggestions. | Must |

### 5.3 General User Interface Requirements

| ID | Requirement | Priority |
|---|---|---|
| FR-21 | The system shall provide a dashboard as the main application screen. | Must |
| FR-22 | The dashboard shall clearly present the two main modules. | Must |
| FR-23 | The system shall show a loading state while an analysis or generation request is running. | Must |
| FR-24 | The system shall prevent accidental repeated submission while the same request is processing. | Should |
| FR-25 | The system shall display success and error messages in understandable language. | Must |

## 6. Input Requirements

### 6.1 Instagram Reel URL

| Field | Requirement |
|---|---|
| Input Type | Text / URL |
| Required | Yes, when URL input is selected |
| Validation | Must be a valid URL format and accepted by the supported processing method |
| Invalid Input | Show a clear validation message |
| Inaccessible Reel | Explain that the URL could not be processed and offer MP4 upload |

A syntactically valid URL does not mean that Instagram video content is accessible. Private, restricted, deleted, login-protected, or otherwise unavailable content may not be processed.

### 6.2 MP4 Video Upload

| Field | Requirement |
|---|---|
| Input Type | Video file |
| Supported Format | MP4 for Simple V1 |
| Required | Yes, when upload input is selected |
| File Validation | Check extension and actual file content where possible |
| File Size | Enforce a configurable maximum upload size |
| Invalid File | Show a clear error message |

The maximum file size and video-duration limits must be decided during technical setup based on the selected hosting environment and AI provider.

## 7. Output Requirements

### 7.1 AI Video Analysis Output

The successful analysis response must contain:

| Output Field | Description |
|---|---|
| Video Summary | Main topic and message of the video |
| Hook Analysis | Explanation of the opening hook |
| Content Type | General category or format |
| Possible Performance Factors | Reasoned content observations that may help explain audience interest |

### 7.2 AI New Content Generation Output

| Output Field | Expected Quantity |
|---|---:|
| New Content Ideas | 2 |
| Hooks | 3 |
| Complete Script | 1 |
| Caption | 1 |
| Hashtag Set | 1 relevant set |

The system must not invent views, likes, comments, shares, retention, or other engagement measurements. If actual metrics are not available from a permitted source, they must not be presented as measured facts.

## 8. External Interface Requirements

### 8.1 User Interface

The application shall provide:

- A clear VIRALIQ dashboard.
- An Instagram Reel URL input.
- An MP4 upload control.
- An Analyse action.
- An analysis-results area.
- A Generate Content action.
- A content-results area.
- Loading, empty, success, and error states.

The interface should be responsive and usable on common desktop, tablet, and mobile screen sizes.

### 8.2 Backend API Interface

The backend shall expose API endpoints for the frontend to submit video input and request content generation.

Suggested initial endpoint design:

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/analyze/url` | Submit a Reel URL for analysis |
| POST | `/api/analyze/upload` | Submit an MP4 upload for analysis |
| POST | `/api/content/generate` | Generate new content from analysis context |
| GET | `/api/health` | Check whether the backend is running |

These are proposed endpoint names for implementation. Request and response schemas must be documented before frontend-backend integration.

### 8.3 AI Service Interface

- The backend shall communicate with one selected AI provider.
- API credentials shall be stored on the backend, not exposed in frontend code.
- The backend shall handle provider errors and timeouts.
- The system shall use only input formats supported by the selected provider.
- Prompts and responses should be structured so the application can display each required output field.

## 9. Non-Functional Requirements

Non-functional requirements describe the expected quality and operating behaviour of the application.

### 9.1 Usability

- The dashboard should be simple for beginners.
- Important actions should be clearly labelled.
- Error messages should explain what the user can do next.
- Results should be divided into readable sections.

### 9.2 Performance

- The interface should remain responsive while backend requests are running.
- The application should show a loading indicator for long-running tasks.
- Request timeouts and upload limits should be configured.
- Processing time may vary based on video size, network conditions, and AI provider response time.

No fixed analysis-speed guarantee is defined for Simple V1.

### 9.3 Security

- AI API keys must be stored in backend environment variables.
- Secret files such as `.env` must not be committed to Git.
- Uploaded files must be validated before processing.
- The backend must enforce upload-size limits.
- Errors returned to the user must not expose secret keys or internal stack traces.
- External URLs and uploaded files must be handled defensively.

### 9.4 Reliability

- The application must handle invalid input without crashing.
- AI provider failures must result in a clear error response.
- The user must be able to retry a failed request.
- The system must not show fabricated successful results after a failed operation.

### 9.5 Maintainability

- Frontend and backend code must remain in separate folders.
- Related code should be organised into components, routes, controllers, and services where appropriate.
- Configuration values should be kept separate from application source code.
- API request and response formats should be documented.

### 9.6 Compatibility

- Support current versions of common modern browsers.
- Provide a responsive layout for desktop, tablet, and mobile.
- Do not depend on a browser feature without checking its availability where necessary.

## 10. Error Handling Requirements

The system must handle at least the following cases:

| Error Case | Expected System Behaviour |
|---|---|
| Empty URL | Ask the user to enter a URL |
| Invalid URL | Display a validation message |
| Unsupported URL | Explain that the URL type is not supported |
| Inaccessible Reel | Offer MP4 upload as an alternative |
| No uploaded file | Ask the user to select a file |
| Unsupported file type | Reject the file and explain accepted format |
| File exceeds limit | Reject the file and show the configured limit |
| Upload failure | Display an error and allow retry |
| AI API failure | Display a service error without exposing secrets |
| AI timeout | Stop waiting after the configured timeout and allow retry |
| Empty or malformed AI response | Do not display it as a successful result; show an error |
| Network failure | Inform the user and allow retry |

## 11. Data and Privacy Requirements

- Simple V1 does not require a database.
- The application should process user-submitted video input only for the requested operation.
- Uploaded temporary files should be removed after processing when they are no longer required.
- The application should not retain or publish user videos without a clearly defined reason and user notice.
- API keys and other secrets must never be included in frontend responses.
- The project must respect applicable platform terms, copyright requirements, and privacy obligations.
- If logging is added, avoid logging API secrets or unnecessary sensitive user content.

The final retention and deletion behaviour must be confirmed during implementation.

## 12. Constraints and Assumptions

### 12.1 Constraints

- The project is limited to Instagram Reels in Simple V1.
- Only URL input where supported and MP4 upload are included.
- Only one AI API is planned initially.
- Instagram URL access is not guaranteed.
- Video and audio processing depends on the chosen technical services.
- AI output may be inaccurate and requires user judgement.
- Viral performance cannot be guaranteed.

### 12.2 Assumptions

- The user has access to a modern browser.
- The application backend can connect to the selected AI provider.
- The selected AI provider supports the chosen video input or processing workflow.
- The user has the right to submit the video for analysis.
- The project owner will choose and configure API credentials before AI integration testing.

## 13. Acceptance Criteria

Simple V1 can be considered ready for initial release when the following tests pass:

### 13.1 Video Input and Analysis

- [ ] The dashboard loads successfully.
- [ ] The user can enter a Reel URL.
- [ ] Invalid URLs are rejected with a clear message.
- [ ] The user can select an MP4 file.
- [ ] Unsupported files and oversized files are rejected.
- [ ] A supported and accessible video can be submitted for analysis.
- [ ] Successful analysis displays a summary.
- [ ] Successful analysis displays hook analysis.
- [ ] Successful analysis identifies the content type.
- [ ] Successful analysis displays possible performance factors.
- [ ] Inaccessible or failed inputs display a useful error.

### 13.2 Content Generation

- [ ] The user can request content generation after successful analysis.
- [ ] The response contains two content ideas.
- [ ] The response contains three hooks.
- [ ] The response contains one complete script.
- [ ] The response contains a caption.
- [ ] The response contains relevant hashtags.
- [ ] Results are displayed in clearly labelled sections.
- [ ] Failed or malformed AI responses are not shown as successful results.

### 13.3 General Quality

- [ ] Loading states are visible during requests.
- [ ] The application does not expose AI API credentials.
- [ ] The dashboard is usable on desktop and mobile screen sizes.
- [ ] The backend health endpoint responds correctly.
- [ ] No fake engagement metrics or viral guarantees are displayed.

## 14. Out of Scope

The following items are explicitly excluded from Simple V1:

- User registration and login.
- Subscription plans and payment processing.
- Database-backed user history.
- Automatic video generation.
- Video editing and rendering.
- Automatic posting to Instagram.
- Post scheduling.
- Advanced analytics and charts.
- Competitor tracking.
- Multi-platform social media analysis.
- Team accounts and role-based access.

Any change to this scope should be recorded as a separate requirement and reviewed before implementation.

## 15. Future Enhancements

Possible future versions may include:

- Advanced analytics and reporting.
- Competitor content analysis using permitted data sources.
- Content performance tracking using available authorised metrics.
- Support for additional social media platforms.
- AI video generation.
- User accounts and saved analysis history, if required.

These features are not requirements for Simple V1.

---

## Final Requirements Summary

| Requirement Area | Simple V1 Decision |
|---|---|
| Primary Platform | Instagram Reels |
| Input Methods | Reel URL where supported, or MP4 upload |
| Main Module 1 | AI Video Analysis |
| Main Module 2 | AI New Content Generation |
| Analysis Results | Summary, hook, content type, possible performance factors |
| Generated Content | 2 ideas, 3 hooks, 1 script, caption, hashtags |
| Frontend | React + Vite |
| Styling | Tailwind CSS |
| Backend | Node.js + Express |
| AI Provider | One AI API |
| Database | Not required initially |
| Automatic Posting | Excluded |
| Video Generation / Editing | Excluded |
| Advanced Analytics | Excluded |

## Approval Note

This SRS defines the initial Simple V1 requirements baseline for VIRALIQ. Any new feature, changed output quantity, or technology change should be reviewed and reflected in this document before it becomes part of the development scope.

**Document Title:** VIRALIQ – Software Requirements Specification (SRS)  
**Version:** Simple V1
