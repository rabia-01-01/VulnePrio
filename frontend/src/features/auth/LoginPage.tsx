import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Badge, Button } from "../../components";
import { useMockData } from "../../test/mockStore";

export const LoginPage: React.FC = () => {
  const { demoUserEmail, setDemoUserEmail } = useMockData();
  const [email, setEmail] = useState(demoUserEmail);
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !email.includes("@")) {
      setError("Enter a valid demo email address.");
      return;
    }
    setDemoUserEmail(email.trim());
    setPassword("");
    navigate("/overview");
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold text-ink">Sign in to VulnPrio</h1>
        <Badge tone="medium">Demo Mode</Badge>
      </div>
      <p className="text-xs text-muted">
        Local mock-data walkthrough. Real JWT authentication connects in Phase 12.
      </p>
      <div>
        <label htmlFor="login-email" className="block text-xs font-medium text-muted">
          Email
        </label>
        <input
          id="login-email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="mt-1 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm"
        />
      </div>
      <div>
        <label htmlFor="login-password" className="block text-xs font-medium text-muted">
          Password (not transmitted in demo mode)
        </label>
        <input
          id="login-password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Any demo password"
          className="mt-1 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm"
        />
      </div>
      {error && <p className="text-xs text-severity-critical">{error}</p>}
      <Button type="submit" className="w-full">
        Enter Demo Workspace
      </Button>
    </form>
  );
};
