import React from 'react';
import { Loader2 } from 'lucide-react';

export const Button: React.FC<React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'danger' | 'ghost' }> = ({ 
  children, 
  variant = 'primary', 
  className = '', 
  disabled,
  ...props 
}) => {
  const baseStyles = "relative px-6 py-3 font-display font-bold uppercase tracking-wider transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed border group overflow-hidden";
  
  const variants = {
    primary: "bg-green-900/20 border-green-500 text-green-400 hover:bg-green-500 hover:text-black shadow-[0_0_15px_rgba(34,197,94,0.2)] hover:shadow-[0_0_25px_rgba(34,197,94,0.6)]",
    danger: "bg-red-900/20 border-red-500 text-red-400 hover:bg-red-500 hover:text-black shadow-[0_0_15px_rgba(239,68,68,0.2)] hover:shadow-[0_0_25px_rgba(239,68,68,0.6)]",
    ghost: "bg-transparent border-slate-700 text-slate-400 hover:border-slate-500 hover:text-slate-200"
  };

  return (
    <button 
      className={`${baseStyles} ${variants[variant]} ${className}`}
      disabled={disabled}
      {...props}
    >
      <span className="relative z-10 flex items-center justify-center gap-2">
        {children}
      </span>
      {/* Scanline hover effect overlay */}
      <div className="absolute inset-0 -translate-x-full group-hover:animate-[shimmer_1.5s_infinite] bg-gradient-to-r from-transparent via-white/10 to-transparent z-0" />
    </button>
  );
};

export const StatBadge: React.FC<{ icon: React.ReactNode; label: string; value: number; color: string }> = ({ icon, label, value, color }) => (
  <div className={`flex items-center gap-3 p-2 border border-${color}-900/50 bg-black/40 rounded backdrop-blur-sm`}>
    <div className={`text-${color}-400`}>{icon}</div>
    <div className="flex flex-col">
      <span className="text-[10px] text-slate-500 uppercase tracking-widest">{label}</span>
      <span className={`text-lg font-display font-bold text-${color}-400`}>{value}</span>
    </div>
  </div>
);

export const LoadingScreen: React.FC<{ text: string }> = ({ text }) => (
  <div className="flex flex-col items-center justify-center h-full min-h-[300px] gap-4 text-green-500/80">
    <Loader2 className="w-12 h-12 animate-spin" />
    <p className="font-mono animate-pulse">{text}</p>
  </div>
);