import { PageFrame } from "@/components/site-layout";

export default function Loading() {
  return (
    <PageFrame>
      <h1 className="text-4xl sm:text-5xl">Reading your training log</h1>
      <p className="mt-4 max-w-2xl text-lg" role="status">
        A long history can take around 20 seconds.
      </p>
    </PageFrame>
  );
}
