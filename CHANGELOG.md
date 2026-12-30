# Changelog (times in IST)
- 30 Dec 2026, 12:05: app, customers, 16 planted bugs, script, agent and pass mark committed before the test ran.
- 30 Dec 2026: script run on all 16: 7 right, 7 wrong, 2 no answer. Agent stopped after 4 bugs: 1 right, 3 wrong. **Failed the pass mark** (at most 2 wrong), so the other 12 could not change the result and were not run.
  - In all 3 wrong answers the true cause was two settings together and the agent named only one of them. In t04 it also looked at the wrong screen.
  - Bugs t05 to t16 have not been shown to the agent.
- 30 Dec 2026: agent reworked for Gemini's free tier and tuned on 8 practice bugs. Retest pass mark committed before the run.
- 30 Dec 2026: retest run once on 12 unseen bugs. Agent: 11 right, 0 wrong, 1 no answer. Script: 6 right, 5 wrong, 1 no answer. **Passed the pass mark.**
  - t16: the agent named the right setting but pointed to a different screen from the one the bug was planted in.
- 30 Dec 2026: 15 real public bugs added by a fresh helper. Agent now tries a second setting when one is needed but not enough, and drops a setting that is not needed. Pass mark for the real-bug test committed before the run.
- 30 Dec 2026, 14:57: real-bug test run once. Agent 11 right, 1 wrong, 3 no answer. Same AI without experiments: 8 right, 7 wrong. Script: 2 right, 12 wrong, 1 no answer. **Passed the pass mark, exactly on the margin** (3 more right was the minimum).
