import { useEffect } from "react";
import { router } from "expo-router";

export default function ComposeTab() {
  useEffect(() => {
    router.replace("/compose");
  }, []);
  return null;
}
