# Frontend-Backend Integration Guide

## 📋 Overview
The NavChetan College Events Portal has been successfully integrated with the following components:

### Backend (Express.js + SQLite)
- **Server**: `server.js` - Express server configuration
- **Database**: SQLite with initialized tables for users, events, clubs, workshops, registrations, and contact messages
- **Authentication**: JWT-based with bcrypt password hashing
- **API Routes**:
  - `/api/auth` - Login & Registration
  - `/api/events` - Events listing and registration
  - `/api/clubs` - Clubs information
  - `/api/workshops` - Workshops and registration
  - `/api/contact` - Contact form submissions
  - `/api/users` - User dashboard

### Frontend (HTML + CSS + JavaScript)
- **Main Page**: `index.html` - SPA with multiple sections
- **Styling**: `styles.css` - Responsive design with animations
- **Logic**: `script.js` - API integration, page navigation, form handling

---

## 🚀 Setup Instructions

### 1. Install Dependencies

Navigate to the frontend folder and install packages:

```bash
cd "Navchetan-F/navchetan F"
npm install
```

This installs:
- **express** - Web framework
- **sqlite3** - Database
- **jsonwebtoken** - Authentication
- **bcryptjs** - Password hashing
- **cors** - Cross-origin requests
- **dotenv** - Environment configuration

### 2. Configure Environment Variables

The `.env` file is already created with defaults:

```env
PORT=3000
NODE_ENV=development
JWT_SECRET=your_super_secret_jwt_key_change_this_in_production_12345
JWT_EXPIRY=7d
CORS_ORIGIN=*
```

**⚠️ IMPORTANT**: Change `JWT_SECRET` before deploying to production!

### 3. Start the Server

```bash
npm start
# or for development with auto-reload (if nodemon installed)
npm run dev
```

The server will start on `http://localhost:3000` and:
- Initialize the SQLite database
- Create tables automatically
- Seed sample data
- Display API endpoints information

### 4. Access the Application

Open your browser and go to:
```
http://localhost:3000
```

---

## 🔌 API Integration Points

### Authentication
```javascript
// Login
POST /api/auth/login
Body: { email, roll_number, password }
Response: { token, user: { id, email, roll_number, full_name, department } }

// Register
POST /api/auth/register
Body: { email, roll_number, password, full_name, department }
Response: { token, user }
```

### Events
```javascript
// Get all events
GET /api/events
Response: [{ id, title, description, date, time, location, status, ... }]

// Register for event (requires auth token)
POST /api/events/:id/register
Headers: { Authorization: Bearer TOKEN }
Response: { message, registration_id }
```

### Clubs
```javascript
// Get all clubs
GET /api/clubs
Response: [{ id, name, description, members_count, ... }]
```

### Workshops
```javascript
// Get all workshops
GET /api/workshops
Response: [{ id, title, description, date, time, capacity, ... }]

// Register for workshop (requires auth token)
POST /api/workshops/:id/register
Headers: { Authorization: Bearer TOKEN }
Response: { message, registration_id }
```

### Contact
```javascript
// Submit contact form
POST /api/contact
Body: { name, email, phone, subject, message }
Response: { message, email }
```

---

## 📱 Frontend Features Implemented

### Page Navigation
- **Home** - Events preview and statistics
- **Events** - Full events list with dynamic loading
- **Clubs** - Directory of student clubs
- **Five Fold Education** - Educational pillars info
- **Sessions & Workshops** - Workshop listings
- **Gallery** - Photo gallery
- **About College** - College information
- **Contact** - Contact form with submission handler
- **Privacy & Settings** - User settings page

### User Authentication
- ✅ Login form with email/roll number validation
- ✅ Registration form with all fields
- ✅ JWT token stored in localStorage
- ✅ Logout functionality
- ✅ Protected routes (dashboard requires login)

### Dynamic Content Loading
- ✅ Events load from `/api/events`
- ✅ Clubs load from `/api/clubs`
- ✅ Workshops load from `/api/workshops`
- ✅ Event registration with token verification
- ✅ Workshop registration with capacity checking

### Forms Integration
- ✅ Login form → `/api/auth/login`
- ✅ Register form → `/api/auth/register`
- ✅ Contact form → `/api/contact`
- ✅ Event registration → `/api/events/:id/register`
- ✅ Workshop registration → `/api/workshops/:id/register`

---

## 🗄️ Database Schema

### Users Table
```sql
CREATE TABLE users (
    id INTEGER PRIMARY KEY,
    email TEXT UNIQUE,
    roll_number TEXT UNIQUE,
    password TEXT (hashed),
    full_name TEXT,
    department TEXT,
    created_at DATETIME
)
```

### Events Table
```sql
CREATE TABLE events (
    id INTEGER PRIMARY KEY,
    title TEXT,
    description TEXT,
    date TEXT,
    time TEXT,
    location TEXT,
    status TEXT (upcoming/past),
    capacity INTEGER,
    created_at DATETIME
)
```

### Similar tables for: `clubs`, `workshops`, `event_registrations`, `workshop_registrations`, `contact_messages`

---

## 🔒 Security Features

✅ **Password Hashing**: bcryptjs with 10 salt rounds
✅ **JWT Authentication**: Token expiry set to 7 days
✅ **CORS Protection**: Configurable CORS_ORIGIN
✅ **Input Validation**: Required field checking
✅ **Token Verification**: Middleware for protected routes
✅ **Environment Variables**: Sensitive data in .env

---

## ✨ Frontend Integration Points

### API Configuration (script.js)
```javascript
const API_BASE = '/api';
async function apiCall(endpoint, method = 'GET', data = null) {
    // Automatically adds auth token if available
}
```

### Data Loading Functions
```javascript
loadEvents()      // Fetch and display events
loadClubs()       // Fetch and display clubs
loadWorkshops()   // Fetch and display workshops
loadDashboard()   // Fetch user dashboard (requires auth)
```

### Form Handlers
```javascript
handleLogin()     // Handle login submission
handleRegister()  // Handle registration submission
handleLogout()    // Clear auth state
registerEvent()   // Register for specific event
registerWorkshop()// Register for specific workshop
```

---

## 🧪 Testing the Integration

### Test Login
1. Click on "Home" or any page
2. Fill in login/register form
3. Submit - should get JWT token
4. Token stored in localStorage
5. Dashboard becomes accessible

### Test Event Registration
1. Be logged in
2. Navigate to "Events"
3. Click "Register" button on any event
4. Should see success message

### Test Contact Form
1. Navigate to "Contact"
2. Fill in all fields
3. Submit
4. Should save to database

### Test API Directly (using curl or Postman)
```bash
# Get events
curl http://localhost:3000/api/events

# Get clubs
curl http://localhost:3000/api/clubs

# Get workshops
curl http://localhost:3000/api/workshops

# Check health
curl http://localhost:3000/api/health
```

---

## 📚 File Structure

```
Navchetan-F/navchetan F/
├── server.js           # Express server entry point
├── db.js              # SQLite database setup
├── package.json       # Dependencies
├── .env              # Environment variables
├── index.html        # Main HTML file (SPA)
├── script.js         # Frontend logic & API integration
├── styles.css        # Styling
├── middleware/
│   └── auth.js      # JWT authentication middleware
├── routes/
│   ├── auth.js      # Login/register endpoints
│   ├── events.js    # Events endpoints
│   ├── clubs.js     # Clubs endpoints
│   ├── workshops.js # Workshops endpoints
│   ├── contact.js   # Contact form endpoint
│   └── users.js     # User endpoints
├── images/          # Static images
├── pictures/        # Sample pictures
└── netlify/         # Netlify serverless functions
```

---

## 🐛 Troubleshooting

### Database Won't Initialize
- Check if `college_events.db` has write permissions
- Ensure SQLite3 is properly installed: `npm install sqlite3`
- Clear the database: `rm college_events.db` and restart

### CORS Errors
- Update `CORS_ORIGIN` in `.env`
- Ensure frontend is accessing from specified origin

### Auth Token Not Working
- Check if token is in localStorage
- Verify `JWT_SECRET` matches on server
- Check token expiry (default: 7 days)

### API Not Responding
- Ensure server is running on port 3000
- Check network tab in DevTools
- Verify all dependencies are installed

---

## 📝 Notes

- All JWT tokens are stored in browser's localStorage
- Sample data is seeded on first database initialization
- Animations are powered by AOS (Animate On Scroll)
- Font icons from Font Awesome 6.0
- Database initializes automatically on server start

---

## 🔄 Next Steps

1. **Customize Sample Data**: Edit `db.js` seedSampleData() function
2. **Add More Routes**: Follow the pattern in existing route files
3. **Styling**: Customize colors in `styles.css`
4. **Deployment**: Update `.env` with production values
5. **Database**: Consider migrating to PostgreSQL for production

---

**Version**: 1.0.0
**Last Updated**: February 2026
