# Event Section Integration Guide

## Overview
The website's event section is now fully connected to the admin panel's event management section. Events created/edited/deleted in the admin panel are automatically synced with the website.

## Architecture

### Data Flow
```
Admin Panel (admin.html)
    ↓
Firebase Firestore + REST API Backend
    ↓
Website Frontend (index.html)
    ↓
Display Events to Users
```

## Setup Details

### 1. Admin Panel (Admin Dashboard)
**File:** `admin.html`

The admin panel has an "Events Management" tab where admins can:
- **Create Events** - Add new events with title, date, location, status, image URL, and description
- **Edit Events** - Update existing event details
- **Delete Events** - Remove events from the system

**Event Form Fields:**
- Event Title (required)
- Event Date (required)
- Location (required)
- Status (Upcoming, Ongoing, or Past)
- Event Image URL (required)
- Description (required)

### 2. Storage Locations

#### Firebase Firestore
- **Collection:** `events`
- **Purpose:** Admin panel display and real-time updates
- **Fields:** title, date, location, status, imageUrl, description, createdAt, updatedAt

#### SQLite Database
- **Table:** `events`
- **Purpose:** Website display via REST API
- **Fields:** id, title, description, date, time, location, image_url, status, category, capacity, created_at

### 3. API Endpoints

All endpoints are available at `/api/events`:

#### GET /api/events
- **Purpose:** Get all events (with optional status filter)
- **Query Parameters:** `status` (optional) - Filter by status
- **Response:** Array of event objects
- **Example:** `GET /api/events?status=upcoming`

#### GET /api/events/:id
- **Purpose:** Get a single event by ID
- **Response:** Event object
- **Example:** `GET /api/events/1`

#### POST /api/events
- **Purpose:** Create a new event (called automatically by admin panel)
- **Request Body:**
```json
{
  "title": "Annual Tech Fest",
  "date": "2026-03-15",
  "location": "Tech Center",
  "status": "upcoming",
  "image_url": "https://example.com/image.jpg",
  "description": "Explore cutting-edge technologies"
}
```
- **Response:** Created event object with ID

#### PUT /api/events/:id
- **Purpose:** Update an existing event (called automatically by admin panel)
- **Request Body:** Same as POST, but only fields to update
- **Response:** Success message

#### DELETE /api/events/:id
- **Purpose:** Delete an event (called automatically by admin panel)
- **Response:** Success message

#### POST /api/events/:id/register
- **Purpose:** Register a user for an event
- **Authentication:** Required (user must be logged in)
- **Response:** Success message

#### GET /api/events/user/my-events
- **Purpose:** Get events user is registered for
- **Authentication:** Required
- **Response:** Array of registered events

### 4. Website Event Display

**File:** `index.html` and `script.js`

The website displays events in two main sections:

#### Home Page
Shows a preview of upcoming events with:
- Event image
- Event title
- Event date
- Event description

#### Events Page
Full events listing with filtering options:
- All Events
- Upcoming Events
- Ongoing Events
- Past Events

**Data Loading:**
- Events are loaded from `/api/events` endpoint when the events page is opened
- Events are automatically reloaded after user registration
- Initial load happens when page first loads

### 5. Synchronization Process

When an admin creates/updates/deletes an event:

1. **Admin saves to Firebase** ✓ (for admin panel display)
2. **Admin syncs to REST API** ✓ (for website display)
   - POST request to `/api/events` for new events
   - PUT request to `/api/events/:id` for updates
   - DELETE request to `/api/events/:id` for deletions

3. **Website's script.js loads from REST API** ✓
   - Fetches from `/api/events` endpoint
   - Displays events in real-time

## Testing the Integration

### Test 1: Create an Event
1. Go to admin panel (admin.html)
2. Enter admin code to access dashboard
3. Click on "Events" tab
4. Fill out event form with:
   - Title: "Test Event"
   - Date: (select a future date)
   - Location: "Test Location"
   - Status: "Upcoming"
   - Image URL: (any valid image URL)
   - Description: "Test event description"
5. Click "Add Event"
6. Go to website Events page
7. **Expected Result:** New event appears in the list

### Test 2: Edit an Event
1. Go to admin panel Events tab
2. Click "Edit" button on any event
3. Modify the event title
4. Click "Update Event"
5. Go to website Events page
6. **Expected Result:** Event title is updated

### Test 3: Delete an Event
1. Go to admin panel Events tab
2. Click "Delete" button on any event
3. Confirm the deletion
4. Go to website Events page
5. **Expected Result:** Event is removed from the list

### Test 4: Filter Events
1. Go to website Events page
2. Click on filter buttons: "Upcoming", "Ongoing", "Past"
3. **Expected Result:** Events are filtered according to status

## Troubleshooting

### Events Not Appearing on Website
1. Check browser console (F12) for API errors
2. Verify the backend server is running (`server.js`)
3. Check if events exist in SQLite database: `college_events.db`
4. Ensure `/api/events` endpoint is accessible

### Admin Panel Not Saving
1. Check Firebase configuration in admin.html
2. Verify Firebase collection 'events' has proper permissions
3. Check if backend API is responding (check `/api/health` endpoint)

### Real-time Sync Issues
1. Verify network connectivity
2. Check browser console for CORS errors
3. Ensure admin panel code includes API sync calls
4. Check if PUT/DELETE endpoints are properly implemented

## Database Schema

### SQLite Events Table
```sql
CREATE TABLE events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    description TEXT,
    date TEXT NOT NULL,
    time TEXT,
    location TEXT,
    image_url TEXT,
    status TEXT DEFAULT 'upcoming',
    category TEXT,
    capacity INTEGER,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
)
```

## Future Enhancements

1. **Real-time Updates** - Use WebSockets to sync across all instances
2. **Admin Approval** - Add approval workflow for event creation
3. **Event Categories** - Implement event categorization
4. **Event Analytics** - Track event views and registrations
5. **Calendar View** - Display events in a calendar format

## Notes

- Event status values in the admin form are automatically converted to lowercase when saved to the database
- Image URLs are stored as-is; ensure they're valid and accessible
- Event registrations are tracked separately in the `event_registrations` table
- All timestamps are in the server's timezone

---

**Last Updated:** February 20, 2026
**Status:** ✅ Integration Complete
