interface MahadLogoProps {
  className?: string;
  customLogoUrl?: string | null;
}

export function MahadLogo({
  className = 'w-8 h-8',
  customLogoUrl,
}: MahadLogoProps) {
  const logoSrc =
    customLogoUrl ||
    '/assets/aistudio/Ikon_Evaluasi_Kinerja_Biru_Minimalis_8d5ba85a.png';

  return (
    <img
      src={logoSrc}
      alt="Logo KinerjaMAN"
      className={`${className} object-contain rounded-lg`}
      referrerPolicy={customLogoUrl ? 'no-referrer' : undefined}
    />
  );
}
