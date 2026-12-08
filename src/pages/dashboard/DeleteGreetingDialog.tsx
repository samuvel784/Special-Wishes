import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Loader2 } from "lucide-react";
import type { Greeting } from "./types";

interface DeleteGreetingDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  greeting: Greeting | null;
  deleting: boolean;
  onConfirm: () => void;
}

export function DeleteGreetingDialog({ open, onOpenChange, greeting, deleting, onConfirm }: DeleteGreetingDialogProps) {
  return (
    <>
      {/* Delete Confirmation Dialog */}
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Wish</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete "{greeting?.title}"? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button 
              variant="destructive" 
              onClick={onConfirm}
              disabled={deleting}
            >
              {deleting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
