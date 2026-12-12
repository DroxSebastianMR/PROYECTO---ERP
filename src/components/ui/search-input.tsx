import { forwardRef, type ReactNode } from "react";
import { Search, type LucideIcon } from "lucide-react";
import { Input, type InputProps } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type SearchInputProps = InputProps & { icon?: LucideIcon; trailing?: ReactNode };

export const SearchInput = forwardRef<HTMLInputElement, SearchInputProps>(
  ({ className, icon: Icon = Search, trailing, ...props }, ref) => (
    <div className="relative w-full">
      <Icon
        className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted"
        aria-hidden="true"
      />
      <Input
        {...props}
        ref={ref}
        type="search"
        className={cn(
          "h-9 border-line bg-surface pl-8 text-sm placeholder:text-muted",
          trailing && "pr-9",
          className,
        )}
      />
      {trailing && <div className="absolute inset-y-0 right-1 flex items-center">{trailing}</div>}
    </div>
  ),
);
SearchInput.displayName = "SearchInput";
