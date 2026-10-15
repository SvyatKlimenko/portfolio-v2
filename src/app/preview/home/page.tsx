import HomePreview from "./preview";
export const metadata = {
  title: "Homepage preview",
  robots: { index: false, follow: false },
};
export default function Page() {
  return <HomePreview />;
}
