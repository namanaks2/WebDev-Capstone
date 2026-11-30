import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import AuthField from '../components/AuthField.jsx';
import AuthLayout from '../components/AuthLayout.jsx';
import { useAuth } from '../context/useAuth.js';

export default function RegisterPage() {
    const { register } = useAuth();
    const navigate = useNavigate();
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    async function handleSubmit(event) {
        event.preventDefault();
        setError('');
        setIsSubmitting(true);

        try {
            await register({
                name: name.trim(),
                email: email.trim(),
                password
            });
            navigate('/dashboard', { replace: true });
        } catch (registrationError) {
            setError(registrationError.message);
        } finally {
            setIsSubmitting(false);
        }
    }

    return (
        <AuthLayout
            title="Create your account"
            description="Register to access VoteSuraksha."
            footer={(
                <>
                    Already have an account?{' '}
                    <Link className="font-semibold text-[#254471] hover:underline" to="/login">
                        Sign in
                    </Link>
                </>
            )}
        >
            <form className="mt-7 space-y-5" onSubmit={handleSubmit}>
                <AuthField
                    autoComplete="name"
                    label="Full name"
                    minLength={2}
                    name="name"
                    onChange={event => setName(event.target.value)}
                    type="text"
                    value={name}
                />
                <AuthField
                    autoComplete="email"
                    label="Email address"
                    name="email"
                    onChange={event => setEmail(event.target.value)}
                    type="email"
                    value={email}
                />
                <AuthField
                    autoComplete="new-password"
                    label="Password"
                    minLength={8}
                    name="password"
                    onChange={event => setPassword(event.target.value)}
                    type="password"
                    value={password}
                />

                {error && (
                    <p className="border border-[#E6C7C7] bg-[#FFF6F5] px-4 py-3 text-sm leading-5 text-[#8A3434]" role="alert">
                        {error}
                    </p>
                )}

                <button
                    className="min-h-11 w-full border border-[#1A3353] bg-[#1A3353] px-4 py-3 text-sm font-semibold text-white hover:bg-[#254471] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#254471] disabled:cursor-not-allowed disabled:opacity-60"
                    disabled={isSubmitting}
                    type="submit"
                >
                    {isSubmitting ? 'Creating account...' : 'Create account'}
                </button>
            </form>
        </AuthLayout>
    );
}
