import { brand } from "../lib/brand";

// Logo oficial do FalaBrinca. Decorativa por padrão (o nome aparece ao lado
// nos cabeçalhos); passe alt quando ela for o único identificador.
export function BrandLogo({
  size = 72,
  alt = "",
  className,
}: {
  size?: number;
  alt?: string;
  className?: string;
}) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={brand.logo}
      alt={alt}
      width={size}
      height={size}
      className={className}
      style={{ borderRadius: Math.round(size * 0.24), display: "block" }}
    />
  );
}
