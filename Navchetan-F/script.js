// API Configuration
const API_BASE = '/api';
let authToken = localStorage.getItem('authToken');
let currentUser = localStorage.getItem('currentUser') ? JSON.parse(localStorage.getItem('currentUser')) : null;
let adminToken = localStorage.getItem('adminToken');

// API Helper Functions
async function apiCall(endpoint, method = 'GET', data = null) {
    const options = {
        method,
        headers: {
            'Content-Type': 'application/json',
        }
    };

    if (authToken) {
        options.headers['Authorization'] = `Bearer ${authToken}`;
    }

    if (data) {
        options.body = JSON.stringify(data);
    }

    try {
        const response = await fetch(API_BASE + endpoint, options);
        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.error || 'API request failed');
        }

        return result;
    } catch (error) {
        console.error('API Error:', error);
        throw error;
    }
}

function setAdminStatus(message, isError = false) {
    const statusEl = document.getElementById('adminStatus');
    if (statusEl) {
        statusEl.textContent = message;
        statusEl.classList.toggle('error', isError);
    }
}

function getAdminToken() {
    if (adminToken) {
        return adminToken;
    }

    const token = window.prompt('Enter admin token to access messages:');
    if (token && token.trim()) {
        adminToken = token.trim();
        localStorage.setItem('adminToken', adminToken);
        return adminToken;
    }

    return null;
}

function clearAdminToken() {
    adminToken = null;
    localStorage.removeItem('adminToken');
    setAdminStatus('Admin token cleared. Refresh to enter a new token.', false);
}

async function adminApiCall(endpoint) {
    const token = getAdminToken();
    if (!token) {
        throw new Error('Admin token required');
    }

    const response = await fetch(API_BASE + endpoint, {
        headers: {
            'X-Admin-Token': token
        }
    });

    const result = await response.json();
    if (!response.ok) {
        throw new Error(result.error || 'Admin request failed');
    }

    return result;
}

function formatAdminDate(value) {
    if (!value) return 'N/A';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value;
    return date.toLocaleString();
}

function renderAdminMessages(messages) {
    const body = document.getElementById('adminMessagesBody');
    if (!body) return;

    if (!messages || messages.length === 0) {
        body.innerHTML = '<tr><td colspan="6">No messages found.</td></tr>';
        return;
    }

    body.innerHTML = messages.map(message => `
        <tr>
            <td>${formatAdminDate(message.created_at)}</td>
            <td>${message.name || ''}</td>
            <td>${message.email || ''}</td>
            <td>${message.phone || ''}</td>
            <td>${message.subject || ''}</td>
            <td>${message.message || ''}</td>
        </tr>
    `).join('');
}

async function loadAdminMessages() {
    try {
        setAdminStatus('Loading messages...', false);
        
        // Check if Firebase is initialized
        if (typeof db === 'undefined') {
            throw new Error('Firebase not initialized');
        }
        
        // Load messages from Firestore
        const snapshot = await db.collection('contactMessages')
            .orderBy('createdAt', 'desc')
            .get();
        
        const messages = [];
        snapshot.forEach(doc => {
            const data = doc.data();
            messages.push({
                id: doc.id,
                name: data.name,
                email: data.email,
                phone: data.phone,
                subject: data.subject,
                message: data.message,
                created_at: data.createdAt ? data.createdAt.toDate() : null
            });
        });
        
        renderAdminMessages(messages);
        setAdminStatus(`Loaded ${messages.length} message(s).`, false);
    } catch (error) {
        setAdminStatus(error.message, true);
        console.error('Failed to load admin messages:', error);
    }
}

// Authentication Functions
async function handleLogin(email, roll, password) {
    try {
        const result = await apiCall('/auth/login', 'POST', {
            email,
            roll_number: roll,
            password
        });

        authToken = result.token;
        currentUser = result.user;

        localStorage.setItem('authToken', authToken);
        localStorage.setItem('currentUser', JSON.stringify(currentUser));

        alert(`Welcome! Login successful for ${result.user.full_name}`);
        document.getElementById('loginForm').reset();
        updateAuthUI();

        return true;
    } catch (error) {
        alert(`Login failed: ${error.message}`);
        return false;
    }
}

async function handleRegister(email, roll, password, fullName, department) {
    try {
        const result = await apiCall('/auth/register', 'POST', {
            email,
            roll_number: roll,
            password,
            full_name: fullName,
            department
        });

        authToken = result.token;
        currentUser = result.user;

        localStorage.setItem('authToken', authToken);
        localStorage.setItem('currentUser', JSON.stringify(currentUser));

        alert(`Welcome ${result.user.full_name}! Registration successful`);
        document.getElementById('registerForm').reset();
        updateAuthUI();

        return true;
    } catch (error) {
        alert(`Registration failed: ${error.message}`);
        return false;
    }
}

function handleLogout() {
    authToken = null;
    currentUser = null;
    localStorage.removeItem('authToken');
    localStorage.removeItem('currentUser');
    updateAuthUI();
    alert('Logged out successfully');
}

function updateAuthUI() {
    const authStatus = document.getElementById('authStatus');
    if (currentUser) {
        if (authStatus) {
            authStatus.innerHTML = `
                <span>Welcome, ${currentUser.full_name}!</span>
                <button onclick="handleLogout()" class="btn-logout">Logout</button>
            `;
        }
    } else {
        if (authStatus) {
            authStatus.innerHTML = '<span>Not logged in</span>';
        }
    }
}

// Load Events from Firebase (admin panel data)
async function loadEvents() {
    try {
        // Wait for Firebase to initialize
        if (typeof db === 'undefined') {
            throw new Error('Firebase not initialized');
        }

        const snapshot = await db.collection('events').get();
        const events = [];
        
        snapshot.forEach(doc => {
            events.push({
                id: doc.id,
                ...doc.data()
            });
        });

        // Sort events by date
        events.sort((a, b) => new Date(a.date) - new Date(b.date));

        // Target both home page preview and events page grid
        const previewContainer = document.querySelector('.events-preview');
        const eventsContainer = document.getElementById('eventsContainer');
        
        if (previewContainer) {
            previewContainer.innerHTML = '';
            // Show only upcoming events on home page
            const upcomingEvents = events
                .filter(e => (e.status || 'upcoming').toLowerCase() === 'upcoming')
                .slice(0, 3);
            
            if (upcomingEvents.length === 0) {
                previewContainer.innerHTML = '<p style="text-align: center; padding: 40px; grid-column: 1/-1;">No upcoming events yet.</p>';
            } else {
                upcomingEvents.forEach((event, index) => {
                    const eventCard = document.createElement('div');
                    const statusClass = (event.status || 'upcoming').toLowerCase();
                    eventCard.className = 'event-card event-item ' + statusClass;
                    eventCard.setAttribute('data-aos', 'fade-up');
                    eventCard.setAttribute('data-aos-delay', (index * 100).toString());
                    eventCard.innerHTML = `
                        <img src="${event.imageUrl || event.image_url || 'pictures/events.jpeg'}" alt="${event.title}" onerror="this.src='pictures/events.jpeg'">
                        <h3>${event.title}</h3>
                        <p><i class="fas fa-calendar"></i> ${event.date} @ ${event.time || 'TBA'}</p>
                        <p>${event.description || ''}</p>
                        <p><strong>Location:</strong> ${event.location || 'TBA'}</p>
                    `;
                    previewContainer.appendChild(eventCard);
                });
                // Reinitialize AOS for new elements
                if (typeof AOS !== 'undefined') {
                    AOS.refresh();
                }
            }
        }
        
        if (eventsContainer) {
            eventsContainer.innerHTML = '';
            
            if (events.length === 0) {
                eventsContainer.innerHTML = '<p style="text-align: center; padding: 40px; grid-column: 1/-1; color: #666;">No events added yet. Check back soon!</p>';
            } else {
                events.forEach(event => {
                    const statusClass = (event.status || 'upcoming').toLowerCase();
                    const badgeClass = statusClass === 'ongoing' ? 'ongoing-badge' : statusClass === 'past' ? 'past-badge' : 'upcoming-badge';
                    const statusDisplay = statusClass.charAt(0).toUpperCase() + statusClass.slice(1);
                    
                    const eventItem = document.createElement('div');
                    eventItem.className = 'event-item ' + statusClass;
                    eventItem.setAttribute('data-aos', 'fade-up');
                    eventItem.innerHTML = `
                        <img src="${event.imageUrl || event.image_url || 'pictures/events.jpeg'}" alt="${event.title}" onerror="this.src='pictures/events.jpeg'">
                        <div class="event-header">
                            <h3>${event.title}</h3>
                            <span class="badge ${badgeClass}">${statusDisplay}</span>
                        </div>
                        <p><i class="fas fa-map-marker-alt"></i> ${event.location || 'TBA'}</p>
                        <p><i class="fas fa-calendar"></i> ${event.date}</p>
                        <p>${event.description || ''}</p>
                    `;
                    eventsContainer.appendChild(eventItem);
                });
                
                // Reinitialize AOS animations for new elements
                if (typeof AOS !== 'undefined') {
                    AOS.refresh();
                }
            }
        }
    } catch (error) {
        console.error('Failed to load events from Firebase:', error);
        const eventsContainer = document.getElementById('eventsContainer');
        if (eventsContainer) {
            eventsContainer.innerHTML = '<p style="text-align: center; color: #e74c3c; padding: 40px; grid-column: 1/-1;">Unable to load events. Please refresh the page.</p>';
        }
    }
}


// Load Workshops from API
async function loadWorkshops() {
    try {
        const workshops = await apiCall('/workshops');
        const workshopsContainer = document.querySelector('.workshops-list') || document.getElementById('workshopsList') || document.querySelector('.workshops-container');
        
        if (workshopsContainer) {
            workshopsContainer.innerHTML = '';
            workshops.forEach(workshop => {
                const workshopCard = document.createElement('div');
                workshopCard.className = 'workshop-card';
                workshopCard.innerHTML = `
                    <h3>${workshop.title}</h3>
                    <p><strong>Instructor:</strong> ${workshop.instructor_name}</p>
                    <p><strong>Date:</strong> ${workshop.date} @ ${workshop.time}</p>
                    <p><strong>Capacity:</strong> ${workshop.registered_count}/${workshop.capacity}</p>
                    <p>${workshop.description || 'Workshop details available'}</p>
                    ${authToken ? `<button onclick="registerWorkshop(${workshop.id})" class="btn-register">Register</button>` : '<p style="color: #ffcc00;">Login to register</p>'}
                `;
                workshopsContainer.appendChild(workshopCard);
            });
        }
        
        // Reinitialize AOS animations for new elements
        if (typeof AOS !== 'undefined') {
            AOS.refresh();
        }
    } catch (error) {
        console.error('Failed to load workshops:', error);
    }
}

// Load Clubs from API
// Wait for Firebase to be initialized
async function waitForFirebase(maxAttempts = 30) {
    for (let i = 0; i < maxAttempts; i++) {
        if (typeof db !== 'undefined' && typeof firebase !== 'undefined') {
            console.log('Firebase is ready');
            return true;
        }
        await new Promise(resolve => setTimeout(resolve, 100));
    }
    console.warn('Firebase not initialized after waiting');
    return false;
}

async function loadClubs() {
    try {
        console.log('loadClubs() called');
        const clubsContainer = document.getElementById('clubsContainer') || document.querySelector('.clubs-grid');
        
        if (!clubsContainer) {
            console.log('Clubs container not found');
            return;
        }
        
        console.log('Waiting for Firebase to initialize...');
        const firebaseReady = await waitForFirebase();
        console.log('Firebase ready:', firebaseReady);
        
        // Try to load from Firebase first
        if (firebaseReady && typeof db !== 'undefined') {
            console.log('Fetching clubs from Firebase...');
            const snapshot = await db.collection('clubs').get();
            console.log('Snapshot received, empty:', snapshot.empty, 'size:', snapshot.size);
            
            if (snapshot.empty) {
                console.log('No clubs found in collection');
                clubsContainer.innerHTML = '<p style="text-align: center; padding: 40px; grid-column: 1/-1;">No clubs registered yet. Check back soon!</p>';
                return;
            }
            
            clubsContainer.innerHTML = '';
            snapshot.forEach((doc, index) => {
                const data = doc.data();
                console.log('Club doc:', data);
                const clubCard = document.createElement('div');
                clubCard.className = 'club-card';
                clubCard.setAttribute('data-aos', 'flip-left');
                clubCard.setAttribute('data-aos-duration', '600');
                clubCard.setAttribute('data-aos-delay', (index * 100).toString());
                
                // Status badge
                const status = (data.status || 'upcoming').toLowerCase();
                const badgeClass = status === 'ongoing' ? 'ongoing-badge' : status === 'past' ? 'past-badge' : 'upcoming-badge';
                const statusDisplay = status.charAt(0).toUpperCase() + status.slice(1);
                
                clubCard.innerHTML = `
                    <img src="https://images.unsplash.com/photo-1552664730-d307ca884978?w=300&h=200&fit=crop" alt="${data.clubName}">
                    <div class="club-header">
                        <h3>${data.clubName || 'Club'}</h3>
                        <span class="badge ${badgeClass}">${statusDisplay}</span>
                    </div>
                    <p><strong>Category:</strong> ${data.category || 'N/A'}</p>
                    <p><strong>President:</strong> ${data.presidentName || 'N/A'}</p>
                    <p><strong>Meeting Time:</strong> ${data.meetingSchedule || 'TBD'}</p>
                    <p>${data.description || 'A vibrant student organization'}</p>
                    <p><strong>Members:</strong> ${data.memberCount || 'N/A'}</p>
                `;
                clubsContainer.appendChild(clubCard);
            });
            
            // Reinitialize AOS animations for new elements
            if (typeof AOS !== 'undefined') {
                AOS.refresh();
            }
        } else {
            // Fallback to API call if Firebase not available
            console.log('Firebase db not available, using fallback API');
            const clubs = await apiCall('/clubs');
            clubsContainer.innerHTML = '';
            clubs.forEach((club, index) => {
                const clubCard = document.createElement('div');
                clubCard.className = 'club-card';
                clubCard.setAttribute('data-aos', 'flip-left');
                clubCard.setAttribute('data-aos-duration', '600');
                clubCard.setAttribute('data-aos-delay', (index * 100).toString());
                
                clubCard.innerHTML = `
                    <h3>${club.name || club.clubName}</h3>
                    <p>${club.description}</p>
                    <p><strong>Members:</strong> ${club.members_count || club.memberCount}</p>
                    ${club.contact_email || club.email ? `<p><strong>Contact:</strong> ${club.contact_email || club.email}</p>` : ''}
                `;
                clubsContainer.appendChild(clubCard);
            });
        }
    } catch (error) {
        console.error('Failed to load clubs:', error);
        const clubsContainer = document.getElementById('clubsContainer') || document.querySelector('.clubs-grid');
        if (clubsContainer) {
            clubsContainer.innerHTML = '<p style="text-align: center; padding: 40px; grid-column: 1/-1;">Unable to load clubs. Error: ' + error.message + '</p>';
        }
    }
}

// Register for Event
async function registerEvent(eventId) {
    if (!authToken) {
        alert('Please login first to register for events');
        return;
    }

    try {
        const result = await apiCall(`/events/${eventId}/register`, 'POST');
        alert(result.message);
        loadEvents();
    } catch (error) {
        alert(`Registration failed: ${error.message}`);
    }
}

// Register for Workshop
async function registerWorkshop(workshopId) {
    if (!authToken) {
        alert('Please login first to register for workshops');
        return;
    }

    try {
        const result = await apiCall(`/workshops/${workshopId}/register`, 'POST');
        alert(result.message);
        loadWorkshops();
    } catch (error) {
        alert(`Registration failed: ${error.message}`);
    }
}

// Load User Dashboard
async function loadDashboard() {
    if (!authToken) {
        alert('Please login to view your dashboard');
        return;
    }

    try {
        const dashboard = await apiCall('/users/dashboard');
        
        // Update profile info
        const profileInfo = document.getElementById('profileInfo');
        if (profileInfo && currentUser) {
            profileInfo.innerHTML = `
                <h3>${currentUser.full_name}</h3>
                <p>Roll No: ${currentUser.roll_number}</p>
                <p>Email: ${currentUser.email}</p>
                <p>Department: ${currentUser.department || 'Not specified'}</p>
            `;
        }
        
        // Update achievements list
        const achievementList = document.getElementById('achievementList');
        if (achievementList) {
            achievementList.innerHTML = `
                <div class="achievement-item">
                    <span class="achievement-icon">🥇</span>
                    <div class="achievement-details">
                        <h4>First Prize - Programming Contest</h4>
                        <p>Date: January 2026 | Event: Inter-College Coding Competition | Category: Web Development</p>
                    </div>
                </div>
                <div class="achievement-item">
                    <span class="achievement-icon">🏆</span>
                    <div class="achievement-details">
                        <h4>Gold Medal - Sports Competition</h4>
                        <p>Date: December 2025 | Event: Annual Sports Day | Category: 100m Sprint</p>
                    </div>
                </div>
                <div class="achievement-item">
                    <span class="achievement-icon">📜</span>
                    <div class="achievement-details">
                        <h4>Second Prize - Debate Championship</h4>
                        <p>Date: November 2025 | Event: Inter-College Debate | Category: English Debate</p>
                    </div>
                </div>
                <div class="achievement-item">
                    <span class="achievement-icon">🎖️</span>
                    <div class="achievement-details">
                        <h4>Dean's List - Academic Excellence</h4>
                        <p>Date: October 2025 | CGPA: 8.7/10 | Consistency Award</p>
                    </div>
                </div>
                <div class="achievement-item">
                    <span class="achievement-icon">🎭</span>
                    <div class="achievement-details">
                        <h4>Best Performer - Cultural Event</h4>
                        <p>Date: September 2025 | Event: Annual Music Festival | Category: Classical Guitar</p>
                    </div>
                </div>
            `;
        }
        
        // Update participation list
        const participationList = document.getElementById('participationList');
        if (participationList) {
            participationList.innerHTML = `
                <div class="participated-event">
                    <h4>🏆 Tech Innovation Summit 2026</h4>
                    <p>Participated: February 2026 | Category: Hackathon | Prize: Winner - ₹50,000</p>
                    <p>Presented innovative project on "AI-Based Student Assistant Platform"</p>
                </div>
                <div class="participated-event">
                    <h4>🎤 National Debate Championship</h4>
                    <p>Participated: January 2026 | Category: Inter-College Debate | Prize: Runner-up</p>
                    <p>Represented college in national level English debate competition</p>
                </div>
                <div class="participated-event">
                    <h4>🏃 Annual Sports Day 2025</h4>
                    <p>Participated: December 2025 | Category: Track & Field | Prize: Gold Medal</p>
                    <p>Won 100m sprint and relay race competitions</p>
                </div>
                <div class="participated-event">
                    <h4>📝 Literary Fest 2025</h4>
                    <p>Participated: November 2025 | Category: Poetry & Creative Writing | Prize: Third Prize</p>
                    <p>Showcased original poems and short stories in inter-college literary competition</p>
                </div>
                <div class="participated-event">
                    <h4>💃 Cultural Dance Championship</h4>
                    <p>Participated: October 2025 | Category: Classical Dance | Prize: Special Recognition</p>
                    <p>Performed in inter-college cultural dance competition</p>
                </div>
            `;
        }
        
        // Update certificate buttons
        const certificatesSection = document.querySelector('.certificates-list');
        if (certificatesSection) {
            certificatesSection.innerHTML = `
                <button class="btn-secondary" onclick="alert('Certificate: Web Development - Downloaded successfully!')">
                    <i class="fas fa-download"></i> Web Development Workshop
                </button>
                <button class="btn-secondary" onclick="alert('Certificate: Leadership - Downloaded successfully!')">
                    <i class="fas fa-download"></i> Leadership Training Program
                </button>
                <button class="btn-secondary" onclick="alert('Certificate: Soft Skills - Downloaded successfully!')">
                    <i class="fas fa-download"></i> Soft Skills Enhancement
                </button>
            `;
        }
    } catch (error) {
        console.error('Failed to load dashboard:', error);
        // Use sample data if API call fails
        const profileInfo = document.getElementById('profileInfo');
        if (profileInfo && currentUser) {
            profileInfo.innerHTML = `
                <h3>${currentUser.full_name}</h3>
                <p>Roll No: ${currentUser.roll_number}</p>
                <p>Email: ${currentUser.email}</p>
                <p>Department: ${currentUser.department || 'Computing'}</p>
            `;
        }
    }
}

// Club Cover Pages
function showClubCover(clubType) {
    let clubData = {};
    
    if (clubType === 'dance') {
        clubData = {
            name: '💃 Dance Club',
            title: 'Experience the Art of Dance',
            image: 'https://images.unsplash.com/photo-1511379938547-c1f69b13d835?w=600&h=400&fit=crop',
            description: 'The Dance Club at Banasthali Vidyapith celebrates the diverse world of dance forms. We bring together passionate dancers to explore contemporary, classical, and cultural dance traditions.',
            activities: [
                '🎭 Classical Dance Training - Bharatanatyam, Kathak, Kathakali',
                '🌟 Contemporary Dance Choreography',
                '🎪 Annual Dance Festival and Inter-College Competitions',
                '👯 Cultural Exchange and Showcase Programs',
                '💪 Dance Fitness and Wellness Classes'
            ],
            schedule: 'Monday & Thursday, 6:00 PM - 8:00 PM at Dance Hall',
            contact: 'dance@banasthali.edu | +91-XXXX-XXXXX'
        };
    } else if (clubType === 'literary') {
        clubData = {
            name: '📖 Literary Club',
            title: 'Celebrate the Power of Words',
            image: 'https://images.unsplash.com/photo-1507842072343-583f20270319?w=600&h=400&fit=crop',
            description: 'The Literary Club is a haven for writers, poets, and literature enthusiasts. We celebrate the written word through readings, workshops, and creative expression.',
            activities: [
                '✍️ Poetry and Short Story Writing Workshops',
                '📚 Book Club Discussions and Reviews',
                '🎤 Open Mic Nights and Literary Readings',
                '📰 Magazine and Newsletter Publication',
                '✨ Inter-College Literary Competitions'
            ],
            schedule: 'Tuesday & Friday, 4:00 PM - 6:00 PM at Auditorium',
            contact: 'literary@banasthali.edu | +91-XXXX-XXXXX'
        };
    } else if (clubType === 'sports') {
        clubData = {
            name: '⚽ Sports Club',
            title: 'Unleash Your Athletic Potential',
            image: 'https://images.unsplash.com/photo-1501386691218-d7c53308d4d9?w=600&h=400&fit=crop',
            description: 'The Sports Club promotes physical fitness, teamwork, and athletic excellence. We organize various sports activities and competitions throughout the year.',
            activities: [
                '🏃 Track and Field Training',
                '⛹️ Basketball, Volleyball, and Badminton',
                '🏸 Racquet Sports Coaching',
                '🏊 Swimming and Aquatic Sports',
                '🏆 Inter-College and National Sports Championships'
            ],
            schedule: 'Daily, 6:00 PM - 8:00 PM at Sports Ground',
            contact: 'sports@banasthali.edu | +91-XXXX-XXXXX'
        };
    }
    
    const html = `
        <div class="club-cover-modal" onclick="closeClubCover()">
            <div class="club-cover-content" onclick="event.stopPropagation()">
                <button class="close-btn" onclick="closeClubCover()">✕</button>
                <img src="${clubData.image}" alt="${clubData.name}" class="club-cover-image">
                <div class="club-cover-details">
                    <h1>${clubData.name}</h1>
                    <h2>${clubData.title}</h2>
                    <p class="club-description">${clubData.description}</p>
                    
                    <h3>📋 Activities & Programs</h3>
                    <ul class="club-activities">
                        ${clubData.activities.map(activity => `<li>${activity}</li>`).join('')}
                    </ul>
                    
                    <h3>🕐 Meeting Schedule</h3>
                    <p class="club-schedule">${clubData.schedule}</p>
                    
                    <h3>📞 Contact Us</h3>
                    <p class="club-contact">${clubData.contact}</p>
                    
                    <button class="btn-primary" onclick="alert('You will be added to ${clubData.name}! Check your email for confirmation.')">Join Club</button>
                </div>
            </div>
        </div>
    `;
    
    document.body.insertAdjacentHTML('beforeend', html);
}

function closeClubCover() {
    const modal = document.querySelector('.club-cover-modal');
    if (modal) {
        modal.remove();
    }
}

// Handle Navigation
document.querySelectorAll('.nav-item').forEach(item => {
    item.addEventListener('click', function(e) {
        e.preventDefault();
        
        // Remove active class from all nav items
        document.querySelectorAll('.nav-item').forEach(navItem => {
            navItem.classList.remove('active');
        });
        
        // Add active class to clicked nav item
        this.classList.add('active');
        
        // Hide all pages
        document.querySelectorAll('.page').forEach(page => {
            page.classList.remove('active');
        });
        
        // Show selected page
        const pageId = this.getAttribute('data-page');
        const pageElement = document.getElementById(pageId);
        if (pageElement) {
            pageElement.classList.add('active');
            window.scrollTo(0, 0);

            // Load data for specific pages from API
            if (pageId === 'events') {
                loadEvents();
            } else if (pageId === 'workshops') {
                loadWorkshops();
            } else if (pageId === 'clubs') {
                loadClubs();
            } else if (pageId === 'dashboard') {
                loadDashboard();
            } else if (pageId === 'admin') {
                loadAdminMessages();
            } else if (pageId === 'home') {
                loadEvents(); // Also load events preview on home
            }
        }
    });
});

// Filter Events
function filterEvents(type) {
    const events = document.querySelectorAll('.event-item');
    console.log('Filtering events. Type:', type, 'Found events:', events.length);
    
    // Filter events
    let visibleCount = 0;
    events.forEach(eventElement => {
        if (type === 'all') {
            eventElement.style.display = '';
            visibleCount++;
        } else {
            const hasStatus = eventElement.classList.contains(type);
            if (hasStatus) {
                eventElement.style.display = '';
                visibleCount++;
            } else {
                eventElement.style.display = 'none';
            }
        }
    });
    
    console.log('Visible events after filter:', visibleCount);
}

// Setup event filter buttons
function setupEventFilters() {
    const eventFilters = document.getElementById('event-filters');
    if (!eventFilters) return;
    
    eventFilters.querySelectorAll('.filter-btn').forEach(btn => {
        btn.addEventListener('click', function(e) {
            e.preventDefault();
            const filterType = this.dataset.filter;
            
            // Update active state
            eventFilters.querySelectorAll('.filter-btn').forEach(b => {
                b.classList.remove('active');
            });
            this.classList.add('active');
            
            // Apply filter
            filterEvents(filterType);
        });
    });
}


// Filter Clubs by Status
function filterClubs(type) {
    const clubs = document.querySelectorAll('.club-card');
    
    // Filter clubs
    clubs.forEach(clubElement => {
        const badge = clubElement.querySelector('.badge');
        const statusText = badge ? badge.textContent.trim().toLowerCase() : 'upcoming';
        
        if (type === 'all') {
            clubElement.style.display = '';
        } else if (statusText === type.toLowerCase()) {
            clubElement.style.display = '';
        } else {
            clubElement.style.display = 'none';
        }
    });
}

// Setup club filter buttons
function setupClubFilters() {
    const clubFilters = document.getElementById('club-filters');
    if (!clubFilters) return;
    
    clubFilters.querySelectorAll('.filter-btn').forEach(btn => {
        btn.addEventListener('click', function(e) {
            e.preventDefault();
            const filterType = this.dataset.filter;
            
            // Update active state
            clubFilters.querySelectorAll('.filter-btn').forEach(b => {
                b.classList.remove('active');
            });
            this.classList.add('active');
            
            // Apply filter
            filterClubs(filterType);
        });
    });
}

// Filter Workshops by Status
function filterWorkshops(type) {
    const workshops = document.querySelectorAll('.workshop-card');
    
    // Filter workshops
    workshops.forEach(workshopElement => {
        const badge = workshopElement.querySelector('.badge');
        const statusText = badge ? badge.textContent.trim().toLowerCase() : 'upcoming';
        
        if (type === 'all') {
            workshopElement.style.display = '';
        } else if (statusText === type.toLowerCase()) {
            workshopElement.style.display = '';
        } else {
            workshopElement.style.display = 'none';
        }
    });
}

// Setup workshop filter buttons
function setupWorkshopFilters() {
    const workshopFilters = document.getElementById('workshop-filters');
    if (!workshopFilters) return;
    
    workshopFilters.querySelectorAll('.filter-btn').forEach(btn => {
        btn.addEventListener('click', function(e) {
            e.preventDefault();
            const filterType = this.dataset.filter;
            
            // Update active state
            workshopFilters.querySelectorAll('.filter-btn').forEach(b => {
                b.classList.remove('active');
            });
            this.classList.add('active');
            
            // Apply filter
            filterWorkshops(filterType);
        });
    });
}

// Search functionality
let allEvents = [];
let allClubs = [];
let allWorkshops = [];

async function loadAllDataForSearch() {
    try {
        // Load all events
        const eventsSnapshot = await db.collection('events').get();
        allEvents = [];
        eventsSnapshot.forEach(doc => {
            allEvents.push({
                id: doc.id,
                type: 'event',
                ...doc.data()
            });
        });

        // Load all clubs
        const clubsSnapshot = await db.collection('clubs').get();
        allClubs = [];
        clubsSnapshot.forEach(doc => {
            allClubs.push({
                id: doc.id,
                type: 'club',
                ...doc.data()
            });
        });

        // Load all workshops
        const workshopsSnapshot = await db.collection('workshops').get();
        allWorkshops = [];
        workshopsSnapshot.forEach(doc => {
            allWorkshops.push({
                id: doc.id,
                type: 'workshop',
                ...doc.data()
            });
        });
    } catch (error) {
        console.error('Error loading data for search:', error);
    }
}

function performSearch() {
    const searchInput = document.getElementById('searchInput');
    const searchFilter = document.getElementById('searchFilter');
    const searchResults = document.getElementById('searchResults');
    const resultsContainer = document.getElementById('resultsContainer');
    
    const query = searchInput.value.toLowerCase().trim();
    const filterType = searchFilter.value;
    
    if (!query) {
        searchResults.style.display = 'none';
        return;
    }
    
    let results = [];
    
    // Search based on filter type
    if (filterType === 'all' || filterType === 'events') {
        results = results.concat(allEvents.filter(event => 
            event.title.toLowerCase().includes(query) ||
            (event.description && event.description.toLowerCase().includes(query)) ||
            (event.location && event.location.toLowerCase().includes(query))
        ));
    }
    
    if (filterType === 'all' || filterType === 'workshops') {
        results = results.concat(allWorkshops.filter(workshop =>
            workshop.title.toLowerCase().includes(query) ||
            (workshop.description && workshop.description.toLowerCase().includes(query)) ||
            (workshop.venue && workshop.venue.toLowerCase().includes(query)) ||
            (workshop.instructor && workshop.instructor.toLowerCase().includes(query))
        ));
    }
    
    if (filterType === 'all' || filterType === 'clubs') {
        results = results.concat(allClubs.filter(club =>
            club.title.toLowerCase().includes(query) ||
            (club.description && club.description.toLowerCase().includes(query)) ||
            (club.category && club.category.toLowerCase().includes(query)) ||
            (club.presidentName && club.presidentName.toLowerCase().includes(query))
        ));
    }
    
    // Display results
    if (results.length === 0) {
        resultsContainer.innerHTML = '<p style="grid-column: 1/-1; text-align: center; padding: 20px; color: #999;">No results found for "' + query + '"</p>';
    } else {
        resultsContainer.innerHTML = results.map(result => `
            <div class="result-item">
                <span class="result-type">${result.type.charAt(0).toUpperCase() + result.type.slice(1)}</span>
                <h4>${result.title}</h4>
                <p>${result.description ? result.description.substring(0, 100) + '...' : 'No description available'}</p>
                <div class="result-meta">
                    ${result.type === 'event' ? `<p><i class="fas fa-calendar"></i> ${result.date || 'TBA'}</p>` : ''}
                    ${result.type === 'event' ? `<p><i class="fas fa-map-marker-alt"></i> ${result.location || 'TBA'}</p>` : ''}
                    ${result.type === 'workshop' ? `<p><i class="fas fa-user"></i> ${result.instructor || 'TBA'}</p>` : ''}
                    ${result.type === 'club' ? `<p><i class="fas fa-tag"></i> ${result.category || 'Club'}</p>` : ''}
                </div>
            </div>
        `).join('');
    }
    
    searchResults.style.display = 'block';
}

function setupSearch() {
    const searchBtn = document.getElementById('searchBtn');
    const searchInput = document.getElementById('searchInput');
    const clearSearchBtn = document.getElementById('clearSearch');
    
    if (searchBtn) {
        searchBtn.addEventListener('click', performSearch);
    }
    
    if (searchInput) {
        searchInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                performSearch();
            }
        });
    }
    
    if (clearSearchBtn) {
        clearSearchBtn.addEventListener('click', () => {
            searchInput.value = '';
            document.getElementById('searchResults').style.display = 'none';
        });
    }
}

// Handle Login Form
const loginForm = document.getElementById('loginForm');
if (loginForm) {
    loginForm.addEventListener('submit', function(e) {
        e.preventDefault();
        
        const email = document.getElementById('email').value;
        const roll = document.getElementById('roll').value;
        const password = document.getElementById('password').value;
        
        if (email && roll && password) {
            handleLogin(email, roll, password);
        } else {
            alert('Please fill in all fields');
        }
    });
}

// Handle Register Form
const registerForm = document.getElementById('registerForm');
if (registerForm) {
    registerForm.addEventListener('submit', function(e) {
        e.preventDefault();
        
        const email = document.getElementById('regemail').value;
        const roll = document.getElementById('regroll').value;
        const password = document.getElementById('regpassword').value;
        const fullName = document.getElementById('fullname').value;
        const department = document.getElementById('department').value;
        
        if (email && roll && password && fullName && department) {
            handleRegister(email, roll, password, fullName, department);
        } else {
            alert('Please fill in all fields');
        }
    });
}

// Handle Contact Form
const contactForm = document.getElementById('contactForm');
if (contactForm) {
    contactForm.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        const name = document.getElementById('name').value;
        const email = document.getElementById('cemail').value;
        const phone = document.getElementById('phone').value;
        const subject = document.getElementById('subject').value;
        const message = document.getElementById('message').value;
        
        if (name && email && phone && subject && message) {
            try {
                const result = await apiCall('/contact', 'POST', {
                    name,
                    email,
                    phone,
                    subject,
                    message
                });

                alert(`Thank you ${name}! ${result.message}`);
                this.reset();
            } catch (error) {
                alert(`Failed to send message: ${error.message}`);
            }
        } else {
            alert('Please fill in all fields');
        }
    });
}

// Add smooth scrolling and animations
document.addEventListener('DOMContentLoaded', function() {
    // Initialize AOS (Animate On Scroll)
    if (typeof AOS !== 'undefined') {
        AOS.init({
            duration: 800,
            easing: 'ease-in-out-quart',
            once: false,
            mirror: true
        });
        document.body.classList.add('aos-ready');
    }

    // Animate counters on home page
    const countersTriggered = false;
    const triggerCounters = () => {
        const counters = document.querySelectorAll('.counter');
        counters.forEach(counter => {
            const endValue = parseInt(counter.innerText);
            let startValue = 0;
            const duration = 2000;
            const increment = endValue / (duration / 16);

            const updateCounter = () => {
                startValue += increment;
                if (startValue < endValue) {
                    counter.innerText = Math.floor(startValue) + '+';
                    requestAnimationFrame(updateCounter);
                } else {
                    counter.innerText = endValue + '+';
                }
            };
            updateCounter();
        });
    };

    // Trigger counters when page loads
    setTimeout(triggerCounters, 500);

    // Check if user is already logged in
    updateAuthUI();

    // Set first page as active on load
    const firstNav = document.querySelector('.nav-item');
    if (firstNav) {
        firstNav.click();
    }
    
    // Load initial data for home page
    loadEvents().catch(err => console.warn('Could not load events at startup:', err));

    // Setup filter button listeners
    setupEventFilters();
    setupClubFilters();
    setupWorkshopFilters();

    // Setup search functionality
    setupSearch();
    loadAllDataForSearch();

    // Load initial data only when API-backed pages are used

    // Add ripple effect to all buttons
    addRippleEffect();

    // Intersection Observer for scroll animations
    observeElements();
});

// Add ripple effect to buttons
function addRippleEffect() {
    const buttons = document.querySelectorAll('.btn-primary, .btn-secondary');
    buttons.forEach(button => {
        button.addEventListener('click', function(e) {
            const ripple = document.createElement('span');
            const rect = this.getBoundingClientRect();
            const size = Math.max(rect.width, rect.height);
            const x = e.clientX - rect.left - size / 2;
            const y = e.clientY - rect.top - size / 2;

            ripple.style.width = ripple.style.height = size + 'px';
            ripple.style.left = x + 'px';
            ripple.style.top = y + 'px';
            ripple.classList.add('ripple');

            this.appendChild(ripple);
            setTimeout(() => ripple.remove(), 600);
        });
    });
}

// Observe elements for scroll animations
function observeElements() {
    const elementObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('animate-in');
                elementObserver.unobserve(entry.target);
            }
        });
    }, { threshold: 0.1 });

    document.querySelectorAll('.event-card, .club-card, .education-card, .workshop-card, .gallery-item').forEach(el => {
        elementObserver.observe(el);
    });
}

// Page transition animations
document.addEventListener('DOMContentLoaded', function() {
    const mainContent = document.querySelector('.main-content');
    if (mainContent) {
        mainContent.style.animation = 'slideInUp 0.6s ease-out';
    }
});

// Add animation for stats numbers
function animateValue(element, start, end, duration) {
    let startTimestamp = null;
    const step = (timestamp) => {
        if (!startTimestamp) startTimestamp = timestamp;
        const progress = Math.min((timestamp - startTimestamp) / duration, 1);
        element.innerHTML = Math.floor(progress * (end - start) + start) + (element.innerHTML.includes('+') ? '+' : '');
        if (progress < 1) {
            window.requestAnimationFrame(step);
        }
    };
    window.requestAnimationFrame(step);
}

// Intersection Observer for animations
const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.style.animation = 'fadeIn 0.5s ease-in forwards';
            observer.unobserve(entry.target);
        }
    });
});

// Observe all cards for animation
document.querySelectorAll('.event-card, .club-card, .education-card, .stat-box').forEach(card => {
    observer.observe(card);
});

// Initialize tooltips for better UX
document.querySelectorAll('[title]').forEach(element => {
    element.addEventListener('mouseenter', function() {
        // Could add custom tooltip here if needed
    });
});

console.log('College Events Portal - All systems operational!');

