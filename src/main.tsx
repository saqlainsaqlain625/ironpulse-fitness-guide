import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Toaster } from "@/components/ui/sonner";
import { App } from "./App";
import "./styles.css";

const rootEl = document.getElementById("root");

if (rootEl) {
  createRoot(rootEl).render(
    <StrictMode>
      <App />
      <Toaster theme="dark" position="top-center" richColors />
    </StrictMode>,
  );
}
