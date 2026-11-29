import type React from "react";
import { useEffect } from "react";
import { X } from "lucide-react";

type Prop = {
    onClose: () => void,
    title?: string,
    subtitle?: string,
    className?: string,
    width?: string,
    children: React.ReactNode,
    onCardClick?: () => void,
}

function Modal({ onClose, title, subtitle, className = "", width = "max-w-md", children, onCardClick }: Prop) {
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [onClose]);

    return (
        <div className="fixed inset-0 z-1008 flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-ink/25 backdrop-blur-[2px] animate-fade" onClick={onClose} />
            <div
                role="dialog"
                aria-modal="true"
                className={["relative w-full bg-card rounded-3xl shadow-[0_20px_60px_-15px_rgba(42,37,32,0.35)] border border-line p-6 animate-pop", width, className].join(" ")}
                onClick={onCardClick}
            >
                <button
                    aria-label="Close"
                    onClick={onClose}
                    className="absolute top-4 right-4 size-8 rounded-full flex items-center justify-center text-muted hover:text-ink hover:bg-paper hover:rotate-90 transition duration-200 cursor-pointer"
                >
                    <X size={18} />
                </button>
                {title && (
                    <div className="mb-5 pr-8">
                        <h2 className="font-display text-xl font-semibold tracking-tight">{title}</h2>
                        {subtitle && <p className="text-sm text-muted mt-0.5">{subtitle}</p>}
                    </div>
                )}
                {children}
            </div>
        </div>
    );
}

export default Modal;
