import jwt from 'jsonwebtoken';
import User from '../models/User.js';

const authenticate = async (req, res, next) => {
    const token = req.cookies?.token;

    if (!token) {
        return res.status(401).json({
            success: false,
            message: 'Authentication required.'
        });
    }

    let payload;
    try {
        payload = jwt.verify(token, process.env.JWT_SECRET);
    } catch {
        return res.status(401).json({
            success: false,
            message: 'Invalid or expired session.'
        });
    }

    const user = await User.findById(payload.id);

    if (!user) {
        return res.status(401).json({
            success: false,
            message: 'User no longer exists.'
        });
    }

    if (!user.isActive) {
        return res.status(403).json({
            success: false,
            message: 'Account is inactive.'
        });
    }

    req.user = user;
    next();
};

export default authenticate;
