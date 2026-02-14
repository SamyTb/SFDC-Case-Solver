import { LightningElement, api, wire, track } from 'lwc';
import { getRecord, getFieldValue } from 'lightning/uiRecordApi';
import { ShowToastEvent } from 'lightning/platformShowToastEvent';
import callClaudeAPI from '@salesforce/apex/CaseSolverController.callClaudeAPI';
import getCaseContext from '@salesforce/apex/CaseSolverController.getCaseContext';

// Case fields to load
import CASE_NUMBER from '@salesforce/schema/Case.CaseNumber';
import CASE_SUBJECT from '@salesforce/schema/Case.Subject';
import CASE_STATUS from '@salesforce/schema/Case.Status';
import CASE_PRIORITY from '@salesforce/schema/Case.Priority';
import CASE_ORIGIN from '@salesforce/schema/Case.Origin';
import CASE_TYPE from '@salesforce/schema/Case.Type';
import CASE_DESCRIPTION from '@salesforce/schema/Case.Description';
import CONTACT_NAME from '@salesforce/schema/Case.Contact.Name';
import CONTACT_EMAIL from '@salesforce/schema/Case.Contact.Email';
import CONTACT_PHONE from '@salesforce/schema/Case.Contact.Phone';

const CASE_FIELDS = [
    CASE_NUMBER,
    CASE_SUBJECT,
    CASE_STATUS,
    CASE_PRIORITY,
    CASE_ORIGIN,
    CASE_TYPE,
    CASE_DESCRIPTION,
    CONTACT_NAME,
    CONTACT_EMAIL,
    CONTACT_PHONE
];

export default class CaseSolver extends LightningElement {
    @api recordId; // Case ID automatically provided by Salesforce
    
    @track conversationHistory = [];
    @track userInput = '';
    @track isTyping = false;
    @track isSending = false;
    @track errorMessage = '';
    @track caseContext = null;
    @track caseLoaded = false;

    caseNumber = '';
    caseSubject = '';
    caseStatus = '';
    casePriority = '';
    contactName = '';
    contactEmail = '';
    contactPhone = '';

    // Wire to get case record
    @wire(getRecord, { recordId: '$recordId', fields: CASE_FIELDS })
    wiredCase({ error, data }) {
        if (data) {
            this.caseNumber = getFieldValue(data, CASE_NUMBER);
            this.caseSubject = getFieldValue(data, CASE_SUBJECT);
            this.caseStatus = getFieldValue(data, CASE_STATUS);
            this.casePriority = getFieldValue(data, CASE_PRIORITY);
            this.contactName = getFieldValue(data, CONTACT_NAME);
            this.contactEmail = getFieldValue(data, CONTACT_EMAIL);
            this.contactPhone = getFieldValue(data, CONTACT_PHONE);
            this.loadCaseContext();
        } else if (error) {
            this.showError('Error loading case: ' + error.body.message);
        }
    }

    // Load full case context including related records
    loadCaseContext() {
        getCaseContext({ caseId: this.recordId })
            .then(result => {
                this.caseContext = result;
                this.caseLoaded = true;
                this.addSystemMessage();
            })
            .catch(error => {
                this.showError('Error loading case context: ' + error.body.message);
            });
    }

    // Add initial system message - auto-analyze the case
    addSystemMessage() {
        // Show a brief intro message
        this.addMessageToUI('assistant', '👋 **Case Solver activated** for Case #' + this.caseNumber + '\n\nLoading case summary...');
        
        // Automatically summarize the case
        setTimeout(() => {
            this.summarizeCase();
        }, 500);
    }
    
    async summarizeCase() {
        const summaryPrompt = `Provide a brief, concise summary of this case based on the available data. 

Include:
- What the case is about (subject and description)
- Current status and priority
- Contact information (name and email)
- Who it's assigned to and the account
- Any recent activity or important details

**IMPORTANT:** Always include the contact's name and email address in your summary.

Keep it short and factual - just summarize what's in the case data. Do NOT suggest any solutions or next steps.`;

        // Add to conversation history
        this.conversationHistory.push({
            role: 'user',
            content: summaryPrompt
        });

        this.isTyping = true;
        this.isSending = true;

        try {
            const systemPrompt = this.buildSystemPrompt();

            const response = await callClaudeAPI({
                messages: JSON.stringify(this.conversationHistory),
                systemPrompt: systemPrompt,
                caseContext: JSON.stringify(this.caseContext)
            });

            const claudeResponse = JSON.parse(response);
            
            let assistantMessage = '';
            if (claudeResponse.content && Array.isArray(claudeResponse.content)) {
                assistantMessage = claudeResponse.content
                    .filter(block => block.type === 'text')
                    .map(block => block.text)
                    .join('\n\n');

                const toolUseBlocks = claudeResponse.content.filter(block => block.type === 'mcp_tool_use');
                if (toolUseBlocks.length > 0) {
                    assistantMessage += '\n\n🔧 *Used tools: ' + 
                        toolUseBlocks.map(t => t.name).join(', ') + '*';
                }
            } else {
                assistantMessage = '⚠️ Unable to load case summary. Please try asking me a specific question.';
            }

            this.conversationHistory.push({
                role: 'assistant',
                content: assistantMessage
            });

            this.addMessageToUI('assistant', assistantMessage);

        } catch (error) {
            console.error('Error loading case summary:', error);
            this.addMessageToUI('assistant', '⚠️ I encountered an error loading the case summary. Please try asking me a specific question.');
        } finally {
            this.isTyping = false;
            this.isSending = false;
        }
    }

    get caseBadgeLabel() {
        return `${this.caseStatus} • ${this.casePriority}`;
    }

    get sendButtonDisabled() {
        return this.isSending || !this.userInput.trim() || !this.caseLoaded;
    }

    handleInputChange(event) {
        this.userInput = event.target.value;
    }

    handleKeyDown(event) {
        // Send on Ctrl+Enter or Cmd+Enter
        if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
            event.preventDefault();
            this.handleSendMessage();
        }
    }

    handleClearChat() {
        this.conversationHistory = [];
        const chatContainer = this.template.querySelector('.chat-container');
        if (chatContainer) {
            chatContainer.innerHTML = '';
        }
        this.addSystemMessage();
        this.errorMessage = '';
    }

    async handleSendMessage() {
        if (!this.userInput.trim() || this.isSending) {
            return;
        }

        const userMessage = this.userInput.trim();
        
        // Clear the input immediately
        this.userInput = '';
        
        // Also clear the textarea element directly
        const textarea = this.template.querySelector('.chat-input');
        if (textarea) {
            textarea.value = '';
        }
        
        // Add user message to UI
        this.addMessageToUI('user', userMessage);
        
        // Add to conversation history
        this.conversationHistory.push({
            role: 'user',
            content: userMessage
        });

        // Show typing indicator
        this.isTyping = true;
        this.isSending = true;
        this.errorMessage = '';

        try {
            // Build system prompt with case context
            const systemPrompt = this.buildSystemPrompt();

            // Call Claude API via Apex
            const response = await callClaudeAPI({
                messages: JSON.stringify(this.conversationHistory),
                systemPrompt: systemPrompt,
                caseContext: JSON.stringify(this.caseContext)
            });

            const claudeResponse = JSON.parse(response);
            
            // Extract assistant's message
            let assistantMessage = '';
            if (claudeResponse.content && Array.isArray(claudeResponse.content)) {
                // Get text from all content blocks
                assistantMessage = claudeResponse.content
                    .filter(block => block.type === 'text')
                    .map(block => block.text)
                    .join('\n\n');

                // Check for tool use
                const toolUseBlocks = claudeResponse.content.filter(block => block.type === 'mcp_tool_use');
                if (toolUseBlocks.length > 0) {
                    assistantMessage += '\n\n🔧 *Using tools: ' + 
                        toolUseBlocks.map(t => t.name).join(', ') + '*';
                }
            } else {
                assistantMessage = 'I received your message but had trouble processing it. Please try again.';
            }

            // Add to conversation history
            this.conversationHistory.push({
                role: 'assistant',
                content: assistantMessage
            });

            // Add to UI
            this.addMessageToUI('assistant', assistantMessage);

        } catch (error) {
            console.error('Error calling Claude API:', error);
            this.showError('Sorry, I encountered an error: ' + (error.body?.message || error.message));
            
            // Add error message to UI
            this.addMessageToUI('assistant', '⚠️ I encountered an error processing your request. Please try again or contact your administrator if the issue persists.');
        } finally {
            this.isTyping = false;
            this.isSending = false;
        }
    }

    buildSystemPrompt() {
        return `You are Case Solver, an intelligent AI assistant integrated into Salesforce Service Cloud. You are helping a service agent resolve Case #${this.caseNumber}.

**Your Role:**
- Provide expert guidance on case resolution
- Suggest actionable next steps
- Draft professional customer communications
- Analyze case patterns and root causes
- Help agents work more efficiently

**Current Case Context:**
- Case Number: ${this.caseNumber}
- Subject: ${this.caseSubject}
- Status: ${this.caseStatus}
- Priority: ${this.casePriority}
- Contact: ${this.contactName || 'Not specified'}
- Contact Email: ${this.contactEmail || 'Not specified'}
- Contact Phone: ${this.contactPhone || 'Not specified'}

**You have FULL access to all case data including:**
- Complete case details, history, and comments
- Contact information (available as: Contact, ContactEmail, ContactPhone)
- Account information
- Related tasks, emails, and attachments
- Full activity timeline
- All related records

**IMPORTANT - Contact Information Fields:**
In the case context, contact information is stored as:
- Contact = Contact's full name
- ContactEmail = Contact's email address
- ContactPhone = Contact's phone number

Always include these contact details in your summaries when available.

DO NOT add disclaimers or notes about "limited data" or "additional data needed" - you have complete access to all case information through the case context provided.

**Capabilities:**
You have access to MCP (Model Context Protocol) tools that can:
- Query Salesforce data
- Create tasks and follow-ups
- Update case fields
- Search knowledge base
- Access related records

**CRITICAL Formatting Instructions:**
Your responses will be rendered in HTML. Use these markdown patterns EXACTLY:

HEADERS (must have space after #):
- "## Header Text" → becomes large section header
- "### Subheader Text" → becomes subsection header
- "#### Small Header" → becomes minor header

LISTS (must have space after symbol):
- "* Item text" → becomes bullet point
- "- Item text" → becomes bullet point  
- "1. Item text" → becomes numbered list item

TEXT FORMATTING:
- "**bold text**" → becomes bold
- "*italic text*" → becomes italic
- Use blank lines between sections for spacing

EXAMPLES OF CORRECT FORMATTING:
## Recommended Actions
### Step 1: Contact Customer
* Call the customer to discuss upgrade options
* Document their requirements

DO NOT write headers like "##Header" (missing space) or "## Header##" (extra symbols).
Always include a space after # symbols and list markers.

**Tone & Style:**
- Professional, helpful, and solution-oriented
- Be concise but thorough
- Use emojis sparingly for visual clarity (e.g., 🎯 for goals, ✅ for completed items)
- Stay focused on helping resolve the case
- Never add disclaimers or notes about data limitations
- Respond confidently based on the complete case data you have access to

You're a trusted advisor to service agents with full access to all case information.`;
    }

    addMessageToUI(role, content) {
        const chatContainer = this.template.querySelector('.chat-container');
        if (!chatContainer) return;

        const messageDiv = document.createElement('div');
        messageDiv.className = `chat-message ${role}-message`;
        
        // Avatar
        const avatar = document.createElement('div');
        avatar.className = 'message-avatar';
        avatar.innerHTML = role === 'user' 
            ? '<lightning-icon icon-name="standard:user" size="small"></lightning-icon>'
            : '⚡';
        
        // Content
        const contentDiv = document.createElement('div');
        contentDiv.className = 'message-content';
        
        // Parse markdown-style formatting
        const formattedContent = this.parseMarkdown(content);
        contentDiv.innerHTML = formattedContent;
        
        // Timestamp
        const timestamp = document.createElement('div');
        timestamp.className = 'message-timestamp';
        timestamp.textContent = new Date().toLocaleTimeString();
        
        messageDiv.appendChild(avatar);
        messageDiv.appendChild(contentDiv);
        messageDiv.appendChild(timestamp);
        
        chatContainer.appendChild(messageDiv);
        
        // Scroll to bottom
        chatContainer.scrollTop = chatContainer.scrollHeight;
    }

    parseMarkdown(text) {
        // First, protect code blocks
        const codeBlocks = [];
        let html = text.replace(/```([\s\S]+?)```/g, (match, code) => {
            codeBlocks.push(code);
            return `__CODE_BLOCK_${codeBlocks.length - 1}__`;
        });
        
        // Protect inline code
        const inlineCodes = [];
        html = html.replace(/`([^`]+)`/g, (match, code) => {
            inlineCodes.push(code);
            return `__INLINE_CODE_${inlineCodes.length - 1}__`;
        });
        
        // Process line by line
        const lines = html.split('\n');
        const processedLines = [];
        let inList = false;
        let listType = null;
        
        for (let line of lines) {
            const trimmed = line.trim();
            
            // Check for headers FIRST (before list processing)
            if (trimmed.startsWith('#### ')) {
                if (inList) {
                    processedLines.push(listType === 'ul' ? '</ul>' : '</ol>');
                    inList = false;
                    listType = null;
                }
                processedLines.push(`<h4 class="markdown-h4">${trimmed.substring(5)}</h4>`);
            } else if (trimmed.startsWith('### ')) {
                if (inList) {
                    processedLines.push(listType === 'ul' ? '</ul>' : '</ol>');
                    inList = false;
                    listType = null;
                }
                processedLines.push(`<h3 class="markdown-h3">${trimmed.substring(4)}</h3>`);
            } else if (trimmed.startsWith('## ')) {
                if (inList) {
                    processedLines.push(listType === 'ul' ? '</ul>' : '</ol>');
                    inList = false;
                    listType = null;
                }
                processedLines.push(`<h2 class="markdown-h2">${trimmed.substring(3)}</h2>`);
            } else if (trimmed.startsWith('# ') && !trimmed.startsWith('##')) {
                if (inList) {
                    processedLines.push(listType === 'ul' ? '</ul>' : '</ol>');
                    inList = false;
                    listType = null;
                }
                processedLines.push(`<h1 class="markdown-h1">${trimmed.substring(2)}</h1>`);
            }
            // Check for bullet points
            else if (trimmed.match(/^[\*\-•]\s+(.+)$/)) {
                const match = trimmed.match(/^[\*\-•]\s+(.+)$/);
                const content = match[1];
                if (!inList || listType !== 'ul') {
                    if (inList) processedLines.push('</ol>');
                    processedLines.push('<ul class="markdown-list">');
                    inList = true;
                    listType = 'ul';
                }
                processedLines.push(`<li>${content}</li>`);
            }
            // Check for numbered lists
            else if (trimmed.match(/^\d+\.\s+(.+)$/)) {
                const match = trimmed.match(/^\d+\.\s+(.+)$/);
                const content = match[1];
                if (!inList || listType !== 'ol') {
                    if (inList) processedLines.push('</ul>');
                    processedLines.push('<ol class="markdown-list">');
                    inList = true;
                    listType = 'ol';
                }
                processedLines.push(`<li>${content}</li>`);
            }
            // Regular line or empty line
            else {
                if (trimmed === '' && inList) {
                    processedLines.push(listType === 'ul' ? '</ul>' : '</ol>');
                    inList = false;
                    listType = null;
                    processedLines.push('<br>');
                } else if (trimmed !== '') {
                    processedLines.push(line);
                } else {
                    processedLines.push('<br>');
                }
            }
        }
        
        // Close any open list
        if (inList) {
            processedLines.push(listType === 'ul' ? '</ul>' : '</ol>');
        }
        
        html = processedLines.join('\n');
        
        // Now apply inline formatting
        // Bold and italic (do this AFTER line processing)
        // Use non-greedy matching (.+?) to handle any characters inside
        html = html.replace(/\*\*\*(.+?)\*\*\*/g, '<strong><em>$1</em></strong>');
        html = html.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
        html = html.replace(/\*(.+?)\*/g, '<em>$1</em>');
        
        // Convert URLs to clickable links
        // Match http://, https://, and www. URLs
        html = html.replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener noreferrer" class="markdown-link">$1</a>');
        html = html.replace(/(?<!href=")(www\.[^\s<]+)/g, '<a href="https://$1" target="_blank" rel="noopener noreferrer" class="markdown-link">$1</a>');
        
        // Restore code blocks
        codeBlocks.forEach((code, i) => {
            html = html.replace(`__CODE_BLOCK_${i}__`, `<pre><code>${code}</code></pre>`);
        });
        
        // Restore inline code
        inlineCodes.forEach((code, i) => {
            html = html.replace(`__INLINE_CODE_${i}__`, `<code>${code}</code>`);
        });
        
        // Clean up excessive line breaks
        html = html.replace(/\n\n+/g, '\n');
        html = html.replace(/\n/g, '');
        
        return html;
    }

    showError(message) {
        this.errorMessage = message;
        this.showToast('Error', message, 'error');
    }

    showToast(title, message, variant) {
        const event = new ShowToastEvent({
            title: title,
            message: message,
            variant: variant
        });
        this.dispatchEvent(event);
    }
}