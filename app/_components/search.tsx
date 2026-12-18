"use client";

import { SearchIcon } from "lucide-react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { FormEventHandler, useState } from "react";
import { useRouter } from "next/navigation";
import { MAX_SEARCH_LENGTH } from "../_lib/schemas";

const Search = () => {
  const router = useRouter();
  const [search, setSearch] = useState("");

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearch(e.target.value);
  };

  const handleSearchSubmit: FormEventHandler<HTMLFormElement> = (e) => {
    e.preventDefault();

    const term = search.trim();
    if (!term) {
      return;
    }

    router.push(`/restaurants?search=${encodeURIComponent(term)}`);
  };

  return (
    <form className="flex gap-2" onSubmit={handleSearchSubmit}>
      <Input
        placeholder="Buscar restaurantes"
        className="border-none"
        onChange={handleChange}
        value={search}
        maxLength={MAX_SEARCH_LENGTH}
        aria-label="Buscar restaurantes"
        type="search"
      />
      <Button size="icon" type="submit" aria-label="Buscar">
        <SearchIcon size={20} />
      </Button>
    </form>
  );
};

export default Search;
