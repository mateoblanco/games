"use client";

import { FormEvent, useMemo, useState } from "react";
import { ACCESS_GATE_COOKIE_NAME } from "@/lib/auth/accessGate";
import styles from "./AccessGateOverlay.module.scss";

type Props = {
  enabled: boolean;
};

const getHasAccessCookie = () => {
  if (typeof document === "undefined") return false;
  return document.cookie.split("; ").some((cookie) => cookie.startsWith(`${ACCESS_GATE_COOKIE_NAME}=1`));
};

const AccessGateOverlay = ({ enabled }: Props) => {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUnlocked, setIsUnlocked] = useState(() => getHasAccessCookie());

  const shouldShow = useMemo(() => enabled && !isUnlocked, [enabled, isUnlocked]);

  if (!shouldShow) {
    return null;
  }

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/access_unlock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });

      if (!response.ok) {
        setError("Invalid password");
        return;
      }

      setIsUnlocked(true);
    } catch {
      setError("Could not validate password");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className={styles.overlay}>
      <form className={styles.card} onSubmit={onSubmit}>
        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          className={styles.input}
          autoFocus
          required
        />
        <button type="submit" className={styles.button} disabled={isSubmitting}>
          {isSubmitting ? "Checking..." : "Enter"}
        </button>
        <p className={styles.error}>{error}</p>
      </form>
    </div>
  );
};

export default AccessGateOverlay;
