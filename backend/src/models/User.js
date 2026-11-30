
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: [true, 'Name is required'],
            trim: true,
            minlength: 2,
            maxlength: 100
        },

        email: {
            type: String,
            required: [true, 'Email is required'],
            unique: true,
            lowercase: true,
            trim: true,
            maxlength: 254,
            match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Please provide a valid email address']
        },

        password: {
            type: String,
            required: [true, 'Password is required'],
            minlength: 8,
            select: false
        },

        role: {
            type: String,
            enum: ['admin', 'reviewer', 'viewer'],
            default: 'viewer'
        },

        isActive: {
            type: Boolean,
            default: true
        }
    },
    {
        timestamps: true,
        toJSON: {
            transform: (document, returnedObject) => {
                delete returnedObject.password;
                return returnedObject;
            }
        }
    }
);

const containsPasswordField = (value) => {
    if (!value || typeof value !== 'object') return false;

    return Object.entries(value).some(([key, nestedValue]) => {
        const normalizedKey = key.split('.').pop();
        return normalizedKey === 'password'
            || containsPasswordField(nestedValue);
    });
};

const passwordUpdateMiddleware = async function () {
    const update = this.getUpdate();

    if (containsPasswordField(update)) {
        throw new Error('Password changes must use document save().');
    }
};

const passwordUpdateMethods = [
    'update',
    'updateOne',
    'updateMany',
    'findOneAndUpdate',
    'findByIdAndUpdate',
    'replaceOne',
    'findOneAndReplace'
];

passwordUpdateMethods.forEach((method) => {
    userSchema.pre(method, passwordUpdateMiddleware);
});

// Hash password before saving
userSchema.pre('save', async function () {
    if (!this.isModified('password')) return;

    this.password = await bcrypt.hash(this.password, 12);
});

// Compare entered password with stored hash
userSchema.methods.comparePassword = async function (enteredPassword) {
    if (typeof enteredPassword !== 'string' || typeof this.password !== 'string') {
        return false;
    }

    return bcrypt.compare(enteredPassword, this.password);
};

const User = mongoose.model('User', userSchema);

export default User;
