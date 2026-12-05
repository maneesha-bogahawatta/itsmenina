import { Suspense } from "react";
import { InfoView } from "./InfoView";

export default function InfoPage() {
  return (
    <Suspense fallback={<div className="mx-auto h-96 max-w-2xl animate-pulse px-6 pt-14"><div className="h-12 w-1/2 rounded bg-linen" /></div>}>
      <InfoView />
    </Suspense>
  );
}
