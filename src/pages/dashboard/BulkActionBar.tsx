import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Trash2 } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface BulkActionBarProps {
  bulkMode: boolean;
  selectedIds: Set<string>;
  setSelectedIds: (ids: Set<string>) => void;
  setBulkMode: (on: boolean) => void;
  deleting: boolean;
  handleBulkDelete: () => void;
}

export function BulkActionBar({ bulkMode, selectedIds, setSelectedIds, setBulkMode, deleting, handleBulkDelete }: BulkActionBarProps) {
  // Deleting several greetings at once is irreversible, so it must be confirmed like a single delete.
  const [confirmOpen, setConfirmOpen] = useState(false);
  const count = selectedIds.size;

  // A successful delete (or a page/search change) clears the selection; never leave a stale "Delete 0" dialog open.
  useEffect(() => {
    if (count === 0) setConfirmOpen(false);
  }, [count]);

  return (
    <>
      {/* Bulk Action Bar */}
      {bulkMode && count > 0 && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-slate-900 text-white px-6 py-3 rounded-full shadow-xl flex items-center gap-4 z-50">
          <span className="text-sm font-medium">{count} selected</span>
          <div className="flex gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setConfirmOpen(true)}
              disabled={deleting}
            >
              <Trash2 className="w-4 h-4 mr-1" />
              Delete
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setBulkMode(false);
                setSelectedIds(new Set());
              }}
            >
              Cancel
            </Button>
          </div>
        </div>
      )}

      <AlertDialog open={confirmOpen} onOpenChange={(open) => { if (!deleting) setConfirmOpen(open); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {count} wish{count === 1 ? "" : "es"}?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently removes the selected greeting{count === 1 ? "" : "s"} and their share links.
              Anyone who already has a link will no longer be able to open {count === 1 ? "it" : "them"}.
              This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-[hsl(350_82%_42%)] text-white hover:bg-[hsl(350_82%_36%)]"
              disabled={deleting}
              onClick={(e) => { e.preventDefault(); handleBulkDelete(); }}
            >
              {deleting ? "Deleting…" : `Delete ${count}`}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
