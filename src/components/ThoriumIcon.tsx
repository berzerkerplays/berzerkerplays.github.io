export function ThoriumIcon({ className = '' }: { className?: string }) {
  return (
    <img
      className={`thorium-icon ${className}`.trim()}
      src="/img/thorium-coin.png"
      alt="Thorium"
      width={18}
      height={18}
    />
  )
}
