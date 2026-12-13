import { useSearchParams } from "react-router-dom";

export function useUrlSection<T extends string>(defaultSection: T, sections: readonly T[]) {
  const [params, setParams] = useSearchParams();
  const selected = sections.find((section) => section === params.get("section")) ?? defaultSection;
  const setSection = (section: T) => {
    setParams((previous) => {
      const next = new URLSearchParams(previous);
      if (section === defaultSection) next.delete("section");
      else next.set("section", section);
      return next;
    });
  };
  return [selected, setSection] as const;
}
