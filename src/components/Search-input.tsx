"use client";

import { useRouter } from "next/navigation";
import React from "react";
import { Search } from "lucide-react";

const SearchInput = ({ onSearch }: { onSearch?: () => void }) => {
  const router = useRouter();
  const [value, setValue] = React.useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!value.trim()) return;
    router.push(`/search?query=${encodeURIComponent(value.trim())}`);
    onSearch?.();
  };

  return (
    <form role="search" onSubmit={handleSubmit} className="w-full">
      <div className="flex h-10 w-full overflow-hidden rounded-lg border border-line bg-white transition-colors focus-within:border-brand">
        <input
          type="search"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          aria-label="Search products"
          placeholder="Search for skincare, body care, brands..."
          className="min-w-0 flex-1 bg-transparent px-4 text-[13px] text-ink-dark outline-none placeholder:text-ink-light/70"
        />
        <button
          type="submit"
          aria-label="Search"
          className="my-0.5 mr-0.5 flex w-9 items-center justify-center rounded-md bg-brand text-white transition-colors hover:bg-brand-hover"
        >
          <Search className="h-[18px] w-[18px]" aria-hidden />
        </button>
      </div>
    </form>
  );
};

export default SearchInput;
