# Security Hardening

## Endpoint Matrix

| Path | Auth | Cost | Data | Risk | Notes |
| --- | --- | --- | --- | --- | --- |
| `/api/daily_status` | public | low | daily availability state | low | IP rate limited |
| `/api/user_profile` | authenticated | low | profile stats + plan limits | low | user/IP rate limited |
| `/api/daily_trivia` | guest or user | high | session bootstrap | high | actor/IP rate limited, daily generation gate |
| `/api/daily_crossword` | guest or user | high | session bootstrap | high | actor/IP rate limited, daily generation gate |
| `/api/daily_mini_crossword` | guest or user | high | session bootstrap | high | actor/IP rate limited, daily generation gate |
| `/api/themed_trivia` | authenticated | high | generated session bootstrap | high | user/IP rate limited |
| `/api/themed_crossword` | authenticated | high | generated session bootstrap | high | user/IP rate limited |
| `/api/trivia_session_state` | guest or user | moderate | session state | medium | actor/IP rate limited |
| session mutation routes | guest or user | moderate | session mutations only | medium | actor/IP rate limited plus per-session limits |

## Operational Defaults

- `TRUST_PROXY_HEADERS=true` only when the deployment proxy is trusted to set `x-forwarded-for`.
- Without a trusted proxy, public API rate limiting intentionally falls back to actor/user identifiers only.
- When `TRUST_PROXY_HEADERS=true`, rate limiting reads the first IP from `x-forwarded-for` and falls back to `x-real-ip`.
- `DISABLE_API_RATE_LIMIT=true` disables the central API limiter outside emergency debugging only.
- `DISABLE_DAILY_GENERATION_GATE=true` disables the daily single-flight generation gate outside emergency debugging only.

## Perimeter Recommendations

- Apply CDN/WAF rate limiting in front of `/api/*`.
- Alert on bursts of `401`, `404`, `409`, and `429` by path and IP.
- Treat new API routes as non-public until they are explicitly classified and rate limited.
