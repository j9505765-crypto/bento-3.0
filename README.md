# Bento 3.0

A tiny life-tracking points game. Set daily targets, click done when you do them, and let the points account keep score.

- Each target has a **reward** (points for doing it) and a **penalty** (points deducted when missed).
- Tap **Done** to bank the reward, **Missed** to take the penalty.
- Everything is stored locally in your browser. No account, no server.

## Run it

Open `index.html` in any browser, or serve it:

```bash
python3 -m http.server 8000
```

Then visit http://localhost:8000.

## Roadmap

Bento 3.0 is the first prototype of a bigger personal system. Ideas ahead:

- Automatic end-of-day settle (missed targets penalize themselves)
- Streaks and weekly summaries
- Cloud sync across devices
- Time-based targets with reminders
