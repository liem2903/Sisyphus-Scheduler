import { useState } from "react";
import type React from "react";
import Modal from "./Modal";

type Prop = {
    icon: React.ReactNode,
    title: string,
    message?: React.ReactNode,
    confirmLabel: string,
    onConfirm: () => Promise<void> | void,
    onCancel: () => void,
}

function ConfirmDialog({ icon, title, message, confirmLabel, onConfirm, onCancel }: Prop) {
    const [ busy, setBusy ] = useState(false);

    const handleConfirm = async () => {
        setBusy(true);
        try {
            await onConfirm();
        } finally {
            setBusy(false);
        }
    }

    return (
        <Modal onClose={onCancel} width="max-w-sm" className="text-center">
            <div className="mx-auto mb-4 size-14 rounded-2xl bg-berry-soft text-berry flex items-center justify-center animate-[pop_0.4s_0.08s_cubic-bezier(0.2,0.9,0.3,1.5)_both]">
                {icon}
            </div>
            <h2 className="font-display text-xl font-semibold tracking-tight">{title}</h2>
            {message && <p className="text-sm text-muted mt-1.5">{message}</p>}
            <div className="mt-6 grid grid-cols-2 gap-2">
                <button
                    onClick={onCancel}
                    className="h-11 rounded-full border border-line font-medium hover:bg-paper transition cursor-pointer"
                >
                    Keep it
                </button>
                <button
                    onClick={handleConfirm}
                    disabled={busy}
                    className="h-11 rounded-full bg-berry text-white font-medium hover:brightness-105 active:scale-[0.97] transition cursor-pointer disabled:opacity-60 disabled:cursor-default"
                >
                    {busy ? "One sec…" : confirmLabel}
                </button>
            </div>
        </Modal>
    );
}

export default ConfirmDialog;
