import mongoose from 'mongoose';

const zoneStatsSchema = new mongoose.Schema(
    {
        state_ut: String,
        zone_id: String,
        zone_name: String,
        previousCount: Number,
        newCount: Number,
        additions: Number,
        deletions: Number,
        retained: Number,
        globalAdditions: Number,
        globalDeletions: Number,
        transferredIn: Number,
        transferredOut: Number,
        deletionRate: Number,
        additionRate: Number,
        referenceRate: Number,
        referenceAdditionRate: Number,
        referenceAreaCount: Number,
        flagged: Boolean
    },
    { _id: false }
);

const findingSummarySchema = new mongoose.Schema(
    {
        id: String,
        anomalyType: String,
        state_ut: String,
        zone_id: String,
        zone_name: String,
        observedValue: Number,
        referenceValue: Number,
        threshold: Number,
        confidence: Number,
        score_source: String,
        status: String,
        description: String,
        evidence: String,
        rationale: String,
        createdAt: String
    },
    { _id: false }
);

const aiAnomalySchema = new mongoose.Schema(
    {
        state_ut: String,
        zone_id: String,
        zone_name: String,
        metric: {
            type: String,
            enum: ['additionRate', 'deletionRate']
        },
        observed_rate: Number,
        median_rate: Number,
        difference: Number,
        method: String,
        explanation: String
    },
    { _id: false }
);

const aiReviewSchema = new mongoose.Schema(
    {
        status: {
            type: String,
            enum: ['completed', 'insufficient_data'],
            required: true
        },
        model: String,
        method: String,
        zone_count: Number,
        anomalies: {
            type: [aiAnomalySchema],
            default: []
        },
        notice: String,
        reviewedAt: String
    },
    { _id: false }
);

const comparisonSessionSchema = new mongoose.Schema(
    {
        sessionId: {
            type: String,
            required: true,
            unique: true
        },
        analysedAt: {
            type: String,
            required: true
        },
        previousVersion: {
            type: String,
            required: true
        },
        newVersion: {
            type: String,
            required: true
        },
        previousCount: {
            type: Number,
            required: true
        },
        newCount: {
            type: Number,
            required: true
        },
        added: {
            type: Number,
            required: true
        },
        deleted: {
            type: Number,
            required: true
        },
        retained: {
            type: Number,
            required: true
        },
        modified: {
            type: Number,
            required: true
        },
        deletionRate: {
            type: Number,
            required: true
        },
        additionRate: {
            type: Number,
            required: true
        },
        zoneStats: {
            type: [zoneStatsSchema],
            required: true
        },
        findings: {
            type: [findingSummarySchema],
            required: true
        },
        aiReview: {
            type: aiReviewSchema,
            default: undefined
        },
        notice: {
            type: String,
            required: true
        }
    },
    {
        versionKey: false
    }
);

const ComparisonSession = mongoose.model('ComparisonSession', comparisonSessionSchema);

export default ComparisonSession;
