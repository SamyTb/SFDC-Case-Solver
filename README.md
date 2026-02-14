# ⚡ Case Solver - AI Assistant for Salesforce Service Cloud

An AI-powered Lightning Web Component that integrates Claude AI with Salesforce Cases through Model Context Protocol (MCP). Case Solver enables support agents to interact with cases, execute workflows, and access external systems through natural language conversation.

![Salesforce](https://img.shields.io/badge/Salesforce-Service%20Cloud-00a1e0?style=flat-square&logo=salesforce)
![Claude AI](https://img.shields.io/badge/Claude-Sonnet%204-7c3aed?style=flat-square)
![MCP](https://img.shields.io/badge/MCP-Enabled-10b981?style=flat-square)

## 📋 Table of Contents

- [Overview](#overview)
- [Features](#features)
- [Prerequisites](#prerequisites)
- [Installation](#installation)
- [Configuration](#configuration)
  - [Claude API Setup](#step-1-configure-claude-api-named-credential)
  - [Remote Sites](#step-2-configure-remote-site-settings)
  - [MCP Servers](#step-3-configure-mcp-servers)
  - [Page Layout](#step-4-add-component-to-case-page)
- [Project Structure](#project-structure)
- [Usage](#usage)
- [Troubleshooting](#troubleshooting)
- [Technical Details](#technical-details)

---

## 🎯 Overview

Case Solver is a Salesforce Lightning Web Component that embeds an AI assistant directly into Case pages. It uses Claude AI to understand natural language requests and executes actions across multiple systems via Model Context Protocol (MCP).

**Key Capabilities:**
- Natural language interface for case management
- Automatic case analysis and summarization
- Integration with external systems via MCP
- Real-time execution of workflows
- Context-aware responses based on case data

---

## ✨ Features

### Core Functionality

- **🤖 Automatic Case Analysis** - Summarizes case details, contact info, history, and context on load
- **💬 Natural Language Interface** - Chat-based interaction with markdown formatting
- **🔗 URL Detection** - Automatically converts URLs to clickable links
- **📧 Contact Integration** - Displays contact name, email, and phone in summaries
- **🎨 Lightning Design** - Built with Salesforce Lightning Design System (SLDS)
- **📱 Responsive** - Optimized for sidebar display

### MCP Integration

- **📚 Knowledge Base** - Search and retrieve articles
- **✉️ Email Automation** - Draft and send customer communications
- **🔼 Escalation** - Route cases to specialized teams
- **✅ Task Management** - Create and manage follow-up tasks
- **🔄 Field Updates** - Modify case fields through conversation
- **🔍 Pattern Analysis** - Identify trends across cases

### Technical Features

- **🔒 Secure** - Uses Named Credentials for API key storage
- **⚡ Real-time** - Live typing indicators and updates
- **🎯 Context-Aware** - Full access to case data, comments, history, tasks
- **🔧 MCP Protocol** - Standard protocol for system integration

---

## 🔑 Prerequisites

- **Salesforce Org** - Enterprise, Unlimited, or Developer Edition
- **Salesforce CLI** - [Install here](https://developer.salesforce.com/tools/sfdxcli)
- **Claude API Key** - From [Anthropic Console](https://console.anthropic.com/)
- **System Administrator Access** - Required for deployment
- **MCP Server URLs** (Optional) - For external system integration

---

## 📦 Installation

### Step 1: Clone Repository

```bash
git clone https://github.com/yourusername/case-solver.git
cd case-solver
```

### Step 2: Authenticate to Salesforce

```bash
sf org login web
```

### Step 3: Deploy Lightning Web Component

```bash
sf project deploy start --source-dir force-app/main/default/lwc/caseSolver
```

Expected output:
```
✓ Deployed successfully
```

### Step 4: Deploy Apex Classes

```bash
sf project deploy start --source-dir force-app/main/default/classes
```

Expected output:
```
✓ Deployed successfully
```

### Step 5: Run Tests

```bash
sf apex run test --class-names CaseSolverControllerTest --result-format human
```

Expected:
```
✓ All tests passed
✓ Code coverage: >75%
```

---

## ⚙️ Configuration

### Step 1: Configure Claude API (Named Credential)

1. **Navigate to Setup** → Named Credentials

2. **Create New Named Credential**
   - Click **New Named Credential** (or **New Legacy**)

3. **Configure Settings**
   ```
   Label:              Claude API
   Name:               Claude_API
   URL:                https://api.anthropic.com
   Identity Type:      Named Principal
   Authentication Protocol: Custom
   ```
   - Click **Save**

4. **Add Custom Headers**
   
   After saving, add these headers:

   ```
   Header Name:  x-api-key
   Header Value: sk-ant-api03-YOUR_CLAUDE_API_KEY
   ```
   
   ```
   Header Name:  Content-Type
   Header Value: application/json
   ```
   
   ```
   Header Name:  anthropic-version
   Header Value: 2023-06-01
   ```
   
   ```
   Header Name:  anthropic-beta
   Header Value: mcp-client-2025-04-04
   ```

   ⚠️ Replace `YOUR_CLAUDE_API_KEY` with your actual API key from Anthropic Console.

---

### Step 2: Configure Remote Site Settings

1. **Navigate to Setup** → Remote Site Settings

2. **Add Claude API**
   - Click **New Remote Site**
   ```
   Remote Site Name:  Claude_API
   Remote Site URL:   https://api.anthropic.com
   Active:            ✅ Checked
   ```

3. **Add MCP Servers** (for each MCP server)
   - Click **New Remote Site**
   ```
   Remote Site Name:  Your_MCP_Name
   Remote Site URL:   https://your-mcp-server.com
   Active:            ✅ Checked
   ```

   Repeat for each MCP server you plan to use.

---

### Step 3: Configure MCP Servers

**File Location:** `force-app/main/default/classes/CaseSolverController.cls`

**Method:** `getMCPServers()` (approximately line 220)

#### Option A: Using Developer Console

1. Open **Developer Console** (⚙️ → Developer Console)
2. File → Open → **CaseSolverController**
3. Find the `getMCPServers()` method
4. Add your MCP servers

#### Option B: Using VS Code

1. Open `CaseSolverController.cls` in VS Code
2. Find `getMCPServers()` method
3. Add your MCP servers

#### Configuration Examples

**Single MCP Server:**
```apex
private static List<Map<String, String>> getMCPServers() {
    List<Map<String, String>> servers = new List<Map<String, String>>();
    
    servers.add(new Map<String, String>{
        'type' => 'url',
        'url' => 'https://your-mcp-server.com?token=YOUR_TOKEN',
        'name' => 'your-mcp'
    });
    
    return servers;
}
```

**Multiple MCP Servers:**
```apex
private static List<Map<String, String>> getMCPServers() {
    List<Map<String, String>> servers = new List<Map<String, String>>();
    
    // Knowledge Base
    servers.add(new Map<String, String>{
        'type' => 'url',
        'url' => 'https://knowledge.company.com?token=TOKEN1',
        'name' => 'knowledge-mcp'
    });
    
    // Email Service
    servers.add(new Map<String, String>{
        'type' => 'url',
        'url' => 'https://email.company.com?token=TOKEN2',
        'name' => 'email-mcp'
    });
    
    // Escalation Workflow
    servers.add(new Map<String, String>{
        'type' => 'url',
        'url' => 'https://escalation.company.com?token=TOKEN3',
        'name' => 'escalation-mcp'
    });
    
    return servers;
}
```

**Configuration Parameters:**
- `type`: Always `'url'` for MCP servers
- `url`: Full MCP server URL with authentication token
- `name`: Unique identifier for the MCP server

#### Deploy Changes

```bash
sf project deploy start --source-dir force-app/main/default/classes/CaseSolverController.cls
```

⚠️ **Important:** Add corresponding Remote Site Settings for each MCP server URL.

---

### Step 4: Add Component to Case Page

1. **Open Case Record** → ⚙️ Setup Gear → **Edit Page**

2. **Add Component**
   - Find **Case Solver AI Assistant** in left sidebar (under Custom)
   - Drag to desired location (typically right sidebar)
   - Set height: 600-800px

3. **Save and Activate**
   - Click **Save**
   - Click **Activation**
   - Choose assignment (Org Default, App Default, or Profile-based)
   - Click **Save**

4. **Verify**
   - Navigate to a Case record
   - Component should appear in sidebar
   - Automatic case summary should load

---

## 📁 Project Structure

```
case-solver/
├── force-app/main/default/
│   ├── lwc/caseSolver/
│   │   ├── caseSolver.html              # UI template
│   │   ├── caseSolver.js                # JavaScript controller
│   │   ├── caseSolver.css               # Styling
│   │   └── caseSolver.js-meta.xml       # Metadata
│   │
│   └── classes/
│       ├── CaseSolverController.cls     # Apex controller
│       ├── CaseSolverController.cls-meta.xml
│       ├── CaseSolverControllerTest.cls # Test class
│       └── CaseSolverControllerTest.cls-meta.xml
│
└── README.md
```

### Key Files

**`caseSolver.js`**
- Chat interface management
- Case context loading (contact name, email, phone)
- Markdown parsing and URL detection
- Conversation flow control

**`CaseSolverController.cls`**
- **Line 16-20:** API configuration
- **Line 220:** MCP server configuration (`getMCPServers()`)
- Claude API proxy
- Case context gathering

---

## 💡 Usage

### On Case Load

When opening a case, the component:
1. Shows "Case Solver activated"
2. Displays "Loading case summary..."
3. Analyzes case data
4. Shows summary with contact info
5. Enables chat interface

### Interaction Examples

**Knowledge Search:**
```
Search knowledge base for solutions
Find articles about this issue
```

**Email:**
```
Send email to customer with troubleshooting steps
Draft response explaining delay
```

**Case Management:**
```
Escalate case
Create follow-up task
Update priority
```

**Analysis:**
```
Recommend resolution steps
Analyze root cause
Find similar cases
```

### Keyboard Shortcuts

- **Ctrl+Enter** or **Cmd+Enter** - Send message
- **Clear Chat** - Reset conversation

---

## 🔧 Troubleshooting

### Component Not Visible

- ✅ Verify deployment completed
- ✅ Check Lightning App Builder activation
- ✅ Confirm user has page access
- ✅ Hard refresh (Ctrl+Shift+R)

### API Errors

**Check:**
1. API key correct in Named Credential
2. Remote Site Settings include `api.anthropic.com`
3. All 4 custom headers configured
4. API credits available in Anthropic account

**Debug:**
- Open Developer Console
- Enable debug logs
- Review API response in logs

### MCP Not Working

**Verify:**
1. MCP URLs correct in `CaseSolverController.cls`
2. Remote Sites include all MCP URLs
3. MCP tokens valid
4. `anthropic-beta` header set correctly

### Slow Performance

**Solutions:**
- Reduce `MAX_TOKENS` (line 18 in Controller)
- Limit case context size
- Check API status

---

## 🔬 Technical Details

### Architecture

```
Lightning Web Component
    ↓
Apex Controller
    ↓
Named Credential
    ↓
Claude API
    ↓
MCP Servers
```

### Technologies

- **Salesforce LWC** - UI framework
- **Apex** - Server-side logic
- **Claude Sonnet 4** - AI model
- **MCP** - System integration protocol
- **SLDS** - Design system

### Features Implementation

**Markdown Support:**
- Headers: `##`, `###`, `####`
- Lists: `*`, `-`, `1.`
- Formatting: `**bold**`, `*italic*`
- Code: `` `code` ``

**Link Detection:**
- Auto-converts `https://`, `http://`, `www.` URLs
- Opens in new tab (`target="_blank"`)

**Contact Data:**
- Loads via `@wire(getRecord)`
- Fields: Case.Contact.Name, Email, Phone
- Included in all summaries

### Configuration

**File:** `CaseSolverController.cls`

```apex
private static final String CLAUDE_MODEL = 'claude-sonnet-4-20250514';
private static final Integer MAX_TOKENS = 4000;
```

Adjust `MAX_TOKENS` to control response length.

---

## ⚠️ Notes

**This is a technical component for integration purposes.**

Current capabilities:
- ✅ Real-time chat interface
- ✅ MCP protocol support
- ✅ Context-aware responses
- ✅ Secure API integration

Considerations:
- Conversation history clears on page refresh
- MCP configuration requires Apex code changes
- No built-in rate limiting
- Text-based interactions only

For production deployment, consider:
- Custom Metadata for MCP configuration
- Conversation logging/audit trail
- Rate limiting implementation
- Permission-based access control

---

## 📄 License

Provided as-is for integration and implementation purposes.

---

## 🙏 Acknowledgments

- [Claude AI](https://www.anthropic.com/)
- [Model Context Protocol](https://www.anthropic.com/news/model-context-protocol)
- [Salesforce Platform](https://www.salesforce.com/)

---

**Installation complete? Open a Case and start chatting.**

---

## 🔑 Prerequisites

Before installing, ensure you have:

- ✅ **Salesforce Org** - Enterprise, Unlimited, or Developer Edition
- ✅ **Salesforce CLI** - [Install here](https://developer.salesforce.com/tools/sfdxcli)
- ✅ **Claude API Key** - Get one from [Anthropic Console](https://console.anthropic.com/)
- ✅ **System Administrator Access** - Required for deployment and configuration
- ✅ **MCP Server URLs** (Optional) - If you want to connect to external systems

---

## 📦 Installation

### Step 1: Clone the Repository

```bash
git clone https://github.com/yourusername/case-solver.git
cd case-solver
```

### Step 2: Authenticate to Your Salesforce Org

```bash
sf org login web
```

This will open a browser window for you to log in to your Salesforce org.

### Step 3: Deploy the Lightning Web Component

```bash
sf project deploy start --source-dir force-app/main/default/lwc/caseSolver
```

You should see:
```
✓ Deployed successfully
```

### Step 4: Deploy the Apex Classes

```bash
sf project deploy start --source-dir force-app/main/default/classes
```

You should see:
```
✓ Deployed successfully
```

### Step 5: Verify Deployment with Tests

```bash
sf apex run test --class-names CaseSolverControllerTest --result-format human
```

Expected output:
```
✓ All tests passed
✓ Code coverage: >75%
```

---

## ⚙️ Configuration

After deployment, you need to configure the component to work with Claude API and your MCP servers.

### Step 1: Configure Claude API (Named Credential)

Named Credentials securely store your Claude API credentials.

1. **Navigate to Setup**
   - In Salesforce, click the ⚙️ gear icon → Setup

2. **Find Named Credentials**
   - In Quick Find, search for "Named Credentials"
   - Click **Named Credentials**

3. **Create New Named Credential**
   - Click **New Named Credential** (or **New Legacy** if you see that option)

4. **Configure the Named Credential**

   **For Legacy Named Credentials:**
   ```
   Label:              Claude API
   Name:               Claude_API
   URL:                https://api.anthropic.com
   Identity Type:      Named Principal
   Authentication Protocol: Custom
   ```

   Click **Save**

5. **Add Custom Headers**

   After saving, scroll down to **Custom Headers** section and add these headers:

   **Header 1:**
   ```
   Header Name:  x-api-key
   Header Value: sk-ant-api03-YOUR_ACTUAL_CLAUDE_API_KEY_HERE
   ```

   **Header 2:**
   ```
   Header Name:  Content-Type
   Header Value: application/json
   ```

   **Header 3:**
   ```
   Header Name:  anthropic-version
   Header Value: 2023-06-01
   ```

   **Header 4:**
   ```
   Header Name:  anthropic-beta
   Header Value: mcp-client-2025-04-04
   ```

   Click **Save**

   ⚠️ **IMPORTANT:** Replace `YOUR_ACTUAL_CLAUDE_API_KEY_HERE` with your actual Claude API key from Anthropic Console.

---

### Step 2: Configure Remote Site Settings

Remote Site Settings allow Salesforce to make HTTP callouts to external URLs.

1. **Navigate to Setup**
   - Click ⚙️ gear icon → Setup

2. **Find Remote Site Settings**
   - In Quick Find, search for "Remote Site Settings"

3. **Add Claude API Remote Site**
   - Click **New Remote Site**
   - Configure:
     ```
     Remote Site Name:  Claude_API
     Remote Site URL:   https://api.anthropic.com
     Active:            ✅ Checked
     Description:       Claude AI API endpoint
     ```
   - Click **Save**

4. **Add MCP Server Remote Sites** (for each MCP server you plan to use)
   
   **Example: Ivanti MCP Server**
   - Click **New Remote Site**
   - Configure:
     ```
     Remote Site Name:  Ivanti_MCP
     Remote Site URL:   https://2955.apim.mcp.workato.com
     Active:            ✅ Checked
     Description:       Ivanti MCP Server
     ```
   - Click **Save**

   **Repeat for each MCP server you want to use.**

---

### Step 3: Configure MCP Servers

This is where you configure which MCP servers Case Solver can connect to.

#### Location: `CaseSolverController.cls` (Apex Class)

1. **Open Developer Console**
   - In Salesforce, click ⚙️ gear icon → Developer Console

2. **Open the Apex Class**
   - File → Open → Select **CaseSolverController**

3. **Find the `getMCPServers()` Method**
   
   Scroll to approximately line 220. You'll see:

   ```apex
   private static List<Map<String, String>> getMCPServers() {
       List<Map<String, String>> servers = new List<Map<String, String>>();
       
       // Ivanti MCP Server
       servers.add(new Map<String, String>{
           'type' => 'url',
           'url' => 'https://2955.apim.mcp.workato.com?wkt_token=YOUR_TOKEN',
           'name' => 'ivanti-mcp'
       });
       
       return servers;
   }
   ```

4. **Add Your MCP Servers**

   **Option A: Replace the example MCP server**
   ```apex
   private static List<Map<String, String>> getMCPServers() {
       List<Map<String, String>> servers = new List<Map<String, String>>();
       
       // Your MCP Server
       servers.add(new Map<String, String>{
           'type' => 'url',
           'url' => 'https://your-mcp-server.com?token=YOUR_MCP_TOKEN',
           'name' => 'your-mcp'
       });
       
       return servers;
   }
   ```

   **Option B: Add multiple MCP servers**
   ```apex
   private static List<Map<String, String>> getMCPServers() {
       List<Map<String, String>> servers = new List<Map<String, String>>();
       
       // Knowledge Base MCP
       servers.add(new Map<String, String>{
           'type' => 'url',
           'url' => 'https://knowledge-mcp.company.com?token=TOKEN1',
           'name' => 'knowledge-mcp'
       });
       
       // Email Service MCP
       servers.add(new Map<String, String>{
           'type' => 'url',
           'url' => 'https://email-mcp.company.com?token=TOKEN2',
           'name' => 'email-mcp'
       });
       
       // Escalation Workflow MCP
       servers.add(new Map<String, String>{
           'type' => 'url',
           'url' => 'https://escalation-mcp.company.com?token=TOKEN3',
           'name' => 'escalation-mcp'
       });
       
       return servers;
   }
   ```

   **MCP Server Configuration Fields:**
   - `type`: Always `'url'` for MCP servers
   - `url`: The full MCP server URL including authentication token
   - `name`: A unique identifier for this MCP server

5. **Save the File**
   - File → Save

6. **Deploy the Changes**
   ```bash
   sf project deploy start --source-dir force-app/main/default/classes/CaseSolverController.cls
   ```

   ⚠️ **IMPORTANT:** Remember to add corresponding Remote Site Settings for each MCP server URL (see Step 2 above).

#### 🎯 Where to Get MCP Server URLs

MCP server URLs are provided by:
- Your organization's integration platform (e.g., Workato, MuleSoft)
- Third-party service providers
- Custom-built MCP servers your team creates

**Example MCP Server URL format:**
```
https://your-mcp-server.com?wkt_token=abc123xyz456
```

---

### Step 4: Add Component to Case Page

Now that everything is configured, add the component to your Case page layout.

1. **Open a Case Record**
   - Navigate to any Case in Salesforce

2. **Edit the Page**
   - Click the ⚙️ **Setup Gear** icon (top right)
   - Click **Edit Page**

3. **Add Case Solver Component**
   - In the Lightning App Builder, find **Case Solver AI Assistant** in the component list (left sidebar under "Custom")
   - Drag it to your desired location (typically the right sidebar)
   - Adjust the height to 600-800px for optimal display

4. **Save and Activate**
   - Click **Save**
   - Click **Activation**
   - Choose assignment:
     - **Org Default** - Available to all users
     - **App Default** - Specific Lightning Apps
     - **App, Record Type, and Profile** - Granular control
   - Click **Save**

5. **Verify**
   - Navigate back to a Case record
   - You should see **⚡ Case Solver** in the sidebar
   - It will automatically load a case summary

---

## 📁 Project Structure

```
case-solver/
├── force-app/main/default/
│   ├── lwc/
│   │   └── caseSolver/
│   │       ├── caseSolver.html              # UI template
│   │       ├── caseSolver.js                # JavaScript controller
│   │       ├── caseSolver.css               # Component styling
│   │       └── caseSolver.js-meta.xml       # Metadata (config)
│   │
│   └── classes/
│       ├── CaseSolverController.cls         # Main Apex controller
│       ├── CaseSolverController.cls-meta.xml
│       ├── CaseSolverControllerTest.cls     # Test class
│       └── CaseSolverControllerTest.cls-meta.xml
│
├── docs/                                     # Documentation
└── README.md                                 # This file
```

### Key Files

**`caseSolver.js`** - Main component logic
- Manages chat interface
- Loads case context (including contact info)
- Parses markdown and creates clickable links
- Handles conversation flow

**`CaseSolverController.cls`** - Apex backend
- **Line 16:** Claude API endpoint configuration
- **Line 220:** `getMCPServers()` method ← **Configure your MCP servers here**
- Proxies requests to Claude API
- Gathers comprehensive case context

---

## 💡 Usage

### When You Open a Case

Case Solver automatically:
1. Shows "⚡ Case Solver activated"
2. Displays "Loading case summary..."
3. Analyzes case data (subject, status, priority, contact info, history)
4. Shows a concise summary
5. Enables the chat interface

### Interacting with Case Solver

Simply type natural language commands:

**Knowledge Base Search:**
```
Search my knowledge base for solutions
Find relevant articles about this issue
```

**Email Automation:**
```
Send an email to the customer with troubleshooting steps
Draft a response explaining we need more time
Email the customer with next steps
```

**Case Management:**
```
Escalate this case
Create a follow-up task for tomorrow
Update the priority to high
```

**Analysis & Recommendations:**
```
What are the recommended resolution steps?
Suggest a solution for this issue
Analyze the root cause
```

### Keyboard Shortcuts

- **Ctrl+Enter** or **Cmd+Enter** - Send message
- **Clear Chat** button - Resets conversation and reloads case summary

---

## 🔧 Troubleshooting

### Component Not Appearing on Case Page

**Check:**
- ✅ Component is deployed (`sf project deploy start --source-dir force-app/main/default/lwc/caseSolver`)
- ✅ Added to page layout in Lightning App Builder
- ✅ Page is activated for your org/profile
- ✅ Hard refresh the page (Ctrl+Shift+R)

### "Error calling Claude API"

**Possible Causes:**

1. **Invalid API Key**
   - Verify your Claude API key in Named Credential → Custom Headers
   - Ensure key starts with `sk-ant-api03-`
   - Check you have credits in your Anthropic account

2. **Missing Remote Site**
   - Verify `https://api.anthropic.com` is in Remote Site Settings
   - Ensure it's marked as Active

3. **Named Credential Issues**
   - Verify all 4 custom headers are set correctly
   - Check the URL is exactly `https://api.anthropic.com`

**Debug Steps:**
1. Open Developer Console
2. Enable debug logs (Debug → Change Log Levels)
3. Send a test message
4. Check logs for API response details

### MCP Tools Not Working

**Check:**
1. ✅ MCP server URLs are correct in `CaseSolverController.cls`
2. ✅ Remote Site Settings include all MCP server URLs
3. ✅ MCP server tokens are valid
4. ✅ `anthropic-beta` header is set to `mcp-client-2025-04-04`

### Case Summary Not Loading

**Check:**
1. ✅ Case has Contact information populated
2. ✅ getCaseContext Apex method has access to Case record
3. ✅ Check browser console (F12) for JavaScript errors

### Slow Response Times

**Solutions:**
- Reduce `max_tokens` in Apex (line 18: default is 4000)
- Limit case context size in `getCaseContext()` method
- Check Claude API status at [status.anthropic.com](https://status.anthropic.com)

---

## 🔬 Technical Details

### Architecture

```
Salesforce Lightning Web Component (UI)
           ↓
Apex Controller (CaseSolverController.cls)
           ↓
Named Credential (Secure API key storage)
           ↓
Claude API (Anthropic)
           ↓
MCP Servers (External systems)
```

### Technologies

- **Salesforce LWC** - UI framework
- **Apex** - Server-side logic and HTTP callouts
- **Claude Sonnet 4** - AI model (via Anthropic API)
- **Model Context Protocol (MCP)** - System integration standard
- **Lightning Design System (SLDS)** - UI components

### Key Features Implementation

**Markdown Rendering:**
- Headers: `##`, `###`, `####`
- Lists: `*`, `-`, `1.`
- Bold/Italic: `**bold**`, `*italic*`
- Code: `` `code` ``, ` ```code block``` `

**Clickable Links:**
- Auto-detects `https://`, `http://`, `www.` URLs
- Converts to `<a>` tags with `target="_blank"`
- Opens in new tab for safety

**Contact Information:**
- Loaded via `@wire(getRecord)` with Case.Contact.Name, Email, Phone
- Passed to Claude in system prompt
- Displayed in every case summary

### API Configuration

Located in `CaseSolverController.cls`:

```apex
// Line 16-20: API Configuration
private static final String CLAUDE_API_ENDPOINT = 'callout:Claude_API/v1/messages';
private static final String CLAUDE_MODEL = 'claude-sonnet-4-20250514';
private static final Integer MAX_TOKENS = 4000;
private static final String ANTHROPIC_VERSION = '2023-06-01';
private static final String ANTHROPIC_BETA = 'mcp-client-2025-04-04';
```

**To customize:**
- Change `MAX_TOKENS` to adjust response length
- Update `CLAUDE_MODEL` to use different Claude models

---

## ⚠️ Limitations

This is a **demonstration/proof-of-concept**, not a production system:

### Current Limitations

- ❌ **No Conversation Persistence** - Chat history is lost on page refresh
- ❌ **Manual MCP Configuration** - Requires editing Apex code
- ❌ **No Rate Limiting** - Could exceed API limits with heavy use
- ❌ **No Audit Trail** - Conversations aren't logged
- ❌ **Text Only** - No file upload or image support
- ❌ **No Conversation Export** - Can't save or share chat history

### Production Considerations

If you wanted to make this production-ready, you would need:

1. **Custom Metadata Types** - Store MCP server configs in metadata instead of code
2. **Platform Events** - Log all AI interactions for audit/compliance
3. **Error Handling** - More robust error messages and recovery
4. **Rate Limiting** - Track and limit API usage per user/org
5. **Conversation Storage** - Save chat history to custom objects
6. **Permission Sets** - Control who can use the AI assistant
7. **Usage Analytics** - Track metrics and ROI

---

## 🎯 What This Demonstrates

This demo shows:

✅ **Natural Language Workflows** - Complex tasks through conversation
✅ **MCP Integration** - AI connecting to multiple business systems
✅ **Salesforce AI Embedding** - Native AI in enterprise UI
✅ **Context Awareness** - AI with full access to business data
✅ **Real Actions** - AI that executes, not just suggests

**The bigger picture:**

Traditional enterprise software: "Click here, then here, then fill this form..."

AI-powered enterprise software: "Search knowledge base, email customer, escalate" → Done.

This is a glimpse of where enterprise workflows are heading.

---

## 📄 License

This project is provided as-is for demonstration and educational purposes.

---

## 🙏 Acknowledgments

- [Claude AI](https://www.anthropic.com/) by Anthropic
- [Model Context Protocol (MCP)](https://www.anthropic.com/news/model-context-protocol)
- [Salesforce Platform](https://www.salesforce.com/)

---

## 📞 Questions?

For issues or questions:
- Review the [Troubleshooting](#troubleshooting) section
- Check Salesforce Developer Console for errors
- Verify all configuration steps are complete

---

**Built to explore the intersection of AI and enterprise workflows. 🧪**

**Want to see it in action? Install it, connect your MCP servers, and start chatting with your cases.**