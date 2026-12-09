"use client";

import { Pagination } from "@heroui/react";

import { pageItems } from "@/lib/pagination";

type ProductPaginationProps = {
  page: number;
  pageCount: number;
  onPageChange: (page: number) => void;
  className?: string;
};

/** Page controls under a product grid. Renders nothing for a single page. */
export const ProductPagination = ({ page, pageCount, onPageChange, className }: ProductPaginationProps) => {
  if (pageCount <= 1) return null;

  return (
    <Pagination aria-label="Product pages" className={className}>
      <Pagination.Content className="flex-wrap justify-center">
        <Pagination.Item>
          <Pagination.Previous isDisabled={page <= 1} onPress={() => onPageChange(page - 1)}>
            <Pagination.PreviousIcon />
            <span className="max-sm:sr-only">Previous</span>
          </Pagination.Previous>
        </Pagination.Item>

        {pageItems(page, pageCount).map((item, index) => (
          <Pagination.Item key={item === "ellipsis" ? `gap-${index}` : item}>
            {item === "ellipsis" ? (
              <Pagination.Ellipsis />
            ) : (
              <Pagination.Link
                aria-label={`Page ${item}`}
                isActive={item === page}
                onPress={() => onPageChange(item)}
              >
                {item}
              </Pagination.Link>
            )}
          </Pagination.Item>
        ))}

        <Pagination.Item>
          <Pagination.Next isDisabled={page >= pageCount} onPress={() => onPageChange(page + 1)}>
            <span className="max-sm:sr-only">Next</span>
            <Pagination.NextIcon />
          </Pagination.Next>
        </Pagination.Item>
      </Pagination.Content>
    </Pagination>
  );
};
