import jwt from 'jsonwebtoken';
import User from '../models/User.js';

// Cookie configuration shared across handlers.
const cookieOptions = () => ({
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: parseDurationMs(process.env.JWT_EXPIRES_IN || '1d')
});

// Convert a JWT duration string (e.g. "1d", "2h", "30m") to milliseconds.
// Falls back to 24 hours if the format is unrecognised.
function parseDurationMs(duration) {
    const units = { s: 1000, m: 60_000, h: 3_600_000, d: 86_400_000 };
    const match = String(duration).match(/^(\d+)([smhd])$/);
    if (!match) return 86_400_000;
    return parseInt(match[1], 10) * units[match[2]];
}

function issueToken(userId) {
    return jwt.sign(
        { id: userId },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRES_IN || '1d' }
    );
}

// POST /api/auth/register
export const register = async (req, res, next) => {
    try {
        const { name, email, password } = req.body;

        if (!name || !email || !password) {
            return res.status(400).json({
                success: false,
                message: 'Name, email and password are required.'
            });
        }

        // role is always 'viewer' regardless of what the client sends.
        const user = await User.create({ name, email, password, role: 'viewer' });

        const token = issueToken(user._id);
        res.cookie('token', token, cookieOptions());

        return res.status(201).json({
            success: true,
            message: 'Account created successfully.',
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        });
    } catch (error) {
        next(error);
    }
};

// POST /api/auth/login
export const login = async (req, res, next) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: 'Email and password are required.'
            });
        }

        // password has select: false in the schema; re-add it explicitly.
        const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');

        if (!user) {
            return res.status(401).json({
                success: false,
                message: 'Invalid email or password.'
            });
        }

        if (!user.isActive) {
            return res.status(403).json({
                success: false,
                message: 'Account is inactive. Contact an administrator.'
            });
        }

        const passwordMatch = await user.comparePassword(password);
        if (!passwordMatch) {
            return res.status(401).json({
                success: false,
                message: 'Invalid email or password.'
            });
        }

        const token = issueToken(user._id);
        res.cookie('token', token, cookieOptions());

        return res.status(200).json({
            success: true,
            message: 'Logged in successfully.',
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        });
    } catch (error) {
        next(error);
    }
};

// POST /api/auth/logout
export const logout = (req, res) => {
    res.clearCookie('token', {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict'
    });

    return res.status(200).json({
        success: true,
        message: 'Logged out successfully.'
    });
};

// GET /api/auth/me
export const me = (req, res) => {
    const user = req.user;

    return res.status(200).json({
        success: true,
        user: {
            id: user._id,
            name: user.name,
            email: user.email,
            role: user.role,
            isActive: user.isActive,
            createdAt: user.createdAt
        }
    });
};
