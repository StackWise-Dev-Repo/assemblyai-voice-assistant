import HeaderConfigs, { type VoiceConfigs } from "@/components/HeaderConfigs";

function VoiceBarsLogo() {
  return (
    <svg
      width="24"
      height="18"
      viewBox="0 0 24 18"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect x="1" y="6" width="2.5" height="6" rx="1.25" fill="#A1A1A1" />
      <rect x="6" y="3" width="2.5" height="12" rx="1.25" fill="#C4B5FD" />
      <rect x="11" y="1" width="2.5" height="16" rx="1.25" fill="#FAFAFA" />
      <rect x="16" y="4" width="2.5" height="10" rx="1.25" fill="#C4B5FD" />
      <rect x="21" y="7" width="2.5" height="4" rx="1.25" fill="#A1A1A1" />
    </svg>
  );
}

interface HeaderProps {
  configs: VoiceConfigs;
  headerConfigsMain: <K extends keyof VoiceConfigs>(
    key: K,
    data: VoiceConfigs[K],
  ) => void | Promise<void>;
}

export default function Header({ configs, headerConfigsMain }: HeaderProps) {
  return (
    <header className="w-full border-b border-white/8 bg-[#09090B]">
      <div className="max-w-6xl mx-auto px-6 py-4 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-3">
          <VoiceBarsLogo />
          <span className="text-lg font-medium tracking-tight text-[#FAFAFA]">
            Stack assistant
          </span>
        </div>

        <HeaderConfigs configs={configs} headerConfigs={headerConfigsMain} />
      </div>
    </header>
  );
}
