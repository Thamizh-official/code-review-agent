const express = require('express');
const cors = require('cors');
const axios = require('axios');
const dotenv = require('dotenv');
const fs = require('fs');
const path = require('path');

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Enable CORS & JSON Parsing
app.use(cors());
app.use(express.json());

// Serve Static Frontend Files
app.use(express.static(path.join(__dirname, 'public')));

// Pre-defined Mock Reviews for Demo Mode
const MOCK_REVIEWS = {
  'demo_buggy.py': {
    filename: 'demo_buggy.py',
    language: 'python',
    healthScore: 68,
    metrics: { critical: 2, warning: 3, info: 0 },
    issues: [
      {
        line: 11,
        endLine: 19,
        severity: 'critical',
        title: 'SQL Injection Vulnerability',
        description: 'Direct string concatenation of username parameter into SQL query allows SQL Injection. An attacker can input query control characters (e.g., "\' OR \'1\'=\'1") to bypass authentication or execute arbitrary database commands.',
        reasoning: 'Concatenating user inputs directly into query strings bypasses the SQL driver\'s parameterization phase. SQL engines will execute arbitrary commands injected via input fields.',
        originalCode: '    conn = sqlite3.connect(\'users.db\')\n    cursor = conn.cursor()\n    query = "SELECT * FROM users WHERE username = \'" + username + "\'"\n    cursor.execute(query)',
        suggestedCode: '    # Use parameterized query to prevent SQL Injection\n    conn = sqlite3.connect(\'users.db\')\n    cursor = conn.cursor()\n    query = "SELECT * FROM users WHERE username = ?"\n    cursor.execute(query, (username,))'
      },
      {
        line: 11,
        endLine: 19,
        severity: 'warning',
        title: 'Database Connection Resource Leak',
        description: 'Database connection and cursor are opened but never closed, leading to resource leakage. Connection handles will remain active in the system, potentially exhausting database connection pools.',
        reasoning: 'Every connection opened should be closed, ideally in a finally block or by using Python\'s context managers (with statements) which guarantee cleanup even if exceptions occur.',
        originalCode: 'def get_user_data(username):\n    # BUG: SQL Injection vulnerability - direct string concatenation\n    conn = sqlite3.connect(\'users.db\')\n    cursor = conn.cursor()\n    query = "SELECT * FROM users WHERE username = \'" + username + "\'"\n    cursor.execute(query)\n    \n    # BUG: Resource Leak - Connection and cursor are never closed\n    return cursor.fetchall()',
        suggestedCode: 'def get_user_data(username):\n    # Using context manager to automatically close connection\n    with sqlite3.connect(\'users.db\') as conn:\n        cursor = conn.cursor()\n        query = "SELECT * FROM users WHERE username = ?"\n        cursor.execute(query, (username,))\n        return cursor.fetchall()'
      },
      {
        line: 21,
        endLine: 25,
        severity: 'critical',
        title: 'Insecure Hashing Algorithm (MD5)',
        description: 'Using MD5 algorithm for hashing passwords is insecure. MD5 is collision-prone and highly vulnerable to rainbow table attacks and fast brute-forcing.',
        reasoning: 'MD5 was cryptographically broken years ago. For password storage, strong key-derivation functions like bcrypt, Argon2, or PBKDF2 must be used to ensure pre-image resistance and slow down brute-force attacks.',
        originalCode: 'def hash_password(password):\n    # BUG: Vulnerability - Using weak MD5 algorithm for hashing password\n    m = hashlib.md5()\n    m.update(password.encode(\'utf-8\'))\n    return m.hexdigest()',
        suggestedCode: 'import bcrypt\n\ndef hash_password(password):\n    # Use bcrypt to hash passwords with salt\n    salt = bcrypt.gensalt()\n    hashed = bcrypt.hashpw(password.encode(\'utf-8\'), salt)\n    return hashed.decode(\'utf-8\')'
      },
      {
        line: 27,
        endLine: 30,
        severity: 'warning',
        title: 'Unhandled Division by Zero Risk',
        description: 'The calculation of ratio will raise a ZeroDivisionError if the count is 0. This will crash the program execution.',
        reasoning: 'Mathematical divisions must protect against division-by-zero errors. Python throws a runtime error ZeroDivisionError when a number is divided by zero, interrupting execution.',
        originalCode: 'def calculate_ratio(total, count):\n    # BUG: Logical Bug - Division by zero error is unhandled\n    ratio = total / count\n    return ratio',
        suggestedCode: 'def calculate_ratio(total, count):\n    if count == 0:\n        return 0.0  # Safe fallback or raise custom ValueError\n    ratio = total / count\n    return ratio'
      },
      {
        line: 32,
        endLine: 38,
        severity: 'warning',
        title: 'File Descriptor Resource Leak',
        description: 'The file is opened using open() but if an exception occurs during reading, execution will exit before f.close() is called, leaking the file descriptor.',
        reasoning: 'Using raw open/close syntax is error-prone. The standard pythonic approach is using a "with" statement, which automatically closes the file even if exceptions are raised during processing.',
        originalCode: 'def process_file(filepath):\n    # BUG: Resource Leak - File opened without \'with\' statement and might throw exception, leaving file handle open\n    f = open(filepath, \'r\')\n    data = f.read()\n    # do something with data\n    f.close()\n    return data',
        suggestedCode: 'def process_file(filepath):\n    # Using context manager for safe file operations\n    with open(filepath, \'r\') as f:\n        data = f.read()\n        # do something with data\n        return data'
      }
    ]
  },
  'DemoBuggy.java': {
    filename: 'DemoBuggy.java',
    language: 'java',
    healthScore: 59,
    metrics: { critical: 3, warning: 2, info: 0 },
    issues: [
      {
        line: 14,
        endLine: 14,
        severity: 'critical',
        title: 'Hardcoded API Credential Leak',
        description: 'Hardcoded API key or credential exposed in class definition. This can easily leak into version control systems (like Git) and lead to security compromises.',
        reasoning: 'Credentials and secrets must never be committed to source code. Instead, they should be loaded from environment variables, secure configuration files, or external secret managers.',
        originalCode: '    private static final String API_KEY = "AIzaSyD-fakeKeyReviewAgent1234567";',
        suggestedCode: '    // Load API Key from secure environment variable\n    private static final String API_KEY = System.getenv("GEMINI_API_KEY");'
      },
      {
        line: 17,
        endLine: 22,
        severity: 'warning',
        title: 'Thread Safety Issue with SimpleDateFormat',
        description: 'SimpleDateFormat is not thread-safe. Creating it as a static variable and calling format() concurrently from multiple threads can cause corrupted date formatting or runtime exceptions.',
        reasoning: 'The internal state of SimpleDateFormat is modified during operations. Safe alternatives are DateTimeFormatter (Java 8+) or creating instances per thread/using ThreadLocal.',
        originalCode: '    private static final SimpleDateFormat DATE_FORMAT = new SimpleDateFormat("yyyy-MM-dd");\n\n    public String formatCurrentDate() {\n        return DATE_FORMAT.format(new Date());\n    }',
        suggestedCode: '    import java.time.LocalDate;\n    import java.time.format.DateTimeFormatter;\n\n    // DateTimeFormatter is thread-safe and immutable\n    private static final DateTimeFormatter DATE_FORMAT = DateTimeFormatter.ofPattern("yyyy-MM-dd");\n\n    public String formatCurrentDate() {\n        return LocalDate.now().format(DATE_FORMAT);\n    }'
      },
      {
        line: 24,
        endLine: 43,
        severity: 'warning',
        title: 'Nested Resource Leak and Boilerplate Cleanup',
        description: 'Resource leak and poor error handling in reader stream. If reader fails to initialize, it leaks. Also, using try-catch-finally for closing reader is complex and error-prone.',
        reasoning: 'Try-with-resources (introduced in Java 7) ensures that each resource is closed at the end of the statement, solving nested try-catch boilerplate and securing against leaks.',
        originalCode: '    public void readConfigFile(String filename) {\n        BufferedReader reader = null;\n        try {\n            // BUG: Resource Leak - If reader initialization fails or exception occurs, resource leaks\n            // Also, should use try-with-resources.\n            reader = new BufferedReader(new FileReader(filename));\n            String line;\n            while ((line = reader.readLine()) != null) {\n                System.out.println(line);\n            }\n        } catch (IOException e) {\n            e.printStackTrace();\n        } finally {\n            // BUG: Potential NullPointerException if reader is null, and closing reader itself can throw an exception\n            try {\n                reader.close();\n            } catch (Exception e) {\n                // Suppressed\n            }\n        }\n    }',
        suggestedCode: '    public void readConfigFile(String filename) {\n        // Use try-with-resources to guarantee safe closing\n        try (BufferedReader reader = new BufferedReader(new FileReader(filename))) {\n            String line;\n            while ((line = reader.readLine()) != null) {\n                System.out.println(line);\n            }\n        } catch (IOException e) {\n            e.printStackTrace();\n        }\n    }'
      },
      {
        line: 45,
        endLine: 51,
        severity: 'critical',
        title: 'Potential NullPointerException in Parameter Comparison',
        description: 'Calling equals() directly on input parameter userId without checking if it is null will throw a NullPointerException if the caller passes null.',
        reasoning: 'Object methods should not be invoked on unvalidated inputs. Comparing a constant string literal "ADMIN" to userId using "ADMIN".equals(userId) prevents NullPointerException even if userId is null.',
        originalCode: '    public boolean checkUserAccess(String userId) {\n        // BUG: Potential NullPointerException - calling equals() on a potentially null variable userId or using input without null check\n        if (userId.equals("ADMIN")) {\n            return true;\n        }\n        return false;\n    }',
        suggestedCode: '    public boolean checkUserAccess(String userId) {\n        // Reverse the comparison order to handle null safely\n        return "ADMIN".equals(userId);\n    }'
      },
      {
        line: 53,
        endLine: 71,
        severity: 'critical',
        title: 'Hardcoded Database Credentials & Connection Leak',
        description: 'Hardcoded database credentials ("root" / "password123") and JDBC connection resource leaks. Connection, Statement, and ResultSet are not closed.',
        reasoning: 'Database connections, statements, and result sets consume significant system resources. Failing to close them will rapidly exhaust the database connection pool, freezing the application. Use try-with-resources to automatically close connections.',
        originalCode: '    public void fetchDatabaseVersion() {\n        try {\n            // BUG: Hardcoded credentials in DB connection\n            Connection conn = DriverManager.getConnection("jdbc:mysql://localhost:3306/mydb", "root", "password123");\n            Statement stmt = conn.createStatement();\n            \n            // BUG: SQL Injection vulnerability via parameter concatenation in queries\n            String query = "SELECT version FROM sys_config WHERE status = \'active\'";\n            ResultSet rs = stmt.executeQuery(query);\n            \n            if (rs.next()) {\n                System.out.println("DB Version: " + rs.getString(1));\n            }\n            \n            // BUG: Resource Leak - Connection, statement, and result set are never closed in finally block\n        } catch (Exception e) {\n            e.printStackTrace();\n        }\n    }',
        suggestedCode: '    public void fetchDatabaseVersion() {\n        String url = System.getenv("DB_URL");\n        String user = System.getenv("DB_USER");\n        String pass = System.getenv("DB_PASSWORD");\n        String query = "SELECT version FROM sys_config WHERE status = \'active\'";\n        \n        // Using try-with-resources to close Connection, Statement, and ResultSet\n        try (\n            Connection conn = DriverManager.getConnection(url, user, pass);\n            Statement stmt = conn.createStatement();\n            ResultSet rs = stmt.executeQuery(query)\n        ) {\n            if (rs.next()) {\n                System.out.println("DB Version: " + rs.getString(1));\n            }\n        } catch (Exception e) {\n            e.printStackTrace();\n        }\n    }'
      }
    ]
  }
};

// Local files mock reader helper
function getDemoFileContent(fileName) {
  try {
    const filePath = path.join(__dirname, 'demo_files', fileName);
    if (fs.existsSync(filePath)) {
      return fs.readFileSync(filePath, 'utf-8');
    }
  } catch (e) {
    console.error("Error reading demo file:", e);
  }
  return '';
}

// Function to call Gemini API using raw API requests to handle SDK differences or custom keys dynamically
async function callGeminiForReview(code, language, apiKey) {
  const model = "gemini-1.5-flash";
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

  const prompt = `You are a Senior Software Engineer and security auditor agent. 
Analyze the following ${language} code block for:
1. Syntax errors, syntax bugs, and runtime crashes.
2. Resource leaks (files, databases, stream handles left open).
3. Security vulnerabilities (SQL Injection, XSS, hardcoded secrets, weak crypto).
4. Logical bugs and wrong calculation results.
5. Thread safety concerns.
6. Design smells or structural improvements.

Your response MUST be a JSON object matching this schema EXACTLY. Do NOT include markdown backticks around the JSON string.
{
  "healthScore": 85, // Integer from 0 to 100, where 100 is flawless code and 0 is completely broken
  "metrics": {
    "critical": 1, // number of critical security/crash issues
    "warning": 2,  // number of resource leaks, thread safety or performance issues
    "info": 1      // number of simple refactoring or style comments
  },
  "issues": [
    {
      "line": 15, // Integer. The line number where the issue starts in the provided code (1-indexed)
      "endLine": 18, // Integer. The line number where the issue ends in the provided code
      "severity": "critical", // Must be "critical", "warning", or "info"
      "title": "Short descriptive title of the issue",
      "description": "Deep analysis of the problem, its impact, and the negative consequences.",
      "reasoning": "Underlying computer science explanation of why this happens.",
      "originalCode": "exact block of buggy code from the source",
      "suggestedCode": "clean replacement code snippet that resolves the issue"
    }
  ]
}

Here is the code to review:
\`\`\`${language}
${code}
\`\`\`
`;

  try {
    const response = await axios.post(url, {
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        responseMimeType: "application/json",
        temperature: 0.2
      }
    }, {
      headers: { 'Content-Type': 'application/json' }
    });

    const resultText = response.data.candidates[0].content.parts[0].text;
    return JSON.parse(resultText.trim());
  } catch (error) {
    console.error("Gemini API call failed:", error.response ? error.response.data : error.message);
    throw new Error(error.response?.data?.error?.message || error.message);
  }
}

// REST Endpoint: Paste Code Scanner
app.post('/api/review-code', async (req, res) => {
  const { code, language, filename, apiKey } = req.body;
  
  if (!code) {
    return res.status(400).json({ error: 'Code content is required.' });
  }

  const activeApiKey = apiKey || process.env.GEMINI_API_KEY;
  const isDemoFile = filename === 'demo_buggy.py' || filename === 'DemoBuggy.java';

  // If Demo Mode is explicitly selected, or if we are requesting demo files and don't have an API key
  if (isDemoFile && (!activeApiKey || req.body.demoMode)) {
    const mock = MOCK_REVIEWS[filename];
    if (mock) {
      // Simulate real-time agent workflow on the frontend by sending files
      return res.json({
        ...mock,
        code: getDemoFileContent(filename),
        mode: 'demo'
      });
    }
  }

  // If no API key is available
  if (!activeApiKey) {
    return res.status(401).json({
      error: 'Gemini API Key is missing. Please provide it in Settings or run in Demo Mode.',
      hasDemo: true
    });
  }

  try {
    // Run live review using Gemini
    const reviewResult = await callGeminiForReview(code, language || 'python', activeApiKey);
    return res.json({
      filename: filename || 'pasted_code.tmp',
      language: language || 'python',
      code: code,
      healthScore: reviewResult.healthScore || 80,
      metrics: reviewResult.metrics || { critical: 0, warning: 0, info: 0 },
      issues: reviewResult.issues || [],
      mode: 'live'
    });
  } catch (err) {
    return res.status(500).json({
      error: `Failed to review code using LLM: ${err.message}. Check your API Key and connection.`
    });
  }
});

// Helper to recursively fetch files from GitHub API
async function fetchGithubRepoFiles(owner, repo, dirPath = '', token = null) {
  const url = `https://api.github.com/repos/${owner}/${repo}/contents/${dirPath}`;
  const headers = {};
  if (token) {
    headers['Authorization'] = `token ${token}`;
  }
  headers['User-Agent'] = 'NodeJS-Code-Review-Agent';

  try {
    const response = await axios.get(url, { headers });
    let files = [];

    for (const item of response.data) {
      if (item.type === 'file') {
        const ext = path.extname(item.name).toLowerCase();
        // Support common programming languages
        if (['.py', '.java', '.js', '.ts', '.go', '.cpp', '.c', '.cs', '.pyw', '.mjs'].includes(ext)) {
          files.push({
            name: item.name,
            path: item.path,
            download_url: item.download_url
          });
        }
      } else if (item.type === 'dir' && !['node_modules', '.git', 'dist', 'build', 'target', '.agents', '.gemini'].includes(item.name)) {
        const subFiles = await fetchGithubRepoFiles(owner, repo, item.path, token);
        files = files.concat(subFiles);
      }
    }
    return files;
  } catch (error) {
    if (error.response && error.response.status === 403 && !token) {
      throw new Error('GitHub API rate limit exceeded. Please provide a GitHub Token in Settings.');
    }
    throw new Error(`GitHub fetch failed: ${error.message}`);
  }
}

// REST Endpoint: Repository Scanner
app.post('/api/review-repo', async (req, res) => {
  const { repoUrl, apiKey, gitHubToken, demoMode } = req.body;

  if (!repoUrl) {
    return res.status(400).json({ error: 'GitHub repository URL is required.' });
  }

  // Parse GitHub URL
  const match = repoUrl.match(/github\.com\/([^/]+)\/([^/]+)/);
  if (!match) {
    return res.status(400).json({ error: 'Invalid GitHub URL. Must be in the format: https://github.com/owner/repo' });
  }

  const owner = match[1];
  let repo = match[2];
  if (repo.endsWith('.git')) {
    repo = repo.slice(0, -4);
  }

  const activeApiKey = apiKey || process.env.GEMINI_API_KEY;

  // Handle Demo Mode for repository scan
  if (demoMode || repoUrl.includes('mock-demo-repo') || repoUrl.includes('example-buggy')) {
    // Generate simulated repo results containing the buggy files
    return res.json({
      repoName: `${owner}/${repo}`,
      healthScore: 63,
      metrics: { critical: 5, warning: 5, info: 0 },
      files: [
        {
          path: 'src/main/java/DemoBuggy.java',
          name: 'DemoBuggy.java',
          language: 'java',
          code: getDemoFileContent('DemoBuggy.java'),
          issues: MOCK_REVIEWS['DemoBuggy.java'].issues
        },
        {
          path: 'scripts/demo_buggy.py',
          name: 'demo_buggy.py',
          language: 'python',
          code: getDemoFileContent('demo_buggy.py'),
          issues: MOCK_REVIEWS['demo_buggy.py'].issues
        }
      ],
      mode: 'demo'
    });
  }

  // If no API key is set for live analysis
  if (!activeApiKey) {
    return res.status(401).json({
      error: 'Gemini API Key is missing. Please provide it in Settings or run in Demo Mode.',
      hasDemo: true
    });
  }

  try {
    // Fetch repo structure
    const files = await fetchGithubRepoFiles(owner, repo, '', gitHubToken);
    if (files.length === 0) {
      return res.status(404).json({ error: 'No scan-worthy code files (.py, .java, .js, .ts, etc.) found in the repository.' });
    }

    // Limit files to review (to avoid API spam / rate limit in demo)
    const filesToReview = files.slice(0, 4); // Limit to top 4 code files
    const reviewedFiles = [];
    let totalCritical = 0;
    let totalWarning = 0;
    let totalInfo = 0;
    let scoreSum = 0;

    for (const file of filesToReview) {
      try {
        // Fetch raw file contents
        const contentRes = await axios.get(file.download_url);
        const codeText = typeof contentRes.data === 'string' ? contentRes.data : JSON.stringify(contentRes.data);
        const ext = path.extname(file.name).slice(1);
        const langMap = { 'py': 'python', 'java': 'java', 'js': 'javascript', 'ts': 'typescript', 'go': 'go', 'cpp': 'cpp', 'c': 'c', 'cs': 'csharp' };
        const lang = langMap[ext] || 'python';

        // Call Gemini
        const result = await callGeminiForReview(codeText, lang, activeApiKey);
        
        totalCritical += result.metrics?.critical || 0;
        totalWarning += result.metrics?.warning || 0;
        totalInfo += result.metrics?.info || 0;
        scoreSum += result.healthScore || 80;

        reviewedFiles.push({
          path: file.path,
          name: file.name,
          language: lang,
          code: codeText,
          issues: result.issues || []
        });
      } catch (fileErr) {
        console.error(`Skipping review for file ${file.path} due to error:`, fileErr.message);
      }
    }

    if (reviewedFiles.length === 0) {
      return res.status(500).json({ error: 'Failed to analyze any files in the repository due to review issues.' });
    }

    const avgHealthScore = Math.round(scoreSum / reviewedFiles.length);

    return res.json({
      repoName: `${owner}/${repo}`,
      healthScore: avgHealthScore,
      metrics: { critical: totalCritical, warning: totalWarning, info: totalInfo },
      files: reviewedFiles,
      mode: 'live'
    });

  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// Start Server
app.listen(PORT, () => {
  console.log(`Code Review Agent Server running on http://localhost:${PORT}`);
});
