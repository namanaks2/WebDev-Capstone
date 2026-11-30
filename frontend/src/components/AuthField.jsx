export default function AuthField({
    autoComplete,
    label,
    minLength,
    name,
    onChange,
    type,
    value
}) {
    return (
        <label className="block" htmlFor={name}>
            <span className="text-sm font-semibold text-[#334155]">{label}</span>
            <input
                autoComplete={autoComplete}
                className="mt-2 min-h-11 w-full border border-[#C7CFDA] bg-white px-3 py-2.5 text-sm text-[#1C2B3A] outline-none placeholder:text-[#8A96A6] focus:border-[#254471] focus:ring-2 focus:ring-[#254471]/15"
                id={name}
                minLength={minLength}
                name={name}
                onChange={onChange}
                required
                type={type}
                value={value}
            />
        </label>
    );
}
