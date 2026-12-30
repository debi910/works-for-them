# Changelog (times in IST)
- 30 Dec 2026, 12:05: app, customers, 16 planted bugs, script, agent and pass mark committed before the test ran.
- 30 Dec 2026: script run on all 16: 7 right, 7 wrong, 2 no answer. Agent stopped after 4 bugs: 1 right, 3 wrong. **Failed the pass mark** (at most 2 wrong), so the other 12 could not change the result and were not run.
  - In all 3 wrong answers the true cause was two settings together and the agent named only one of them. In t04 it also looked at the wrong screen.
  - Bugs t05 to t16 have not been shown to the agent.
- 30 Dec 2026: agent reworked for Gemini's free tier and tuned on 8 practice bugs. Retest pass mark committed before the run.
