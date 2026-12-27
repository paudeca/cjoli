import {
  ChevronDoubleLeft,
  ChevronDoubleRight,
  ChevronLeft,
  ChevronRight,
} from "react-bootstrap-icons";
import IconButton from "../../components/IconButton";
import useScreenSize from "../../hooks/useScreenSize";

interface GalleryPaginationProps {
  page: number;
  pages: number;
  onChange: (page: number) => void;
}

const GalleryPagination = ({
  page,
  pages,
  onChange,
}: GalleryPaginationProps) => {
  const { isMobile } = useScreenSize();
  if (pages <= 1) {
    return null;
  }
  const around = isMobile ? 1 : 3;
  const hasPrev = pages > 4 && page > 0;
  const hasNext = pages > 4 && page + 1 < pages;
  const button = (target: number, content: React.ReactNode) => (
    <IconButton
      label={`${target + 1}`}
      aria-current={target == page ? "page" : undefined}
      className={
        target == page
          ? "bg-team-secondary font-bold text-team-secondary-foreground"
          : ""
      }
      onClick={() => onChange(target)}
    >
      {content}
    </IconButton>
  );
  return (
    <nav className="mt-4 flex items-center justify-center">
      {hasPrev && button(0, <ChevronDoubleLeft />)}
      {hasPrev && button(page - 1, <ChevronLeft />)}
      {page > around && "…"}
      {[...Array(pages).keys()]
        .filter((i) => Math.abs(i - page) <= around)
        .map((i) => (
          <span key={i}>{button(i, i + 1)}</span>
        ))}
      {pages - 1 - page > around && "…"}
      {hasNext && button(page + 1, <ChevronRight />)}
      {hasNext && button(pages - 1, <ChevronDoubleRight />)}
    </nav>
  );
};

export default GalleryPagination;
