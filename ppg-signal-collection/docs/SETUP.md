# Setup Guide

Complete installation and setup instructions for the PPG Signal Collection System.

## Prerequisites

### Required Software

- **Node.js**: Version 14.x or higher
- **npm**: Version 6.x or higher (comes with Node.js)
- **Modern Web Browser**: Chrome 90+, Safari 14+, or Firefox 88+

### Hardware Requirements

- **Smartphone/Tablet**:
  - iOS 14.3+ (iPhone/iPad with camera and flash)
  - Android 8.0+ (with camera and flash support)
- **Development Machine**: Any OS that supports Node.js

### Network Requirements

- **HTTPS**: Camera access requires HTTPS (except for localhost)
- **Local Network**: For testing on actual devices

## Installation Steps

### 1. Clone or Download the Project

```bash
# If using git
git clone <repository-url>
cd ppg-signal-collection

# Or download and extract the ZIP file
```

### 2. Install Backend Dependencies

```bash
cd backend
npm install
```

This will install:
- express
- cors
- dotenv
- body-parser
- express-validator
- uuid

### 3. Configure Environment Variables

```bash
# Copy the example environment file
cp .env.example .env

# Edit .env with your preferred settings
nano .env  # or use any text editor
```

**Recommended .env configuration:**

```env
# Server
PORT=3000
NODE_ENV=development

# CORS - Add your device IPs if needed
ALLOWED_ORIGINS=http://localhost:8080,http://localhost:3000,http://192.168.1.100:3000

# Signal Processing
SAMPLE_RATE=30
SIGNAL_DURATION=10
MIN_SIGNAL_QUALITY=0.7

# Storage
MAX_SIGNALS_PER_USER=1000
DATA_RETENTION_DAYS=30
```

### 4. Verify Installation

```bash
# Still in backend directory
npm start
```

You should see:
```
==================================================
PPG Signal Collection Server
==================================================
Environment: development
Server running on: http://localhost:3000
API endpoint: http://localhost:3000/api/v1
Mobile app: http://localhost:3000
==================================================
```

### 5. Test the Application

Open a web browser and navigate to:
- `http://localhost:3000` - Mobile app interface
- `http://localhost:3000/api/v1/health` - API health check

You should see the application interface or a health check response.

## Testing on Mobile Devices

### Option 1: Local Network Access (Recommended for Development)

1. **Find your development machine's local IP address**

   **On macOS/Linux:**
   ```bash
   ifconfig | grep "inet "
   # or
   hostname -I
   ```

   **On Windows:**
   ```cmd
   ipconfig
   ```

   Look for your local IP (usually starts with 192.168.x.x or 10.0.x.x)

2. **Update CORS settings**

   In your `.env` file:
   ```env
   ALLOWED_ORIGINS=http://localhost:3000,http://192.168.1.100:3000
   ```
   Replace `192.168.1.100` with your actual IP.

3. **Restart the server**

   ```bash
   npm start
   ```

4. **Access from mobile device**

   On your smartphone (connected to the same WiFi):
   - Open browser
   - Navigate to: `http://192.168.1.100:3000`
   - Replace IP with your machine's IP

**Note**: This will work over HTTP on local network, but camera API might have limitations on some browsers.

### Option 2: HTTPS with Self-Signed Certificate (For Full Camera Access)

Camera access requires HTTPS except on localhost. For full functionality on mobile:

1. **Generate self-signed certificate**

   ```bash
   # In the backend directory
   mkdir ssl
   cd ssl

   # Generate certificate
   openssl req -x509 -newkey rsa:4096 -keyout key.pem -out cert.pem -days 365 -nodes
   ```

2. **Update server.js to use HTTPS**

   Add to `backend/server.js`:
   ```javascript
   const https = require('https');
   const fs = require('fs');

   const options = {
     key: fs.readFileSync('./ssl/key.pem'),
     cert: fs.readFileSync('./ssl/cert.pem')
   };

   https.createServer(options, app).listen(PORT, () => {
     console.log(`HTTPS Server running on port ${PORT}`);
   });
   ```

3. **Access via HTTPS**

   Navigate to: `https://192.168.1.100:3000`

   You'll need to accept the security warning (self-signed certificate).

### Option 3: Using ngrok (Easiest for Remote Testing)

1. **Install ngrok**

   Download from: https://ngrok.com/download

2. **Start your server**

   ```bash
   npm start
   ```

3. **Create ngrok tunnel**

   In a new terminal:
   ```bash
   ngrok http 3000
   ```

4. **Access the HTTPS URL**

   ngrok will provide a URL like: `https://abc123.ngrok.io`

   This URL will work on any device with full camera access.

## Troubleshooting

### Server Won't Start

**Error: Port already in use**
```bash
# Find process using port 3000
lsof -i :3000  # macOS/Linux
netstat -ano | findstr :3000  # Windows

# Kill the process or change PORT in .env
```

**Error: Cannot find module**
```bash
# Reinstall dependencies
rm -rf node_modules package-lock.json
npm install
```

### Camera Access Issues

**Permission Denied**
- Check browser permissions for camera access
- On iOS: Settings > Safari > Camera
- On Android: Settings > Apps > Browser > Permissions

**Torch/Flash Not Working**
- Not all devices support torch API
- Try different browsers (Chrome usually has best support)
- Check if flash works in native camera app

**HTTPS Required Error**
- Use one of the HTTPS options above
- Or test on localhost only

### Signal Quality Issues

**Poor Quality Readings**
- Ensure fingertip completely covers camera and flash
- Use in dimmer lighting conditions
- Keep finger very still
- Try different fingers
- Ensure flash is actually on (some browsers may not support it)

### Cross-Origin (CORS) Errors

**Error: Blocked by CORS policy**

Update `ALLOWED_ORIGINS` in `.env`:
```env
ALLOWED_ORIGINS=http://localhost:3000,https://yourdomain.com
```

Or temporarily allow all (development only):
```javascript
// In backend/middleware/auth.js
origin: '*'  // NOT recommended for production
```

## Production Deployment

### Environment Setup

1. **Set production environment**

   ```env
   NODE_ENV=production
   PORT=3000
   ```

2. **Use proper database** (optional)

   Consider upgrading from JSON to:
   - SQLite for simple deployments
   - PostgreSQL/MySQL for scalability
   - MongoDB for flexible schema

3. **Enable authentication** (optional)

   ```env
   API_KEY=your-secret-api-key
   ```

### Deployment Platforms

#### Deploy to Heroku

```bash
# Install Heroku CLI
# Login and create app
heroku create ppg-signal-app

# Deploy
git push heroku main

# Set environment variables
heroku config:set NODE_ENV=production
```

#### Deploy to DigitalOcean/AWS/Azure

1. Set up a server (Ubuntu 20.04+)
2. Install Node.js
3. Clone repository
4. Install dependencies
5. Use PM2 for process management:

```bash
npm install -g pm2
pm2 start backend/server.js --name ppg-server
pm2 startup
pm2 save
```

6. Configure nginx as reverse proxy
7. Set up SSL with Let's Encrypt

### SSL Certificate (Production)

Use Let's Encrypt for free SSL:

```bash
# Install certbot
sudo apt-get install certbot

# Get certificate
sudo certbot certonly --standalone -d yourdomain.com

# Update server.js to use certificates
```

## Performance Optimization

### Backend Optimization

1. **Enable compression**

   ```bash
   npm install compression
   ```

   ```javascript
   const compression = require('compression');
   app.use(compression());
   ```

2. **Implement caching**

   Use Redis for session/data caching

3. **Database indexing**

   If using SQL/MongoDB, index timestamp and quality fields

### Frontend Optimization

1. **Minify JavaScript/CSS** (for production)

2. **Service Worker** for offline support

3. **Lazy loading** for history data

## Development Tools

### Recommended VS Code Extensions

- ESLint
- Prettier
- REST Client (for API testing)
- Live Server

### API Testing

Use tools like:
- Postman
- Insomnia
- curl commands

Example:
```bash
# Test health endpoint
curl http://localhost:3000/api/v1/health

# Submit signal (example)
curl -X POST http://localhost:3000/api/v1/signals \
  -H "Content-Type: application/json" \
  -d '{"rawSignal": [100,102,104,103,101], "sampleRate": 30}'
```

## Next Steps

1. Read [API.md](API.md) for API documentation
2. Read [PPG_THEORY.md](PPG_THEORY.md) for signal processing details
3. Customize the application for your needs
4. Set up proper monitoring and logging

## Getting Help

If you encounter issues:

1. Check this setup guide
2. Review error logs in console
3. Check browser developer console
4. Verify network connectivity
5. Test with different devices/browsers

## Security Checklist

Before deploying to production:

- [ ] Change default PORT if needed
- [ ] Set strong API_KEY if using authentication
- [ ] Configure ALLOWED_ORIGINS properly
- [ ] Enable HTTPS
- [ ] Set up rate limiting
- [ ] Implement proper logging
- [ ] Regular security updates (`npm audit`)
- [ ] Backup data regularly
- [ ] Monitor server resources

## Maintenance

### Regular Tasks

1. **Update dependencies**
   ```bash
   npm update
   npm audit fix
   ```

2. **Clean old data**
   Implement data retention policy based on `DATA_RETENTION_DAYS`

3. **Monitor logs**
   Check for errors and unusual patterns

4. **Backup database**
   Regular backups of `backend/data/` directory
