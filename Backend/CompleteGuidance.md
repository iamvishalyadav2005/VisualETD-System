# 🚀 STEP-BY-STEP GUIDE: MongoDB → Backend → Frontend

## ✅ YOUR CURRENT STATUS
- ✅ Backend files created
- ✅ Code pasted
- 🔄 NOW: Connect MongoDB
- 🔄 THEN: Start Backend
- 🔄 FINALLY: Connect Frontend

---

## STEP 1: INSTALL & START MONGODB (15 minutes)

### 🪟 **For Windows Users:**

#### Step 1.1: Download MongoDB
```
1. Go to: https://www.mongodb.com/try/download/community
2. Select:
   - Version: 7.0.x (latest)
   - Platform: Windows
   - Package: MSI
3. Click "Download"
4. Wait for download (approx 450 MB)
```

#### Step 1.2: Install MongoDB
```
1. Double-click the downloaded .msi file
2. Click "Next"
3. Accept License Agreement → "Next"
4. Choose "Complete" installation → "Next"
5. ✅ CHECK: "Install MongoDB as a Service"
6. ✅ CHECK: "Run service as Network Service user"
7. Click "Next" → "Next" → "Install"
8. Wait for installation (2-3 minutes)
9. Click "Finish"
```

#### Step 1.3: Verify MongoDB is Running
```
1. Press Win + R
2. Type: services.msc
3. Press Enter
4. Look for "MongoDB Server"
5. Status should show: "Running"
```

**If NOT running:**
```
1. Right-click "MongoDB Server"
2. Click "Start"
```

#### Step 1.4: Test MongoDB Connection
```
1. Press Win + R
2. Type: cmd
3. Press Enter
4. Type: mongosh
5. Press Enter
```

**✅ SUCCESS if you see:**
```
Current Mongosh Log ID:	xxxxx
Connecting to:		mongodb://127.0.0.1:27017/
Using MongoDB:		7.0.x
test>
```

**Type `exit` to quit**

---

### 🍎 **For Mac Users:**

#### Step 1.1: Install Homebrew (if not installed)
```bash
# Open Terminal (Cmd + Space, type "Terminal")

# Check if Homebrew is installed:
brew --version

# If not installed, install it:
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
```

#### Step 1.2: Install MongoDB
```bash
# Add MongoDB tap
brew tap mongodb/brew

# Install MongoDB
brew install mongodb-community@7.0

# This will take 2-3 minutes
```

#### Step 1.3: Start MongoDB
```bash
# Start MongoDB service
brew services start mongodb-community@7.0

# Verify it's running
brew services list | grep mongodb
# Should show: "started"
```

#### Step 1.4: Test MongoDB Connection
```bash
# Connect to MongoDB
mongosh

# Should show connection success
# Type: exit
```

---

### 🐧 **For Linux (Ubuntu/Debian) Users:**

#### Step 1.1: Install MongoDB
```bash
# Update package database
sudo apt update

# Install dependencies
sudo apt install -y wget curl gnupg2 software-properties-common apt-transport-https ca-certificates lsb-release

# Import MongoDB GPG key
curl -fsSL https://www.mongodb.org/static/pgp/server-7.0.asc | sudo gpg --dearmor -o /usr/share/keyrings/mongodb-server-7.0.gpg

# Add MongoDB repository
echo "deb [ arch=amd64,arm64 signed-by=/usr/share/keyrings/mongodb-server-7.0.gpg ] https://repo.mongodb.org/apt/ubuntu $(lsb_release -cs)/mongodb-org/7.0 multiverse" | sudo tee /etc/apt/sources.list.d/mongodb-org-7.0.list

# Update package database
sudo apt update

# Install MongoDB
sudo apt install -y mongodb-org
```

#### Step 1.2: Start MongoDB
```bash
# Start MongoDB service
sudo systemctl start mongod

# Enable MongoDB to start on boot
sudo systemctl enable mongod

# Check status
sudo systemctl status mongod
# Should show: "active (running)"
```

#### Step 1.3: Test Connection
```bash
mongosh

# Should connect successfully
# Type: exit
```

---

## ✅ CHECKPOINT 1: MongoDB is Running

**Verify MongoDB is ready:**
```bash
# Try connecting
mongosh

# You should see:
Current Mongosh Log ID:	xxxxx
Connecting to:		mongodb://127.0.0.1:27017/
test>

# Type: exit
```

**✅ If this works, MongoDB is ready! Continue to Step 2.**

---

## STEP 2: SETUP BACKEND (10 minutes)

### Step 2.1: Navigate to Backend Folder
```bash
# Open Terminal/Command Prompt

# Go to your backend folder
cd /path/to/visualetd-backend

# Example:
# Windows: cd C:\Users\YourName\Desktop\visualetd-backend
# Mac/Linux: cd ~/Desktop/visualetd-backend

# Verify you're in the right place:
ls
# or on Windows:
dir

# You should see: src/ package.json .env.example README.md
```

### Step 2.2: Install Dependencies
```bash
# Install all required packages
npm install

# This will take 2-3 minutes
# You'll see progress like:
# added 250 packages in 45s
```

**⚠️ If you get errors:**
```bash
# Clear npm cache
npm cache clean --force

# Try again
npm install
```

### Step 2.3: Create Environment File
```bash
# Copy the example file
cp .env.example .env

# On Windows (if cp doesn't work):
copy .env.example .env
```

### Step 2.4: Edit .env File

**Open .env file in any text editor:**
```bash
# Using VS Code (if installed):
code .env

# Or using nano (Mac/Linux):
nano .env

# Or using Notepad (Windows):
notepad .env

# Or just double-click .env file
```

**Replace ONLY these lines:**
```env
# CHANGE THIS (your MongoDB connection):
MONGODB_URI=mongodb://localhost:27017/visualetd

# CHANGE THIS (create a random secret):
JWT_SECRET=mySecretKey123456789RandomString
# Note: Make this random! Example: jd9s8fj3k2ld9fj2k3ldf9j2k3ldf

# CHANGE THIS (where your frontend will run):
CORS_ORIGIN=http://localhost:3000

# Email settings (OPTIONAL - can skip for now):
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your-email@gmail.com
EMAIL_PASSWORD=your-app-password
EMAIL_FROM=noreply@visualetd.com
```

**For testing, you can leave email settings as-is.**

**Save and close the file.**

### Step 2.5: Create Uploads Folder
```bash
# Create folder for uploaded images
mkdir uploads

# Or on Windows:
md uploads
```

### Step 2.6: Start Backend Server
```bash
# Start in development mode
npm run dev

# Or start normally:
npm start
```

**✅ SUCCESS! You should see:**
```
═══════════════════════════════════════════════════════════
   ⚡ VISUALETD - AI-BASED ENERGY THEFT DETECTION API ⚡   
═══════════════════════════════════════════════════════════

🚀 Server running in development mode
📡 Port: 5000
🌐 URL: http://localhost:5000
🔌 Socket.IO: Enabled
✅ MongoDB Connected: localhost
📊 Database: visualetd

Available endpoints:
  - POST   /api/auth/register
  - POST   /api/auth/login
  ...

═══════════════════════════════════════════════════════════
```

**🎉 If you see this, your backend is RUNNING!**

**⚠️ If you see errors:**

**Error: "Cannot find module 'express'"**
```bash
# Run npm install again
npm install
```

**Error: "MongoServerSelectionError"**
```bash
# MongoDB not running. Start it:
# Windows: net start MongoDB
# Mac: brew services start mongodb-community
# Linux: sudo systemctl start mongod
```

**Error: "Port 5000 already in use"**
```bash
# Change port in .env:
PORT=5001

# Or kill process using port 5000:
# Windows: netstat -ano | findstr :5000
#          taskkill /PID <PID> /F
# Mac/Linux: lsof -ti:5000 | xargs kill -9
```

---

## ✅ CHECKPOINT 2: Backend is Running

**Test your backend:**

**Open new terminal (keep backend running):**
```bash
# Test health endpoint
curl http://localhost:5000/health

# Or open in browser:
# http://localhost:5000/health
```

**Should return:**
```json
{
  "success": true,
  "message": "VisualETD API is running",
  "timestamp": "2026-05-09T...",
  "environment": "development"
}
```

**✅ If this works, backend is ready! Continue to Step 3.**

---

## STEP 3: REGISTER FIRST USER (2 minutes)

Before connecting frontend, create an admin user.

### Method 1: Using curl (Terminal)
```bash
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Admin User",
    "email": "admin@visualetd.com",
    "password": "123456",
    "role": "admin",
    "phone": "+91-9876543210",
    "department": "IT",
    "city": "Ludhiana",
    "state": "Punjab"
  }'
```

### Method 2: Using Browser (Easier)

1. **Install Postman or use browser extension**
   - Chrome: "Talend API Tester" extension
   - Or download Postman: https://www.postman.com/downloads/

2. **Create POST request:**
   ```
   URL: http://localhost:5000/api/auth/register
   Method: POST
   Headers: Content-Type: application/json
   Body (raw JSON):
   {
     "name": "Admin User",
     "email": "admin@visualetd.com",
     "password": "123456",
     "role": "admin",
     "phone": "+91-9876543210",
     "department": "IT",
     "city": "Ludhiana",
     "state": "Punjab"
   }
   ```

3. **Click Send**

**✅ Success Response:**
```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "user": {
      "_id": "...",
      "name": "Admin User",
      "email": "admin@visualetd.com",
      "role": "admin"
    },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

**🎉 Admin user created! Remember these credentials:**
```
Email: admin@visualetd.com
Password: 123456
```

---

## STEP 4: SETUP FRONTEND (5 minutes)

### Step 4.1: Update Frontend HTML

**Open `visualetd_dashboard.html` in text editor**

**Scroll to the END of the file (before `</body>` tag)**

**Add this complete script:**

```html
<!-- Add this BEFORE closing </body> tag -->
<script src="https://cdn.socket.io/4.6.0/socket.io.min.js"></script>
<script>
    // ==========================================
    // BACKEND API CONFIGURATION
    // ==========================================
    
    const API_CONFIG = {
        BASE_URL: 'http://localhost:5000',
        TOKEN_KEY: 'visualetd_token'
    };

    // Get stored token
    function getToken() {
        return localStorage.getItem(API_CONFIG.TOKEN_KEY);
    }

    // Save token
    function saveToken(token) {
        localStorage.setItem(API_CONFIG.TOKEN_KEY, token);
    }

    // API request helper
    async function apiRequest(endpoint, options = {}) {
        const token = getToken();
        
        const defaultHeaders = {
            'Content-Type': 'application/json',
        };

        if (token) {
            defaultHeaders['Authorization'] = `Bearer ${token}`;
        }

        const config = {
            ...options,
            headers: {
                ...defaultHeaders,
                ...options.headers
            }
        };

        try {
            const response = await fetch(`${API_CONFIG.BASE_URL}${endpoint}`, config);
            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Request failed');
            }

            return data;
        } catch (error) {
            console.error('API Error:', error);
            throw error;
        }
    }

    // ==========================================
    // MODIFIED LOGIN FUNCTION
    // ==========================================
    
    async function login() {
        // Get email and password from form
        const emailInput = document.querySelector('input[type="text"], input[type="email"]');
        const passwordInput = document.querySelector('input[type="password"]');
        
        const email = emailInput?.value || 'admin@visualetd.com';
        const password = passwordInput?.value || '123456';

        console.log('🔐 Attempting login with:', email);
        
        try {
            const data = await apiRequest('/api/auth/login', {
                method: 'POST',
                body: JSON.stringify({ email, password })
            });

            if (data.success) {
                // Save token
                saveToken(data.data.token);
                console.log('✅ Login successful!');
                
                // Hide login page
                document.getElementById('loginPage').style.display = 'none';
                document.getElementById('dashboard').classList.add('active');
                
                // Load dashboard data
                loadDashboardStats();
                
                // Connect WebSocket
                connectWebSocket();
            }
        } catch (error) {
            console.error('❌ Login failed:', error);
            alert('Login failed: ' + error.message);
        }
    }

    // ==========================================
    // LOAD DASHBOARD DATA
    // ==========================================
    
    async function loadDashboardStats() {
        try {
            const data = await apiRequest('/api/dashboard/stats');
            
            if (data.success) {
                console.log('📊 Dashboard stats loaded:', data.data);
                updateDashboardUI(data.data);
            }
        } catch (error) {
            console.error('❌ Failed to load dashboard:', error);
        }
    }

    function updateDashboardUI(stats) {
        // Update stat cards with real data
        const statValues = document.querySelectorAll('.stat-value');
        
        if (statValues[0]) statValues[0].textContent = stats.meters.total.toLocaleString();
        if (statValues[1]) statValues[1].textContent = stats.meters.active.toLocaleString();
        if (statValues[2]) statValues[2].textContent = stats.scans.suspicious.toLocaleString();
        if (statValues[3]) statValues[3].textContent = stats.scans.confirmedTheft.toLocaleString();
        if (statValues[4]) statValues[4].textContent = stats.performance.detectionAccuracy.toFixed(1) + '%';
        
        console.log('✅ Dashboard UI updated with real data');
    }

    // ==========================================
    // WEBSOCKET CONNECTION
    // ==========================================
    
    let socket;

    function connectWebSocket() {
        socket = io(API_CONFIG.BASE_URL);

        socket.on('connect', () => {
            console.log('✅ WebSocket connected:', socket.id);
        });

        socket.on('new-alert', (alertData) => {
            console.log('🚨 New alert received:', alertData);
            alert('New Alert: ' + (alertData.alert?.title || 'Theft detected!'));
        });

        socket.on('disconnect', () => {
            console.log('❌ WebSocket disconnected');
        });
    }

    // ==========================================
    // AUTO-LOGIN ON PAGE LOAD
    // ==========================================
    
    window.addEventListener('load', () => {
        const token = getToken();
        
        if (token) {
            // User already logged in
            document.getElementById('loginPage').style.display = 'none';
            document.getElementById('dashboard').classList.add('active');
            
            loadDashboardStats();
            connectWebSocket();
            
            console.log('✅ Auto-logged in');
        }
    });

    console.log('✅ Frontend-Backend integration loaded!');
</script>
```

**Save the file.**

### Step 4.2: Serve Frontend with HTTP Server

**Don't open HTML file directly! Use HTTP server.**

**Method 1: Python HTTP Server (Easiest)**
```bash
# Open NEW terminal
# Navigate to folder containing visualetd_dashboard.html

cd /path/to/frontend/folder

# Example:
# cd C:\Users\YourName\Desktop

# Start HTTP server
python -m http.server 3000

# Or if you have Python 3:
python3 -m http.server 3000
```

**✅ You should see:**
```
Serving HTTP on :: port 3000 (http://[::]:3000/) ...
```

**Method 2: Node.js http-server**
```bash
# Install http-server globally
npm install -g http-server

# Navigate to frontend folder
cd /path/to/frontend/folder

# Start server
http-server -p 3000
```

**Method 3: VS Code Live Server**
```
1. Install "Live Server" extension in VS Code
2. Right-click visualetd_dashboard.html
3. Click "Open with Live Server"
4. Will open in browser automatically
```

---

## STEP 5: CONNECT & TEST (2 minutes)

### Step 5.1: Open Frontend in Browser
```
Open browser and go to:
http://localhost:3000/visualetd_dashboard.html
```

### Step 5.2: Open Browser Console
```
Press F12 (or Cmd+Option+I on Mac)
Click "Console" tab
```

**You should see:**
```
✅ Frontend-Backend integration loaded!
```

### Step 5.3: Login
```
Email: admin@visualetd.com
Password: 123456

Click "Login to Dashboard"
```

**✅ Success indicators:**
```
Console shows:
🔐 Attempting login with: admin@visualetd.com
✅ Login successful!
📊 Dashboard stats loaded: {meters: {...}, scans: {...}}
✅ Dashboard UI updated with real data
✅ WebSocket connected: abc123xyz
```

**Dashboard should show real numbers!**

---

## ✅ FINAL VERIFICATION

### Check 1: Backend Running
```bash
# Terminal 1 should show:
✅ MongoDB Connected: localhost
🚀 Server running on port 5000
```

### Check 2: Frontend Loaded
```
# Browser URL bar:
http://localhost:3000/visualetd_dashboard.html

# Browser Console (F12):
✅ Frontend-Backend integration loaded!
✅ WebSocket connected
```

### Check 3: Can Login
```
# Login form works
# Dashboard shows real data
# No errors in console
```

---

## 🎯 COMPLETE SYSTEM STATUS

**You should have 3 things running:**

1. **MongoDB** ✅
   - Running as service (background)
   - Or in separate terminal with `mongod`

2. **Backend API** ✅
   - Terminal showing: "Server running on port 5000"
   - Accessible at: http://localhost:5000

3. **Frontend Server** ✅
   - Terminal showing: "Serving HTTP on port 3000"
   - Accessible at: http://localhost:3000

**All 3 must be running simultaneously!**

---

## 🚨 TROUBLESHOOTING

### Problem: "Cannot connect to MongoDB"
```bash
# Start MongoDB:
# Windows:
net start MongoDB

# Mac:
brew services start mongodb-community

# Linux:
sudo systemctl start mongod

# Verify:
mongosh
# Should connect
```

### Problem: "Port 5000 already in use"
```bash
# Option 1: Change port in .env
PORT=5001

# Option 2: Kill process
# Find process ID:
# Windows: netstat -ano | findstr :5000
# Mac/Linux: lsof -ti :5000

# Kill it:
# Windows: taskkill /PID <PID> /F
# Mac/Linux: kill -9 <PID>
```

### Problem: "CORS error"
```bash
# Check .env file:
CORS_ORIGIN=http://localhost:3000

# Make sure you're accessing via http://localhost:3000
# NOT file:///...

# Restart backend:
# Ctrl+C to stop
npm run dev
```

### Problem: "Login button does nothing"
```
1. Open browser console (F12)
2. Check for errors
3. Verify script was added to HTML
4. Make sure backend is running
5. Try: curl http://localhost:5000/health
```

---

## 🎉 SUCCESS CHECKLIST

```
✅ MongoDB installed and running
✅ Backend npm install completed
✅ Backend .env file created
✅ Backend server running on port 5000
✅ Admin user registered
✅ Frontend script added to HTML
✅ Frontend served via HTTP (not file://)
✅ Can login to dashboard
✅ Dashboard shows real data
✅ WebSocket connected
✅ No errors in browser console
```

**If all checked, YOU'RE DONE! 🚀**

---

## 🎓 NEXT STEPS

1. **Create some test meters:**
   - Use Postman or curl
   - POST to /api/meters

2. **Upload test images:**
   - Use upload page
   - Will get AI analysis results

3. **View analytics:**
   - Dashboard automatically updates
   - Check reports page

4. **Test real-time alerts:**
   - Upload image with high risk
   - Alert appears immediately

---

## 📞 STILL NEED HELP?

**Copy these logs and share:**
```bash
# Backend terminal output
npm run dev > backend-log.txt

# Browser console (F12)
# Right-click in console → "Save as..."
# Save as: frontend-console-log.txt

# MongoDB status
mongosh --eval "db.version()" > mongo-log.txt
```

**Share these 3 files for debugging.**

---

## 🎊 CONGRATULATIONS!

Your **VisualETD platform** is now fully operational:
- ✅ Database connected
- ✅ Backend API running
- ✅ Frontend integrated
- ✅ Real-time features working

**You can now:**
- Login and manage users
- Create and monitor meters
- Upload images for AI analysis
- View real-time alerts
- Generate reports
- See live analytics

**Perfect for your project presentation! 🚀**