import React from "react";
import { useLoaderData } from "expo-router";
import { BrandAreaProvider } from "../ui/theme";
import LandingSite from "../ui/LandingSite";
import { publicPlans } from "../lib/plans";
export async function loader() {
  try {
    return { plans: await publicPlans(), plansUnavailable: false };
  } catch {
    return { plans: [], plansUnavailable: true };
  }
}
export default function Landing() {
  const data = useLoaderData<typeof loader>();
  return (
    <BrandAreaProvider value="landing">
      <LandingSite {...data} />
    </BrandAreaProvider>
  );
}
