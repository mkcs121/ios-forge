import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import IOSForge from "./ios-forge";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <IOSForge />
  </StrictMode>
);