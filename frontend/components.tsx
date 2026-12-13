import React, {
  useEffect,
  useId,
  useRef,
  type ReactNode,
  type InputHTMLAttributes,
} from "react";
import type { Values } from "./model";
export function Field({
  label,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  return (
    <label className="field">
      <span>{label}</span>
      <input {...props} />
    </label>
  );
}
export function Form({
  children,
  onSave,
  className = "",
}: {
  children: ReactNode;
  onSave: (v: Values) => void;
  className?: string;
}) {
  return (
    <form
      className={className}
      onSubmit={(e) => {
        e.preventDefault();
        onSave(Object.fromEntries(new FormData(e.currentTarget)) as Values);
      }}
    >
      {children}
    </form>
  );
}
export function Brand() {
  return (
    <span className="brand">
      <i aria-hidden="true">B</i>Box Office
    </span>
  );
}
export function Empty({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="empty">
      <h2>{title}</h2>
      <p>{children}</p>
    </div>
  );
}
export type Decision = {
  title: string;
  description: string;
  confirm: string;
  dismiss: string;
  action: () => Promise<void>;
};
export function Confirm({
  decision,
  close,
  accept,
}: {
  decision: Decision;
  close: () => void;
  accept: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null),
    id = useId();
  useEffect(() => {
    const dialog = ref.current!;
    const prior = document.activeElement as HTMLElement | null;
    if (typeof dialog.showModal === "function") dialog.showModal();
    else dialog.setAttribute("open", "");
    dialog.querySelector("button")?.focus();
    return () => {
      if (typeof dialog.close === "function") dialog.close();
      prior?.focus();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby={id}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
    >
      <h2 id={id}>{decision.title}</h2>
      <p>{decision.description}</p>
      <div className="actions">
        <button onClick={close}>{decision.dismiss}</button>
        <button className="primary" onClick={accept}>
          {decision.confirm}
        </button>
      </div>
    </dialog>
  );
}
