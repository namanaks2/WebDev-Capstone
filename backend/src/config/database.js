import mongoose from 'mongoose';

const connectDatabase = async () => {
    try {
        if (!process.env.MONGODB_URI) {
            throw new Error('MONGODB_URI is not configured.');
        }

        if (!process.env.MONGODB_DB_NAME) {
            throw new Error('MONGODB_DB_NAME is not configured.');
        }

        const connection = await mongoose.connect(process.env.MONGODB_URI, {
            dbName: process.env.MONGODB_DB_NAME
        });

        console.log(`MongoDB connected: ${connection.connection.host}`);
        console.log(`Database: ${connection.connection.name}`);

        return connection;
    } catch (error) {
        console.error('MongoDB connection failed:', error.message);
        throw error;
    }
};

export default connectDatabase;
