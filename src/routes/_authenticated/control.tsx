import { createFileRoute } from "@tanstack/react-router";
import { Dashboard } from "@/components/stream/dashboard";
import { pageHead } from "@/lib/stream/model";
export const Route = createFileRoute("/_authenticated/control")({
  head: () =>
    pageHead(
      "Control privado",
      "Ajustes privados del chat, perfil y comunidad de yosoyelcalabaza.",
    ),
  component: Dashboard,
});
