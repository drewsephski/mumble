import { useMemo, useRef, useState } from "react";
import { FileText, Upload } from "lucide-react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/trpc/react";
import { MAX_WORD_LENGTH, parseWords } from "./parse-words";

/** Adds many dictionary words at once, pasted or from a text file. */
export function ImportWordsDialog() {
  const { t } = useTranslation();
  const utils = api.useUtils();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { words, tooLong } = useMemo(() => parseWords(text), [text]);

  const importMutation = api.vocabulary.bulkImportVocabulary.useMutation({
    onSuccess: (created) => {
      void utils.vocabulary.invalidate();
      toast.success(
        t("settings.vocabulary.import.done", {
          added: created.length,
          duplicates: words.length - created.length,
        }),
      );
      setText("");
      setOpen(false);
    },
    onError: (error) =>
      toast.error(
        t("settings.vocabulary.import.failed", { message: error.message }),
      ),
  });

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    try {
      const content = await file.text();
      setText((current) =>
        current.trim() ? `${current.trimEnd()}\n${content}` : content,
      );
    } catch (error) {
      toast.error(
        t("settings.vocabulary.import.failed", {
          message: error instanceof Error ? error.message : String(error),
        }),
      );
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline">
          <Upload className="w-4 h-4" />
          {t("settings.vocabulary.import.button")}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("settings.vocabulary.import.title")}</DialogTitle>
          <DialogDescription>
            {t("settings.vocabulary.import.description")}
          </DialogDescription>
        </DialogHeader>
        <Textarea
          className="h-56 resize-none"
          aria-label={t("settings.vocabulary.import.title")}
          placeholder={t("settings.vocabulary.import.placeholder")}
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
        <div className="flex items-start justify-between gap-4">
          <div className="text-sm text-muted-foreground" role="status">
            <p>
              {t("settings.vocabulary.import.found", { found: words.length })}
            </p>
            {tooLong > 0 && (
              <p>
                {t("settings.vocabulary.import.tooLong", {
                  max: MAX_WORD_LENGTH,
                  skipped: tooLong,
                })}
              </p>
            )}
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept=".txt,.csv,.tsv,.md,text/plain,text/csv"
            className="hidden"
            onChange={(event) => {
              void handleFile(event.target.files?.[0]);
              event.target.value = "";
            }}
          />
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => fileInputRef.current?.click()}
          >
            <FileText className="w-4 h-4" />
            {t("settings.vocabulary.import.chooseFile")}
          </Button>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            {t("settings.vocabulary.import.cancel")}
          </Button>
          <Button
            disabled={words.length === 0 || importMutation.isPending}
            onClick={() =>
              importMutation.mutate(words.map((word) => ({ word })))
            }
          >
            {importMutation.isPending
              ? t("settings.vocabulary.import.importing")
              : t("settings.vocabulary.import.confirm")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
