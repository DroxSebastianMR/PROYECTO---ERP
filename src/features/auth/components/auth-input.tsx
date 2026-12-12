import type { InputHTMLAttributes, ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type AuthInputProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  Icon: LucideIcon;
  rightElement?: ReactNode;
};

export const AuthInput = ({ label, Icon, rightElement, className, id, ...props }: AuthInputProps) => (
  <div className="space-y-1.5">
    <label htmlFor={id} className="block text-sm font-medium">{label}</label>
    <div className="relative">
      <Icon className="pointer-events-none absolute left-3 top-1/2 size-[18px] -translate-y-1/2 text-muted" strokeWidth={1.8} aria-hidden="true" />
      <Input
        {...props}
        id={id}
        className={cn("h-10 border-line bg-surface pl-10 text-ink placeholder:text-muted focus-visible:border-primary focus-visible:ring-primary-soft", rightElement && "pr-11", className)}
      />
      {rightElement && <div className="absolute inset-y-0 right-1 flex items-center">{rightElement}</div>}
    </div>
  </div>
);
