import markUrl from "@/assets/energy-mark.png";
import { cn } from "@/lib/utils";

export function EnergyLogo({
  className,
  showText = true,
  size = 40,
}: {
  className?: string;
  showText?: boolean;
  size?: number;
}) {
  return (
    <span className={cn("flex items-center gap-3", className)}>
      <img
        src={markUrl}
        alt="شعار إنرچي فيتنس سنتر"
        width={size}
        height={size}
        style={{ width: size, height: size }}
        className="shrink-0 object-contain"
      />
      {showText ? (
        <span className="flex min-w-0 flex-col leading-none">
          <span className="font-display text-lg font-black tracking-[0.18em] text-foreground italic">
            ENER<span className="text-primary">G</span>Y
          </span>
          <span className="mt-1 text-[0.6rem] font-medium tracking-[0.42em] text-muted-foreground">
            FITNESS
          </span>
        </span>
      ) : null}
    </span>
  );
}
