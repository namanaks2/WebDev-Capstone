import 'dotenv/config';

import app from './app.js';
import connectDatabase from './config/database.js';
import { provisionInitialAdmin } from './services/adminProvisioning.service.js';

const PORT = process.env.PORT || 3000;

const startServer = async () => {
    try {
        await connectDatabase();
        const provisionResult = await provisionInitialAdmin();
        if (provisionResult === 'created') {
            console.log('Initial administrator provisioned from environment configuration.');
        }

        app.listen(PORT, () => {
            console.log(`VoteSuraksha backend running at http://localhost:${PORT}`);
            console.log(`Health check: http://localhost:${PORT}/api/health`);
        });
    } catch (error) {
        console.error('Failed to start backend:', error.message);
        process.exit(1);
    }
};

startServer();
