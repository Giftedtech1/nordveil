import { ShieldAlert } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";

export function TransactionBlockedModal({
  open,
  title,
  message,
  onBack,
  onClose,
}: {
  open: boolean;
  title: string;
  message: string;
  onBack: () => void;
  onClose: () => void;
}) {
  return (
    <Modal open={open} onClose={onClose} title="" size="sm">
      <div className="flex flex-col items-center text-center">
        <div className="mb-4 flex size-12 items-center justify-center rounded-full bg-red-100 text-red-600">
          <ShieldAlert className="size-6" />
        </div>
        <h3 className="font-display text-lg font-semibold text-slate-900">{title}</h3>
        <p className="mt-2 whitespace-pre-line text-sm text-slate-600">{message}</p>
      </div>
      <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-center sm:gap-3">
        <Button type="button" variant="outline" className="w-full sm:w-auto" onClick={onBack}>
          Back
        </Button>
        <Button type="button" variant="danger" className="w-full sm:w-auto" onClick={onClose}>
          Close
        </Button>
      </div>
    </Modal>
  );
}
