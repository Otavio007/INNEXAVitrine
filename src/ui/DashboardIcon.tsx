import React from "react";
import Svg, { Path } from "react-native-svg";

const paths = {
  overview: "M3 10l9-7 9 7v10H3z M9 20v-6h6v6",
  products: "M5 8h14l2 13H3L5 8z M9 9V6a3 3 0 0 1 6 0v3",
  inventory: "M3 7l9-4 9 4v10l-9 4-9-4z M3 7l9 4 9-4 M12 11v10 M7.5 5l9 4",
  categories: "M3 5h7v6H3z M14 5h7v6h-7z M3 15h7v6H3z M14 15h7v6h-7z",
  reports: "M4 3v17h17 M8 16v-4 M13 16V8 M18 16V5",
  customers:
    "M16 21v-2a6 6 0 0 0-12 0v2 M14 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0 M17 10h6 M20 7v6",
  orders: "M6 3h12v18l-3-2-3 2-3-2-3 2z M9 8h6 M9 12h6",
  stores:
    "M3 9l2-5h14l2 5 M3 9v3a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0V9z M5 15v6h14v-6 M10 21v-4h4v4",
  team: "M15 20v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2 M12 7a3 3 0 1 1-6 0 3 3 0 0 1 6 0z M17 4a3 3 0 0 1 0 6 M21 20v-2a4 4 0 0 0-3-4",
  billing: "M3 6h18v13H3z M3 10h18 M7 15h4",
  account:
    "M20 21v-2a5 5 0 0 0-5-5H9a5 5 0 0 0-5 5v2 M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0z",
  support:
    "M20 12a8 8 0 0 1-8 8 9 9 0 0 1-4-.9L4 20l1-4.2A8 8 0 1 1 20 12z M8.5 12h.1 M12 12h.1 M15.5 12h.1",
  admin: "M12 3l8 3v5c0 5-3 8-8 10-5-2-8-5-8-10V6z M9 12l2 2 4-4",
};

export type DashboardTab = keyof typeof paths;

export function DashboardIcon({
  tab,
  color,
}: {
  tab: DashboardTab;
  color: string;
}) {
  return (
    <Svg width={18} height={18} viewBox="0 0 24 24" accessible={false}>
      <Path
        d={paths[tab]}
        fill="none"
        stroke={color}
        strokeWidth={1.7}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}
