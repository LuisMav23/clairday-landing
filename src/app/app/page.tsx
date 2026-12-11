import type { Metadata } from "next";
import TodoApp from "../todo-app";

export const metadata: Metadata = {
  title: "Clairday in your browser",
};

export default function AppPage() {
  return <TodoApp />;
}
