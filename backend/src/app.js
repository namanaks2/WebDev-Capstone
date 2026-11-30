import 'dotenv/config';

import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';

import healthRoutes from './routes/health.routes.js';
import authRoutes from './routes/auth.routes.js';
import rollRoutes from './routes/roll.routes.js';
import adminRoutes from './routes/admin.routes.js';
import analyticsRoutes from './routes/analytics.routes.js';
import chatRoutes from './routes/chat.routes.js';

const app = express();

// Security headers
app.use(helmet());

// Frontend communication
app.use(cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:5173',
    credentials: true
}));

// Request parsing
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// API routes
app.use('/api', healthRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api', rollRoutes);

// Handle unknown routes
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: 'API route not found.'
    });
});

// Convert application and database errors into safe API responses.
app.use((error, req, res, next) => {
    if (error && error.type === 'entity.parse.failed') {
        return res.status(400).json({
            success: false,
            message: 'Invalid JSON request body.'
        });
    }

    if (error && error.code === 11000) {
        return res.status(409).json({
            success: false,
            message: 'An account with this email already exists.'
        });
    }

    if (error && (error.name === 'ValidationError' || error.name === 'CastError')) {
        return res.status(400).json({
            success: false,
            message: 'Invalid request data.'
        });
    }

    console.error(
        'Unhandled API error:',
        error && error.name ? error.name : 'Error',
        error && error.message ? error.message : 'Unknown error'
    );

    return res.status(500).json({
        success: false,
        message: 'An internal server error occurred.'
    });
});

export default app;
