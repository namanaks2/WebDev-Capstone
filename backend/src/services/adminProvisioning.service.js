import User from '../models/User.js';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function provisionInitialAdmin(env = process.env, userModel = User) {
    const email = typeof env.INITIAL_ADMIN_EMAIL === 'string'
        ? env.INITIAL_ADMIN_EMAIL.trim().toLowerCase()
        : '';
    const password = env.INITIAL_ADMIN_PASSWORD;
    const name = typeof env.INITIAL_ADMIN_NAME === 'string'
        ? env.INITIAL_ADMIN_NAME.trim()
        : '';

    if (!email && !password) {
        return 'skipped';
    }

    if (!email || typeof password !== 'string') {
        throw new Error('INITIAL_ADMIN_EMAIL and INITIAL_ADMIN_PASSWORD must be configured together.');
    }

    if (!EMAIL_PATTERN.test(email)) {
        throw new Error('INITIAL_ADMIN_EMAIL must be a valid email address.');
    }

    if (password.length < 12 || Buffer.byteLength(password, 'utf8') > 72) {
        throw new Error('INITIAL_ADMIN_PASSWORD must be 12 to 72 UTF-8 bytes long.');
    }

    const existing = await userModel.findOne({ email });
    if (existing) {
        if (existing.role === 'admin') {
            return 'existing';
        }
        throw new Error('The configured initial administrator email already belongs to a non-admin account.');
    }

    try {
        await userModel.create({
            name: name || 'VoteSuraksha Administrator',
            email,
            password,
            role: 'admin'
        });
        return 'created';
    } catch (error) {
        if (error?.code !== 11000) {
            throw error;
        }

        const racedAccount = await userModel.findOne({ email });
        if (racedAccount?.role === 'admin') {
            return 'existing';
        }
        throw new Error('The configured initial administrator account could not be created.');
    }
}
