"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import styles from "./AccessGateOverlay.module.scss";

type Props = {
  enabled: boolean;
};

const AccessGateOverlay = ({ enabled }: Props) => {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isCheckingStatus, setIsCheckingStatus] = useState(enabled);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUnlocked, setIsUnlocked] = useState(false);

  useEffect(() => {
    if (!enabled) {
      setIsCheckingStatus(false);
      setIsUnlocked(true);
      return;
    }

    let ignore = false;

    const loadStatus = async () => {
      try {
        const response = await fetch("/api/access_unlock", {
          method: "GET",
          cache: "no-store",
          credentials: "include",
        });

        if (!response.ok) return;
        const data = (await response.json()) as { unlocked?: boolean };
        if (!ignore) {
          setIsUnlocked(Boolean(data.unlocked));
        }
      } catch {
        if (!ignore) {
          setIsUnlocked(false);
        }
      } finally {
        if (!ignore) {
          setIsCheckingStatus(false);
        }
      }
    };

    void loadStatus();

    return () => {
      ignore = true;
    };
  }, [enabled]);

  const shouldShow = useMemo(() => enabled && (isCheckingStatus || !isUnlocked), [enabled, isCheckingStatus, isUnlocked]);

  if (!shouldShow) {
    return null;
  }

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isCheckingStatus) return;
    setError("");
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/access_unlock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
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
        <button type="submit" className={styles.button} disabled={isSubmitting || isCheckingStatus}>
          {isSubmitting || isCheckingStatus ? "Checking..." : "Enter"}
        </button>
        <p className={styles.error}>{error}</p>
      </form>
    </div>
  );
};

export default AccessGateOverlay;
