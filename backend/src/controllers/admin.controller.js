import mongoose from 'mongoose';
import User from '../models/User.js';

const MANAGED_ROLES = new Set(['reviewer', 'viewer']);

function serializeUser(user) {
    return {
        id: String(user._id),
        name: user.name,
        email: user.email,
        role: user.role,
        isActive: user.isActive,
        createdAt: user.createdAt
    };
}

export function parseManagedUserInput(body = {}) {
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = body.password;
    const role = body.role === undefined ? 'reviewer' : body.role;

    if (name.length < 2 || name.length > 100) {
        return { error: 'Name must be between 2 and 100 characters.' };
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
        return { error: 'A valid email address is required.' };
    }
    if (typeof password !== 'string'
        || password.length < 12
        || Buffer.byteLength(password, 'utf8') > 72) {
        return { error: 'Password must be 12 to 72 UTF-8 bytes long.' };
    }
    if (!MANAGED_ROLES.has(role)) {
        return { error: 'Managed accounts can only be assigned the reviewer or viewer role.' };
    }

    return { value: { name, email, password, role } };
}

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

export const listUsers = async (req, res, next) => {
    const page = paginationValue(req.query.page, 1);
    const limit = paginationValue(req.query.limit, 20);
    if (page === null || limit === null || limit > 100) {
        return res.status(400).json({
            success: false,
            message: 'Pagination must use a positive page and a limit between 1 and 100.'
        });
    }

    try {
        const [users, total] = await Promise.all([
            User.find({})
                .sort({ createdAt: -1 })
                .skip((page - 1) * limit)
                .limit(limit)
                .select('_id name email role isActive createdAt')
                .lean(),
            User.countDocuments({})
        ]);
        return res.status(200).json({
            success: true,
            users: users.map(serializeUser),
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

export const createUser = async (req, res, next) => {
    const parsed = parseManagedUserInput(req.body);
    if (parsed.error) {
        return res.status(400).json({ success: false, message: parsed.error });
    }

    try {
        const user = await User.create(parsed.value);
        return res.status(201).json({
            success: true,
            user: serializeUser(user)
        });
    } catch (error) {
        return next(error);
    }
};

export const updateUser = async (req, res, next) => {
    if (!mongoose.isValidObjectId(req.params.userId)) {
        return res.status(400).json({
            success: false,
            message: 'A valid user ID is required.'
        });
    }

    const { role, isActive } = req.body || {};
    if (role === undefined && isActive === undefined) {
        return res.status(400).json({
            success: false,
            message: 'Provide a role or active status to update.'
        });
    }
    if (role !== undefined && !MANAGED_ROLES.has(role)) {
        return res.status(400).json({
            success: false,
            message: 'Managed accounts can only be assigned the reviewer or viewer role.'
        });
    }
    if (isActive !== undefined && typeof isActive !== 'boolean') {
        return res.status(400).json({
            success: false,
            message: 'isActive must be a boolean.'
        });
    }

    try {
        const existing = await User.findById(req.params.userId).select('_id role');
        if (!existing) {
            return res.status(404).json({
                success: false,
                message: 'User not found.'
            });
        }
        if (existing.role === 'admin') {
            return res.status(403).json({
                success: false,
                message: 'Administrator accounts cannot be changed through user management.'
            });
        }

        const updates = {};
        if (role !== undefined) updates.role = role;
        if (isActive !== undefined) updates.isActive = isActive;

        const user = await User.findByIdAndUpdate(
            req.params.userId,
            { $set: updates },
            { new: true, runValidators: true }
        ).select('_id name email role isActive createdAt');

        return res.status(200).json({
            success: true,
            user: serializeUser(user)
        });
    } catch (error) {
        return next(error);
    }
};

export { serializeUser };
