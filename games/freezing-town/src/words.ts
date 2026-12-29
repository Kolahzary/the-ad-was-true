// What the card says in the morning.
export const many = (n: number, one: string, more: string) => `${n} ${n === 1 ? one : more}`;
/** Who made it, who did not, and whom only the sun has saved. */
export const morning = (saved: number, lost: number, ice: number) =>
  (lost ? `${many(saved, "person", "people")} made it. ${lost} did not.` : `All ${saved} made it to the morning.`) +
  (!ice
    ? ""
    : ice === saved
      ? " But they were solid ice, and the sun came just in time."
      : ` But ${many(ice, "of them was", "of them were")} solid ice, and the sun came just in time.`);
