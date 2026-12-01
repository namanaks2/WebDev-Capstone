import { randomUUID } from 'node:crypto';
import { unlink, readFile } from 'node:fs/promises';

import ComparisonSession from '../models/ComparisonSession.js';
import {
    compareRolls,
    createSessionDocument,
    MAX_UPLOAD_BYTES,
    MODEL_STATUS,
    parseRollCsv
} from '../services/rollComparison.service.js';
import {
    serializeFindings,
    serializeVersionLabel,
    serializeZoneAggregates
} from '../services/comparisonSerialization.service.js';
import { serializeMlReview } from '../services/mlReview.service.js';

const uploadFields = [
    ['previous_file', 'previous'],
    ['current_file', 'current']
];

function validationResponse(validationErrors) {
    return {
        detail: {
            message: 'One or more CSV files failed validation.',
            validation_errors: validationErrors
        }
    };
}

async function cleanupTemporaryFiles(files) {
    const uploadedFiles = Object.values(files || {}).flat();
    const results = await Promise.allSettled(
        uploadedFiles.map(file => unlink(file.path))
    );
    const cleanupFailure = results.find(
        result => result.status === 'rejected' && result.reason.code !== 'ENOENT'
    );
    if (cleanupFailure) {
        throw cleanupFailure.reason;
    }
}

export const compareUploadedRolls = async (req, res, next) => {
    let responseStatus = 200;
    let responseBody;
    let processingError;

    try {
        const validationErrors = [];
        const parsedRecords = {};

        for (const [field, label] of uploadFields) {
            const file = req.files?.[field]?.[0];
            if (!file) {
                validationErrors.push({
                    file: label,
                    errors: ['Upload is required.']
                });
                continue;
            }

            if (!file.originalname || !file.originalname.toLowerCase().endsWith('.csv')) {
                validationErrors.push({
                    file: label,
                    errors: ['Only files with a .csv extension are accepted.']
                });
                continue;
            }

            if (file.size > MAX_UPLOAD_BYTES) {
                validationErrors.push({
                    file: label,
                    errors: ['File exceeds the 50 MB upload limit.']
                });
                continue;
            }

            const content = await readFile(file.path);
            const parsed = parseRollCsv(content);
            if (parsed.errors.length) {
                validationErrors.push({
                    file: label,
                    errors: parsed.errors
                });
            } else {
                parsedRecords[label] = parsed.records;
            }
        }

        if (validationErrors.length) {
            responseStatus = 422;
            responseBody = validationResponse(validationErrors);
        } else {
            const result = compareRolls(
                parsedRecords.previous,
                parsedRecords.current
            );

            const sessionId = randomUUID();
            await ComparisonSession.create(
                createSessionDocument(sessionId, result)
            );
            responseBody = { sessionId, ...result };
        }
    } catch (error) {
        processingError = error;
    }

    try {
        await cleanupTemporaryFiles(req.files);
    } catch (error) {
        return next(error);
    }

    if (processingError) {
        return next(processingError);
    }

    return res.status(responseStatus).json(responseBody);
};

function paginationValue(value, fallback) {
    if (value === undefined) {
        return fallback;
    }

    if (typeof value !== 'string' || !/^[1-9]\d*$/.test(value)) {
        return null;
    }

    const parsed = Number(value);
    return Number.isSafeInteger(parsed) ? parsed : null;
}

export function serializeComparisonSessionSummary(session) {
    return {
        sessionId: session.sessionId,
        analysedAt: session.analysedAt,
        previousVersion: serializeVersionLabel(session.previousVersion, 'previous'),
        newVersion: serializeVersionLabel(session.newVersion, 'current'),
        previousCount: session.previousCount,
        newCount: session.newCount,
        added: session.added,
        deleted: session.deleted,
        retained: session.retained,
        modified: session.modified,
        deletionRate: session.deletionRate,
        additionRate: session.additionRate,
        findingCount: session.findings.length,
        needsReviewCount: session.findings.filter(
            finding => finding.status === 'needs_review'
        ).length
    };
}

export function serializeComparisonSession(session) {
    const zones = session.zoneStats || [];
    return {
        sessionId: session.sessionId,
        analysedAt: session.analysedAt,
        previousVersion: serializeVersionLabel(session.previousVersion, 'previous'),
        newVersion: serializeVersionLabel(session.newVersion, 'current'),
        previousCount: session.previousCount,
        newCount: session.newCount,
        added: session.added,
        deleted: session.deleted,
        retained: session.retained,
        modified: session.modified,
        deletionRate: session.deletionRate,
        additionRate: session.additionRate,
        zoneStats: serializeZoneAggregates(zones),
        findings: serializeFindings(session.findings || [], zones),
        aiReview: serializeMlReview(session.aiReview, zones),
        model_status: MODEL_STATUS,
        validation_errors: [],
        notice: session.notice
    };
}

export const listComparisonSessions = async (req, res, next) => {
    const page = paginationValue(req.query.page, 1);
    const limit = paginationValue(req.query.limit, 20);
    if (page === null || limit === null || limit > 50) {
        return res.status(400).json({
            success: false,
            message: 'Pagination must use a positive page and a limit between 1 and 50.'
        });
    }

    try {
        const [sessions, total] = await Promise.all([
            ComparisonSession.find({})
                .sort({ analysedAt: -1 })
                .skip((page - 1) * limit)
                .limit(limit)
                .select(
                    'sessionId analysedAt previousVersion newVersion previousCount newCount added deleted retained modified deletionRate additionRate findings'
                )
                .lean(),
            ComparisonSession.countDocuments({})
        ]);

        return res.status(200).json({
            success: true,
            sessions: sessions.map(serializeComparisonSessionSummary),
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.max(1, Math.ceil(total / limit))
            }
        });
    } catch (error) {
        return next(error);
    }
};

export const getComparisonSession = async (req, res, next) => {
    try {
        const session = await ComparisonSession.findOne({
            sessionId: req.params.sessionId
        })
            .select(
                'sessionId analysedAt previousVersion newVersion previousCount newCount added deleted retained modified deletionRate additionRate zoneStats findings aiReview notice'
            )
            .lean();

        if (!session) {
            return res.status(404).json({
                success: false,
                message: 'Comparison session not found.'
            });
        }

        return res.status(200).json({
            success: true,
            session: serializeComparisonSession(session)
        });
    } catch (error) {
        return next(error);
    }
};

export { cleanupTemporaryFiles, validationResponse };
