interface MahadLogoProps {
  className?: string;
  customLogoUrl?: string | null;
}

export function MahadLogo({
  className = 'w-8 h-8',
  customLogoUrl,
}: MahadLogoProps) {
  if (customLogoUrl) {
    return (
      <img
        src={customLogoUrl}
        alt="Logo Ma'had An-Nama'"
        className={`${className} object-contain rounded-lg`}
        referrerPolicy="no-referrer"
      />
    );
  }

  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="40" height="40" rx="8" fill="#1E40AF" />
      <path
        d="M20 7L24.5 11.5H31V18L35.5 22.5L31 27V33.5H24.5L20 38L15.5 33.5H9V27L4.5 22.5L9 18V11.5H15.5L20 7Z"
        stroke="#DBEAFE"
        strokeOpacity="0.45"
        strokeWidth="1.2"
      />
      <path
        d="M12.5 15.5C15.5 15.5 18.2 16.6 20 18.4C21.8 16.6 24.5 15.5 27.5 15.5V27.5C24.5 27.5 21.8 28.5 20 30.2C18.2 28.5 15.5 27.5 12.5 27.5V15.5Z"
        stroke="#FFFFFF"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      <path
        d="M20 18.4V30.2"
        stroke="#FFFFFF"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
      <circle cx="20" cy="11.5" r="1.6" fill="#93C5FD" />
    </svg>
  );
}
