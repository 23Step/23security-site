import { useId, type ReactNode } from "react";
import { HelpCircle } from "lucide-react";

export type TooltipAlign = "left" | "center" | "right";

interface TooltipProps {
  content: ReactNode;
  children: ReactNode;
  align?: TooltipAlign;
  maxWidth?: number;
  block?: boolean;
}

/**
 * Accessible hover + keyboard-focus tooltip wrapper with zero external dependencies.
 */
export function Tooltip({ content, children, align = "center", maxWidth = 270, block = false }: TooltipProps) {
  const id = useId();
  return (
    <span className={`tip-wrap tip-align-${align}${block ? " tip-block" : ""}`} aria-describedby={id}>
      {children}
      <span id={id} role="tooltip" className="tip-bubble" style={{ maxWidth }}>
        {content}
      </span>
    </span>
  );
}

interface InfoTipProps {
  content: ReactNode;
  label: string;
  align?: TooltipAlign;
  maxWidth?: number;
}

export function InfoTip({ content, label, align = "left", maxWidth = 280 }: InfoTipProps) {
  return (
    <Tooltip content={content} align={align} maxWidth={maxWidth}>
      <button
        type="button"
        className="tip-icon-btn"
        aria-label={label}
      >
        <HelpCircle size={13} />
      </button>
    </Tooltip>
  );
}
