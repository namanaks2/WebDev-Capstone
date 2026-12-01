import 'dotenv/config';

import mongoose from 'mongoose';

import ComparisonSession from '../src/models/ComparisonSession.js';
import { sanitizeStoredComparisonSession } from '../src/services/comparisonPrivacyMigration.service.js';

const applyChanges = process.argv.includes('--apply');

async function sanitizeSessions() {
    let processed = 0;
    const mongoUri = process.env.MONGODB_URI;
    const databaseName = process.env.MONGODB_DB_NAME;
    if (!mongoUri || !databaseName) {
        throw new Error('Database configuration is incomplete.');
    }

    await mongoose.connect(mongoUri, { dbName: databaseName });

    try {
        const cursor = ComparisonSession.find({})
            .select('sessionId previousVersion newVersion zoneStats findings aiReview')
            .lean()
            .cursor();

        for await (const session of cursor) {
            processed += 1;
            if (!applyChanges) {
                continue;
            }

            const sanitized = sanitizeStoredComparisonSession(session);
            const { aiReview, ...fields } = sanitized;
            const update = { $set: fields };

            if (aiReview) {
                update.$set.aiReview = aiReview;
            } else {
                update.$unset = { aiReview: 1 };
            }

            await ComparisonSession.updateOne(
                { sessionId: session.sessionId },
                update
            );
        }

        console.log(
            `${processed} comparison session(s) ${applyChanges ? 'sanitized' : 'checked'}.`
        );
        if (!applyChanges) {
            console.log('Dry run only. Re-run with -- --apply to update stored sessions.');
        }
    } finally {
        await mongoose.disconnect();
    }
}

sanitizeSessions().catch(() => {
    console.error('Comparison-session privacy migration failed. Check database connectivity; no credential values were printed.');
    process.exitCode = 1;
});
