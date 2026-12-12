import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";

export const TablePagination = ({
  page,
  pageCount,
  setPage,
}: {
  page: number;
  pageCount: number;
  setPage: (page: number) => void;
}) => (
  <nav
    aria-label="Paginación de resultados"
    className="flex flex-wrap items-center justify-between gap-3 rounded-b-xl border-t border-line bg-surface-muted px-4 py-3 text-sm text-muted"
  >
    <span>
      Página {page} de {pageCount}
    </span>
    <div className="flex gap-2">
      <Button
        variant="outline"
        className="h-8 gap-1 border-line px-3"
        disabled={page <= 1}
        onClick={() => setPage(page - 1)}
      >
        <ChevronLeft className="size-4" aria-hidden="true" />
        Anterior
      </Button>
      <Button
        variant="outline"
        className="h-8 gap-1 border-line px-3"
        disabled={page >= pageCount}
        onClick={() => setPage(page + 1)}
      >
        Siguiente
        <ChevronRight className="size-4" aria-hidden="true" />
      </Button>
    </div>
  </nav>
);
