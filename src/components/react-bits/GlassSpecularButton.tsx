import SpecularButton, {
  type SpecularButtonProps,
} from "@/components/react-bits/SpecularButton";

/** App-themed SpecularButton defaults for the frosted glass UI. */
export function GlassSpecularButton({
  className = "",
  size = "compact",
  radius = 12,
  tint = "#ffffff",
  tintOpacity = 0.42,
  blur = 10,
  textColor = "#0f172a",
  lineColor = "#ffffff",
  baseColor = "#64748b",
  intensity = 1.15,
  shineSize = 12,
  shineFade = 36,
  thickness = 1,
  autoAnimate = false,
  followMouse = true,
  proximity = 220,
  ...rest
}: SpecularButtonProps) {
  return (
    <SpecularButton
      size={size}
      radius={radius}
      tint={tint}
      tintOpacity={tintOpacity}
      blur={blur}
      textColor={textColor}
      lineColor={lineColor}
      baseColor={baseColor}
      intensity={intensity}
      shineSize={shineSize}
      shineFade={shineFade}
      thickness={thickness}
      autoAnimate={autoAnimate}
      followMouse={followMouse}
      proximity={proximity}
      className={`cursor-target ${className}`.trim()}
      {...rest}
    />
  );
}
