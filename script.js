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
        const messages = await adminApiCall('/admin/messages');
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

// Load Events from API
async function loadEvents() {
    try {
        const events = await apiCall('/events');
        const eventsContainer = document.querySelector('.events-preview') || document.getElementById('eventsList');
        
        if (eventsContainer) {
            eventsContainer.innerHTML = '';
            events.forEach(event => {
                const eventCard = document.createElement('div');
                eventCard.className = 'event-card event-item ' + event.status;
                eventCard.innerHTML = `
                    <img src="https://images.unsplash.com/photo-1516471080322-eb674972a29b?w=300&h=200&fit=crop" alt="${event.title}">
                    <h3>${event.title}</h3>
                    <p><i class="fas fa-calendar"></i> ${event.date} @ ${event.time || 'TBA'}</p>
                    <p>${event.description}</p>
                    <p><strong>Location:</strong> ${event.location || 'TBA'}</p>
                    ${authToken ? `<button onclick="registerEvent(${event.id})" class="btn-register">Register</button>` : '<p style="color: #ffcc00;">Login to register</p>'}
                `;
                eventsContainer.appendChild(eventCard);
            });
        }
    } catch (error) {
        console.error('Failed to load events:', error);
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
    } catch (error) {
        console.error('Failed to load workshops:', error);
    }
}

// Load Clubs from API
async function loadClubs() {
    try {
        const clubs = await apiCall('/clubs');
        const clubsContainer = document.querySelector('.clubs-grid') || document.getElementById('clubsList') || document.querySelector('.clubs-container');
        
        if (clubsContainer) {
            clubsContainer.innerHTML = '';
            clubs.forEach(club => {
                const clubCard = document.createElement('div');
                clubCard.className = 'club-card';
                clubCard.innerHTML = `
                    <h3>${club.name}</h3>
                    <p>${club.description}</p>
                    <p><strong>Members:</strong> ${club.members_count}</p>
                    ${club.contact_email ? `<p><strong>Contact:</strong> ${club.contact_email}</p>` : ''}
                `;
                clubsContainer.appendChild(clubCard);
            });
        }
    } catch (error) {
        console.error('Failed to load clubs:', error);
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
function filterEvents(type, event) {
    if (event) {
        event.preventDefault();
    }
    const events = document.querySelectorAll('.event-item');
    
    // Update filter button states
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    
    // Find and activate the clicked button
    if (event && event.target) {
        event.target.classList.add('active');
    }
    
    // Filter events
    events.forEach(eventElement => {
        if (type === 'all') {
            eventElement.style.display = 'block';
        } else if (eventElement.classList.contains(type)) {
            eventElement.style.display = 'block';
        } else {
            eventElement.style.display = 'none';
        }
    });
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
    
    // Add event listener for filter buttons
    const filterButtons = document.querySelectorAll('.filter-btn');
    filterButtons.forEach((btn, index) => {
        btn.addEventListener('click', filterEvents);
    });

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

