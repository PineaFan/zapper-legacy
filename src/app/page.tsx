import ControlPanel from "./control.client";

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ webhook: string }>;
}) {
  // If there is a /?webhook= in the query, use that
  const defaultWebhook = (await searchParams).webhook || "";

  return (
    <div>
      <ControlPanel webhook={defaultWebhook} />
    </div>
  );
}
