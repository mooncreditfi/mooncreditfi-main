import { createFileRoute } from "@tanstack/react-router";
import { PoolsContent } from "@/components/workspace";
import { pageMetadata } from "@/lib/page-metadata";
export const Route = createFileRoute("/pools")({
  head: () =>
    pageMetadata(
      "Pool Activity and Operations",
      "Monitor Mudarabah funding, review investor positions, and manage entrepreneur proposals on Solana Devnet.",
    ),
  component: PoolsContent,
});
