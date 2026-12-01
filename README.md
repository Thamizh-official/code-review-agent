# Autonomous LLM Code Review Agent

![Node.js](https://img.shields.io/badge/Node.js-Express%204.19-339933?logo=node.js&logoColor=white)
![LLM](https://img.shields.io/badge/LLM-Gemini%201.5%20Flash-4285F4?logo=google&logoColor=white)
![GitHub](https://img.shields.io/badge/Integration-GitHub%20Contents%20API-181717?logo=github)
![Port](https://img.shields.io/badge/Port-3000-8b5cf6)

An automated static & LLM-powered **Code Review Agent** that audits pasted code snippets or live **GitHub repositories** for security vulnerabilities, resource leaks, thread-safety bugs, and runtime crashes—complete with a simulated multi-agent pipeline log, health score gauge, and side-by-side code fixes.

---

## What It Does

- **Dual Inspection Modes**
  - **GitHub Repository Scanner (`POST /api/review-repo`)**: Recursively crawls a GitHub repo via the GitHub Contents API (ignoring `node_modules`, `.git`, `dist`, `build`, `target`) for `.py`, `.java`, `.js`, `.ts`, `.go`, `.cpp`, `.c`, `.cs`, `.pyw`, and `.mjs` files (capped at 4 files per scan to avoid rate limits) and aggregates file-level reviews.
  - **Paste Code Scanner (`POST /api/review-code`)**: Directly analyze Python, Java, or JavaScript snippets pasted into the workspace.
- **Structured Audit Output (`gemini-1.5-flash`)**  
  Returns a JSON assessment containing:
  - **Code Health Score (`0–100`)** rendered on an interactive gauge
  - **Severity Metrics**: `critical`, `warning`, and `info` counts
  - **Actionable Issues**: Line ranges, deep problem analysis, underlying CS reasoning, original buggy code, and drop-in `suggestedCode` diffs
- **Offline Demo Mode (No API Key Needed)**  
  Includes built-in mock audits for **`demo_files/demo_buggy.py`** (SQL injection, MD5 password hashing, division by zero, unclosed DB/file handles) and **`demo_files/DemoBuggy.java`** (hardcoded credentials, non-thread-safe `SimpleDateFormat`, potential NPE, unclosed JDBC resources).
- **Simulated Pipeline Console**  
  Displays live step-by-step agent execution logs in a terminal-styled panel during scans.

---

## Tech Stack

- **Backend**: Node.js, Express (`^4.19.2`), Axios (`^1.7.2`), CORS (`^2.8.5`), Dotenv (`^16.4.5`)
- **AI Endpoint**: Google Generative Language REST API (`gemini-1.5-flash` with JSON response mode)
- **Frontend**: Vanilla HTML5, CSS3, JavaScript (`public/`)

---

## Folder Structure

```text
code-review-agent/
├── server.js                # Express API server, GitHub crawler, Gemini caller & mock reviews
├── demo_files/
│   ├── demo_buggy.py        # Sample buggy Python file for Demo Mode
│   └── DemoBuggy.java       # Sample buggy Java file for Demo Mode
├── public/
│   ├── index.html           # Sidebar settings, Repo/Paste tabs, Agent Console & Results UI
│   ├── app.js               # Workspace state, API calls, diff rendering & localStorage settings
│   └── style.css            # Dark IDE-inspired dashboard styling
├── run.bat                  # Windows launcher (PORT=3000)
├── run_app.bat              # Wrapper calling RUN_ON_ANY_PC.bat
├── RUN_ON_ANY_PC.bat        # Portable Windows launcher
└── package.json             # Dependencies & npm scripts
```

---

## Environment & Settings

Create an optional `.env` file in the project root (or enter keys directly in the UI **Settings** sidebar, which saves them in `localStorage`):

```env
PORT=3000
GEMINI_API_KEY=your_gemini_api_key_here
```

- **GitHub Token *(optional)***: Can be supplied in the UI Settings sidebar to scan private repositories or raise GitHub API rate limits.
- Leave `GEMINI_API_KEY` empty to explore **Buggy Python Demo**, **Buggy Java Demo**, or `mock-demo-repo` scans offline.

---

## Getting Started

```bash
npm install
npm start
```

Or on Windows, double-click **`run.bat`**.

Open **`http://localhost:3000`** in your browser.
