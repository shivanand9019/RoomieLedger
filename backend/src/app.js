const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const env = require('./config/env');
const groupRoutes = require('./routes/groupRoutes');
const { errorHandler, notFoundHandler } = require('./middleware/errorHandler');

const app = express();

// Allow React dev server to call our API
app.use(
  cors({
    origin: env.clientOrigin,
  })
);

// Parse JSON request bodies
app.use(express.json());

// Health check endpoint (useful to verify server + MongoDB status)
app.get('/api/health', (_req, res) => {
  const dbStates = ['disconnected', 'connected', 'connecting', 'disconnecting'];
  res.json({
    success: true,
    status: 'ok',
    database: dbStates[mongoose.connection.readyState] || 'unknown',
  });
});

// Feature routes
app.use('/api/groups', groupRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
