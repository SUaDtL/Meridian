import { useContext, useEffect, useId, useLayoutEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import { NoticeContext, NoticeMessage } from "./Notice";

export default function Modal({
  title,
  step,
  children,
  footer,
  onClose,
  wide = false,
  busy = false,
  initialFocus,
}: {
  title: string;
  step?: string | null;
  children: ReactNode;
  footer?: ReactNode;
  onClose: () => void;
  wide?: boolean;
  busy?: boolean;
  initialFocus?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const previousStep = useRef(step);
  const titleId = useId();
  const { notice, dismiss, registerModal } = useContext(NoticeContext);
  useEffect(registerModal, [registerModal]);
  useLayoutEffect(() => {
    if (previousStep.current === step) return;
    previousStep.current = step;
    if (body.current) body.current.scrollTop = 0;
    const field = !step && initialFocus ? ref.current?.querySelector<HTMLElement>(initialFocus) : null;
    (field ?? heading.current)?.focus({ preventScroll: true });
  }, [step, initialFocus]);
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    ref.current?.showModal();
    if (initialFocus)
      ref.current?.querySelector<HTMLElement>(initialFocus)?.focus();
    return () => {
      if (previous?.isConnected) previous.focus();
    };
  }, [initialFocus]);
  return (
    <dialog
      ref={ref}
      className={`modal ${wide ? "modal-wide" : ""}`}
      onCancel={(e) => {
        e.preventDefault();
        e.stopPropagation();
        if (!busy) onClose();
      }}
      onClick={(e) => {
        if (!busy && e.target === e.currentTarget) {
          const r = e.currentTarget.getBoundingClientRect();
          if (
            e.clientX < r.left ||
            e.clientX > r.right ||
            e.clientY < r.top ||
            e.clientY > r.bottom
          )
            onClose();
        }
      }}
      aria-labelledby={step ? `${titleId}-context` : titleId}
      aria-busy={busy || undefined}
    >
      <header className="modal-header">
        {/* Keep the dialog's name stable. Focus announces each new step separately. */}
        {step && <span id={`${titleId}-context`} hidden>{title}</span>}
        <h2 id={titleId} ref={heading} tabIndex={step === undefined ? undefined : -1}>{step || title}</h2>
        <button
          className="icon-button"
          onClick={onClose}
          disabled={busy}
          aria-label="Close dialog"
        >
          <X size={20} />
        </button>
      </header>
      <div className="modal-body" ref={body}>{children}</div>
      {footer && <footer className="modal-footer">{footer}</footer>}
      <NoticeMessage notice={notice} onDismiss={dismiss} inline />
    </dialog>
  );
}
