// A template (unlike a layout) remounts on every navigation, so the fade-in replays.
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="page-in">{children}</div>;
}
