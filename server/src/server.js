const fs = require('fs');
const path = require('path');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const dotenv = require('dotenv');
const connectDB = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const donorRoutes = require('./routes/donorRoutes');
const bloodRequestRoutes = require('./routes/bloodRequestRoutes');
const organisationRoutes = require('./routes/organisationRoutes');
const adminRoutes = require('./routes/adminRoutes');
const { notFound, errorHandler } = require('./middleware/errorMiddleware');

// Load environment variables from server/.env when present (local development)
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const app = express();

const PORT = process.env.PORT || 5000;
const NODE_ENV = process.env.NODE_ENV || 'development';
const CLIENT_URL =
  process.env.CLIENT_URL || (NODE_ENV === 'production' ? '' : 'http://localhost:5173');

if (NODE_ENV === 'production') {
  // Trust Render's reverse proxy so express-rate-limit uses accurate client IPs
  app.set('trust proxy', 1);
}

app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        fontSrc: ["'self'", 'data:', 'https://fonts.gstatic.com'],
        imgSrc: ["'self'", 'data:'],
        connectSrc: ["'self'", ...(CLIENT_URL ? [CLIENT_URL] : [])],
        objectSrc: ["'none'"],
        frameAncestors: ["'self'"],
        upgradeInsecureRequests: null,
      },
    },
  })
);

app.use(
  cors({
    origin: CLIENT_URL || false,
    credentials: true,
  })
);
app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: false, limit: '100kb' }));

app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'JeevanSetu API is running',
    environment: NODE_ENV,
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/donors', donorRoutes);
app.use('/api/requests', bloodRequestRoutes);
app.use('/api/organisations', organisationRoutes);
app.use('/api/admin', adminRoutes);

// Ensure unknown /api/* routes always return JSON 404 before any SPA fallback
app.use('/api', notFound);

const clientDistPath = path.resolve(__dirname, '../../client/dist');
const clientIndexPath = path.join(clientDistPath, 'index.html');

if (NODE_ENV === 'production' && fs.existsSync(clientIndexPath)) {
  app.use(express.static(clientDistPath));

  // Express 5 wildcard syntax for React Router client-side deep links & refreshes
  app.get('/{*splat}', (req, res) => {
    res.sendFile(clientIndexPath);
  });
}

// Register 404 and central error handlers after all routes
app.use(notFound);
app.use(errorHandler);

const startServer = async () => {
  try {
    await connectDB();
    app.listen(PORT, () => {
      console.log(`JeevanSetu server running in ${NODE_ENV} mode on port ${PORT}`);
    });
  } catch (error) {
    console.error(`Server startup aborted: ${error.message}`);
    process.exit(1);
  }
};

startServer();
