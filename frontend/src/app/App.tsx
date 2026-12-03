import React from "react";
import { BrowserRouter } from "react-router-dom";
import { ThemeProvider } from "../config/theme";
import { AppRoutes } from "../routes/AppRoutes";
import { MockDataProvider } from "../test/mockStore";
import { ErrorBoundary } from "./ErrorBoundary";

export const App: React.FC = () => (
  <ErrorBoundary>
    <ThemeProvider>
      <MockDataProvider>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </MockDataProvider>
    </ThemeProvider>
  </ErrorBoundary>
);

export default App;
