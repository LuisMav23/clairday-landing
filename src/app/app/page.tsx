import type { Metadata } from "next";
import TodoApp from "./desktop";

export const metadata: Metadata = {
  title: "Clairday Playground · MaybeOS",
};

export default function AppPage() {
  return <TodoApp />;
}
