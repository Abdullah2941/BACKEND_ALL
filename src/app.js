require('dotenv').config();
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');

const authRoutes = require('./routes/authRoutes');
const vehicleRoutes = require('./routes/vehicleRoutes');
const bookingRoutes = require('./routes/bookingRoutes');
const adminRoutes = require('./routes/adminRoutes');

const app = express();

const allowedOrigins = [
  'https://frontend-client-six-green.vercel.app',
  'https://frontend-owner-zeta.vercel.app',
  'https://front-end-admin-msjg.vercel.app',
  'http://localhost:3000',
  'http://localhost:3001',
  'http://localhost:3002',
];

app.use(
  cors({
    origin: function (origin, callback) {
      if (!origin || allowedOrigins.includes(origin) || origin.endsWith('.vercel.app')) {
        callback(null, true);
      } else {
        callback(null, true);
      }
    },
    credentials: true,
  })
);
app.use(express.json());

app.use(async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (err) {
    res.status(500).json({ message: 'Database Connection Error', error: err.message });
  }
});

app.get('/', (req, res) => {
  res.json({
    platform: 'Sawari Shared MVC Backend API',
    livePortals: {
      client: 'https://frontend-client-six-green.vercel.app',
      owner: 'https://frontend-owner-zeta.vercel.app',
      admin: 'https://front-end-admin-msjg.vercel.app',
    },
    database: 'MongoDB Atlas Connected',
    status: 'Online',
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/vehicles', vehicleRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/admin', adminRoutes);

const PORT = process.env.PORT || 5000;
if (process.env.NODE_ENV !== 'production') {
  app.listen(PORT, () => console.log(`Sawari Shared Backend running on http://localhost:${PORT}`));
}

module.exports = app;
