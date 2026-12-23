import { useState } from "react";

interface CopyButtonProps {
  text: string;
  label?: string;
}

export function CopyButton({ text, label = "Copy" }: CopyButtonProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = text;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label={copied ? `${label} copied` : `${label} to clipboard`}
      className={`rounded-[6px] border px-3 py-1 text-[13px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
        copied
          ? "border-[#14805A] bg-[#FF1744] text-[#FFFFFF]"
          : "border-white/12 bg-white/5 text-[#F5F5F5] hover:border-[#FF1744]"
      }`}
    >
      {copied ? "Copied" : label}
    </button>
  );
}
