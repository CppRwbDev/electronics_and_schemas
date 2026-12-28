import type { ButtonHTMLAttributes, ReactNode } from 'react';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
}

export function Button({ children, className = '', ...rest }: ButtonProps) {
  return (
    <button className={`btn ${className}`.trim()} {...rest}>
      {children}
    </button>
  );
}
