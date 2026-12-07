import { createFileRoute } from "@tanstack/react-router";
import { Dashboard } from "@/components/stream/dashboard";
import { pageHead } from "@/lib/stream/model";
export const Route = createFileRoute("/")({
  head: () =>
    pageHead(
      "Panel de yosoyelcalabaza",
      "El espacio de control de yosoyelcalabaza: chat, comunidad y overlay para OBS.",
    ),
  component: Dashboard,
});
