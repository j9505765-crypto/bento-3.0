# Bento 3.0 — Life Tracking & Personal Discipline

A fully functional, single-page life-tracking system. It turns daily goals and routines into a measurable point-based accountability system: you define targets with completion times, rewards and penalties, then track each day honestly.

## Features

- **Targets**: create, edit, pause, resume and delete life targets. Set scheduled time, category, reward points, penalty points, grace period, start date and repeat rule (daily, weekdays, weekends or selected weekdays).
- **Daily tracking**: list and timeline views grouped Morning / Afternoon / Evening / Night. Complete, undo, excuse, reopen and confirm-miss with a confirmation for every penalty.
- **Points engine**: an append-only ledger records every reward, penalty, adjustment and reversal. The balance is always computed from the full history, never stored.
- **Accountability**: penalties apply only after your confirmation by default. Optional automatic penalties after the grace period, and a per-target grace period.
- **History**: a calendar of daily net scores plus recent activity, filterable (all, completed, missed, rewards, penalties).
- **Analytics**: current and longest streaks, 7-day and 30-day completion rates, totals, a 14-day net-points chart and your most consistent / most frequently missed targets, calculated only from days you actually tracked.
- **Settings**: profile, default points, starting balance, negative-balance rule, grace period, automatic penalties, manual audit-logged balance adjustments, JSON backup export/import, CSV ledger export, demo reset and full data clear.
- **Reminders**: optional browser notifications while the app is open, 15 minutes before each target.

## Running

This is a static web app with no backend. All data lives in your browser's localStorage.

Serve it locally (recommended so external script paths load cleanly):

```
python3 -m http.server 8080
# then open http://localhost:8080
```

Or enable **GitHub Pages** (Settings → Pages → deploy from the `main` branch) for a permanent public link.

## Statuses

Each scheduled occurrence can be: **Pending**, **Completed**, **Missed**, **Excused** or **Paused**, plus Scheduled for future days.

## Privacy

No account, no server, no tracking. Export your data any time from Settings.
