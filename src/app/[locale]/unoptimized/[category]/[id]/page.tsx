import UnoptimizedProductClient from "./UnoptimizedProductClient";

type Props = {
  params: Promise<{ id: string }>;
};

export default async function UnoptimizedProductPage({ params }: Props) {
  const { id } = await params;
  return <UnoptimizedProductClient id={id} />;
}
