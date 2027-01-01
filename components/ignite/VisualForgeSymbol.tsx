interface VisualForgeSymbolProps {
  className?: string;
  src?: string;
  alt?: string;
}

/**
 * Displays strictly the VisualForge "VF" symbol cropped cleanly from the
 * official asset, keeping original proportions and colors intact.
 */
export function VisualForgeSymbol({
  className = 'h-20 w-20',
  src = '/assets/aistudio/VFS_b0885373.png',
  alt = 'VisualForge Studio official VF symbol',
}: VisualForgeSymbolProps) {
  return (
    <span className={`relative inline-block shrink-0 overflow-hidden bg-white select-none ${className}`}>
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        className="pointer-events-none absolute -left-[38%] -top-[23%] h-[170%] w-[170%] max-w-none mix-blend-multiply"
        style={{ clipPath: 'inset(0 0 33.5% 0)' }}
      />
    </span>
  );
}
