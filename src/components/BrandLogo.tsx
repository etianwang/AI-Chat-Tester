/** 自定义对话模型 Logo：对话气泡 + 探针尖端 */
export function BrandLogo({
  className = "h-7 w-7",
  title = "自定义对话模型",
}: {
  className?: string;
  title?: string;
}) {
  return (
    <svg
      className={className}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label={title}
    >
      <rect width="32" height="32" rx="8" fill="#0F766E" />
      <path
        d="M8.5 11.5c0-1.4 1.1-2.5 2.5-2.5h7c1.4 0 2.5 1.1 2.5 2.5v5c0 1.4-1.1 2.5-2.5 2.5h-3.2L12 21.2v-2.7H11c-1.4 0-2.5-1.1-2.5-2.5v-5z"
        fill="#ECFDF5"
      />
      <circle cx="12.2" cy="14" r="1.1" fill="#0F766E" />
      <circle cx="16" cy="14" r="1.1" fill="#0F766E" />
      <circle cx="19.8" cy="14" r="1.1" fill="#0F766E" />
      <path
        d="M21.5 19.5l4.2 4.2"
        stroke="#FDE68A"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <circle cx="26.2" cy="24.2" r="2.2" fill="#FBBF24" />
    </svg>
  );
}

export function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <BrandLogo className={compact ? "h-6 w-6" : "h-7 w-7"} />
      <div className="min-w-0 leading-tight">
        <div
          className={`truncate font-semibold tracking-wide text-slate-900 ${
            compact ? "text-sm" : "text-[15px]"
          }`}
        >
          自定义对话模型
        </div>
        {!compact ? (
          <div className="truncate font-mono text-[10px] tracking-wider text-slate-500 uppercase">
            Multimodal API Debug
          </div>
        ) : null}
      </div>
    </div>
  );
}
