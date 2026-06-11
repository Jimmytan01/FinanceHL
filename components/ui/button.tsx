import Link from "next/link";
import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from "react";

type ButtonVariant = "primary" | "secondary" | "danger" | "ghost";

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    "border-blue-700 bg-blue-700 text-white hover:bg-blue-800 focus:ring-blue-200",
  secondary:
    "border-slate-300 bg-white text-slate-800 hover:bg-slate-100 focus:ring-slate-200",
  danger:
    "border-red-700 bg-red-700 text-white hover:bg-red-800 focus:ring-red-200",
  ghost:
    "border-transparent bg-transparent text-slate-700 hover:bg-slate-100 focus:ring-slate-200",
};

const baseClasses =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border px-5 py-3 text-base font-semibold shadow-sm transition focus:outline-none focus:ring-4 disabled:cursor-not-allowed disabled:opacity-60";

export function buttonClassName(variant: ButtonVariant = "primary"): string {
  return `${baseClasses} ${variantClasses[variant]}`;
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  variant?: ButtonVariant;
}

export function Button({
  children,
  variant = "primary",
  className = "",
  ...props
}: ButtonProps) {
  return (
    <button className={`${buttonClassName(variant)} ${className}`} {...props}>
      {children}
    </button>
  );
}

interface ButtonLinkProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  href: string;
  children: ReactNode;
  variant?: ButtonVariant;
}

export function ButtonLink({
  href,
  children,
  variant = "primary",
  className = "",
  ...props
}: ButtonLinkProps) {
  return (
    <Link href={href} className={`${buttonClassName(variant)} ${className}`} {...props}>
      {children}
    </Link>
  );
}
