VIRALIQ – System Workflow Document
Version: Simple V1
1. System Workflow Overview
- Project workflow introduction
- System architecture overview
- Main system process
2. User Workflow
- Open VIRALIQ
- Access Dashboard
- Select required module
- Submit input
- View results
3. Video Input Workflow
- Instagram Reel URL input
- MP4 video upload
- Input method selection
- URL validation
- File type validation
- File size validation
- Input error handling
4. Video Processing Workflow
- Receive video input
- Validate video
- Check video accessibility
- Process available video content
- Extract supported video/audio information
- Prepare AI input
- Handle processing failures
5. AI Video Analysis Workflow
- Send video content to AI API
- Generate video summary
- Analyse opening hook
- Identify content type
- Identify possible performance factors
- Prepare analysis response
- Display analysis results
6. AI New Content Generation Workflow
- Receive successful analysis context
- Prepare content generation request
- Generate two new content ideas
- Generate three unique hooks
- Generate one complete video script
- Generate caption
- Generate relevant hashtags
- Validate AI response
- Display generated content
7. Frontend Workflow
- Dashboard rendering
- User input handling
- API request handling
- Loading state
- Success state
- Error state
- Results display
8. Backend Workflow
- Receive frontend requests
- Validate request data
- Handle URL or MP4 upload
- Process video input
- Communicate with AI API
- Format AI response
- Return response to frontend
- Handle backend errors
9. AI API Integration Workflow
- Configure AI API
- Store API key securely
- Prepare AI prompts
- Send supported input
- Receive AI response
- Validate response format
- Handle API errors and timeouts
10. Error Handling Workflow
- Invalid URL
- Inaccessible Instagram Reel
- Unsupported video file
- File size exceeded
- Upload failure
- Video processing failure
- AI API failure
- AI timeout
- Invalid AI response
- Network error
11. Complete System Flow Diagram
             USER
               |
               v
         VIRALIQ DASHBOARD
               |
               v
         SELECT INPUT TYPE
               |
        +------+------+
        |             |
        v             v
    REEL URL       MP4 UPLOAD
        |             |
        +------+------+
               |
               v
         INPUT VALIDATION
               |
               v
        VIDEO PROCESSING
               |
               v
          AI API REQUEST
               |
               v
        AI VIDEO ANALYSIS
               |
               v
         ANALYSIS RESULTS
               |
               v
       AI CONTENT GENERATION
               |
               v
       CONTENT VALIDATION
               |
               v
       DISPLAY FINAL RESULTS
               |
               v
              END


12. Frontend–Backend Communication
- API request flow
- API response flow
- Request validation
- Response validation
- HTTP status handling
- Error response handling
13. System States
- Initial State
- Input Selected
- Validating
- Processing
- Analysing
- Analysis Completed
- Generating Content
- Generation Completed
- Failed State
14. Security Workflow
- API key protection
- Backend environment variables
- File validation
- Upload size restrictions
- Secure error handling
- Temporary file cleanup
- Safe input processing
15. Workflow Testing
- URL input testing
- MP4 upload testing
- Video analysis testing
- Content generation testing
- API integration testing
- Error handling testing
- Frontend–backend integration testing
16. V1 Workflow Scope
Included:
- Instagram Reel URL input where supported
- MP4 upload
- Video processing
- AI video analysis
- AI content generation
- Frontend–backend communication
- Error handling
Not Included:
- Automatic Instagram posting
- Video editing
- Video generation
- Content scheduling
- Competitor analysis
- Advanced analytics
- Multi-platform integration