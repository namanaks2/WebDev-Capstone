const tones = {
    error: 'border-[#E6C7C7] bg-[#FFF6F5] text-[#8A3434]',
    info: 'border-[#C5CAD6] bg-[#EBF0F8] text-[#254471]',
    warning: 'border-[#E4D5B4] bg-[#FFF9EC] text-[#795A1C]'
};

export default function StatusNotice({ children, tone = 'info', role }) {
    return (
        <div
            className={`border px-4 py-3 text-sm leading-6 ${tones[tone] || tones.info}`}
            role={role}
        >
            {children}
        </div>
    );
}
