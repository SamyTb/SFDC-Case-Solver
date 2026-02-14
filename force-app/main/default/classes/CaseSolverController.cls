/**
 * Case Solver Controller
 * Handles Claude API integration with MCP server support for AI-powered case resolution
 * 
 * @author Salesforce AI Team
 * @date 2025
 */
public with sharing class CaseSolverController {
    
    // Configuration - Use Custom Metadata or Custom Settings in production
    private static final String CLAUDE_API_ENDPOINT = 'callout:Claude_API/v1/messages';
    private static final String CLAUDE_MODEL = 'claude-sonnet-4-20250514';
    private static final Integer MAX_TOKENS = 4000;
    private static final String ANTHROPIC_VERSION = '2023-06-01';
    private static final String ANTHROPIC_BETA = 'mcp-client-2025-04-04';
    
    /**
     * Call Claude API with conversation history and case context
     * 
     * @param messages JSON string of conversation history
     * @param systemPrompt System instructions for Claude
     * @param caseContext JSON string of case context data
     * @return JSON string of Claude's response
     */
    @AuraEnabled
    public static String callClaudeAPI(String messages, String systemPrompt, String caseContext) {
        try {
            // Parse messages
            List<Object> messagesList = (List<Object>) JSON.deserializeUntyped(messages);
            
            // Build request body
            Map<String, Object> requestBody = new Map<String, Object>{
                'model' => CLAUDE_MODEL,
                'max_tokens' => MAX_TOKENS,
                'system' => systemPrompt,
                'messages' => messagesList
            };
            
            // Add MCP servers configuration
            List<Map<String, String>> mcpServers = getMCPServers();
            if (!mcpServers.isEmpty()) {
                requestBody.put('mcp_servers', mcpServers);
            }
            
            // Make HTTP callout
            HttpRequest req = new HttpRequest();
            req.setEndpoint(CLAUDE_API_ENDPOINT);
            req.setMethod('POST');
            req.setHeader('Content-Type', 'application/json');
            req.setHeader('anthropic-version', ANTHROPIC_VERSION);
            req.setHeader('anthropic-beta', ANTHROPIC_BETA);
            req.setTimeout(120000); // 120 second timeout for complex requests
            req.setBody(JSON.serialize(requestBody));
            
            Http http = new Http();
            HttpResponse res = http.send(req);
            
            if (res.getStatusCode() == 200) {
                return res.getBody();
            } else {
                throw new AuraHandledException('Claude API Error: ' + res.getStatus() + ' - ' + res.getBody());
            }
            
        } catch (Exception e) {
            throw new AuraHandledException('Error calling Claude API: ' + e.getMessage());
        }
    }
    
    /**
     * Get comprehensive case context including related records
     * 
     * @param caseId Salesforce Case ID
     * @return Map containing all case context data
     */
    @AuraEnabled(cacheable=false)
    public static Map<String, Object> getCaseContext(Id caseId) {
        try {
            Map<String, Object> context = new Map<String, Object>();
            
            // Get Case details
            Case caseRecord = [
                SELECT Id, CaseNumber, Subject, Description, Status, Priority, 
                       Origin, Type, Reason, CreatedDate, ClosedDate, 
                       IsClosed, IsEscalated, OwnerId, Owner.Name,
                       ContactId, Contact.Name, Contact.Email, Contact.Phone,
                       AccountId, Account.Name, Account.Industry,
                       ParentId, Parent.CaseNumber
                FROM Case 
                WHERE Id = :caseId 
                LIMIT 1
            ];
            
            context.put('case', new Map<String, Object>{
                'Id' => caseRecord.Id,
                'CaseNumber' => caseRecord.CaseNumber,
                'Subject' => caseRecord.Subject,
                'Description' => caseRecord.Description,
                'Status' => caseRecord.Status,
                'Priority' => caseRecord.Priority,
                'Origin' => caseRecord.Origin,
                'Type' => caseRecord.Type,
                'Reason' => caseRecord.Reason,
                'CreatedDate' => caseRecord.CreatedDate,
                'ClosedDate' => caseRecord.ClosedDate,
                'IsClosed' => caseRecord.IsClosed,
                'IsEscalated' => caseRecord.IsEscalated,
                'Owner' => caseRecord.Owner?.Name,
                'Contact' => caseRecord.Contact?.Name,
                'ContactEmail' => caseRecord.Contact?.Email,
                'ContactPhone' => caseRecord.Contact?.Phone,
                'Account' => caseRecord.Account?.Name,
                'AccountIndustry' => caseRecord.Account?.Industry,
                'ParentCase' => caseRecord.Parent?.CaseNumber
            });
            
            // Get Case Comments
            List<CaseComment> comments = [
                SELECT Id, CommentBody, CreatedDate, CreatedBy.Name, IsPublished
                FROM CaseComment
                WHERE ParentId = :caseId
                ORDER BY CreatedDate DESC
                LIMIT 50
            ];
            
            List<Map<String, Object>> commentsList = new List<Map<String, Object>>();
            for (CaseComment comment : comments) {
                commentsList.add(new Map<String, Object>{
                    'body' => comment.CommentBody,
                    'createdDate' => comment.CreatedDate,
                    'createdBy' => comment.CreatedBy.Name,
                    'isPublished' => comment.IsPublished
                });
            }
            context.put('comments', commentsList);
            
            // Get Case History (last 25 changes)
            List<CaseHistory> history = [
                SELECT Id, Field, OldValue, NewValue, CreatedDate, CreatedBy.Name
                FROM CaseHistory
                WHERE CaseId = :caseId
                ORDER BY CreatedDate DESC
                LIMIT 25
            ];
            
            List<Map<String, Object>> historyList = new List<Map<String, Object>>();
            for (CaseHistory h : history) {
                historyList.add(new Map<String, Object>{
                    'field' => h.Field,
                    'oldValue' => h.OldValue,
                    'newValue' => h.NewValue,
                    'createdDate' => h.CreatedDate,
                    'createdBy' => h.CreatedBy.Name
                });
            }
            context.put('history', historyList);
            
            // Get related Tasks
            List<Task> tasks = [
                SELECT Id, Subject, Status, Priority, ActivityDate, 
                       Description, Owner.Name, CreatedDate
                FROM Task
                WHERE WhatId = :caseId
                ORDER BY CreatedDate DESC
                LIMIT 20
            ];
            
            List<Map<String, Object>> tasksList = new List<Map<String, Object>>();
            for (Task t : tasks) {
                tasksList.add(new Map<String, Object>{
                    'subject' => t.Subject,
                    'status' => t.Status,
                    'priority' => t.Priority,
                    'dueDate' => t.ActivityDate,
                    'description' => t.Description,
                    'owner' => t.Owner.Name,
                    'createdDate' => t.CreatedDate
                });
            }
            context.put('tasks', tasksList);
            
            // Get Email Messages
            List<EmailMessage> emails = [
                SELECT Id, Subject, TextBody, FromAddress, ToAddress, 
                       MessageDate, Incoming, Status
                FROM EmailMessage
                WHERE ParentId = :caseId
                ORDER BY MessageDate DESC
                LIMIT 20
            ];
            
            List<Map<String, Object>> emailsList = new List<Map<String, Object>>();
            for (EmailMessage email : emails) {
                emailsList.add(new Map<String, Object>{
                    'subject' => email.Subject,
                    'body' => email.TextBody,
                    'from' => email.FromAddress,
                    'to' => email.ToAddress,
                    'date' => email.MessageDate,
                    'incoming' => email.Incoming,
                    'status' => email.Status
                });
            }
            context.put('emails', emailsList);
            
            // Get Attachments count
            Integer attachmentCount = [
                SELECT COUNT()
                FROM Attachment
                WHERE ParentId = :caseId
            ];
            context.put('attachmentCount', attachmentCount);
            
            // Get ContentDocumentLinks count
            Integer fileCount = [
                SELECT COUNT()
                FROM ContentDocumentLink
                WHERE LinkedEntityId = :caseId
            ];
            context.put('fileCount', fileCount);
            
            return context;
            
        } catch (Exception e) {
            throw new AuraHandledException('Error getting case context: ' + e.getMessage());
        }
    }
    
    /**
     * Get MCP server configurations
     * In production, these should be stored in Custom Metadata Types
     * 
     * @return List of MCP server configurations
     */
    private static List<Map<String, String>> getMCPServers() {
        List<Map<String, String>> servers = new List<Map<String, String>>();
        
        // Example MCP servers - Replace with your actual MCP endpoints
        // In production, fetch these from Custom Metadata Type
        
        // Ivanti MCP Server
        servers.add(new Map<String, String>{
            'type' => 'url',
            'url' => 'TO_BE_REPLACED_WITH_MCP_URL',
            'name' => 'case-solver-mcp'
        });
        
        // Add more MCP servers as needed
        // Example: Salesforce-specific MCP server
        /*
        servers.add(new Map<String, String>{
            'type' => 'url',
            'url' => 'https://salesforce-mcp.company.com?token=YOUR_TOKEN',
            'name' => 'salesforce-mcp'
        });
        */
        
        return servers;
    }
    
    /**
     * Create a task related to the case
     * Can be called by Claude via future MCP implementation
     * 
     * @param caseId Case ID
     * @param subject Task subject
     * @param description Task description
     * @param priority Task priority
     * @param dueDate Due date
     * @return Task ID
     */
    @AuraEnabled
    public static String createCaseTask(Id caseId, String subject, String description, String priority, Date dueDate) {
        try {
            Task newTask = new Task(
                WhatId = caseId,
                Subject = subject,
                Description = description,
                Priority = priority,
                ActivityDate = dueDate,
                Status = 'Not Started'
            );
            insert newTask;
            return newTask.Id;
        } catch (Exception e) {
            throw new AuraHandledException('Error creating task: ' + e.getMessage());
        }
    }
    
    /**
     * Update case fields
     * Can be called by Claude via future MCP implementation
     * 
     * @param caseId Case ID
     * @param fieldsToUpdate Map of field API names to new values
     * @return Success message
     */
    @AuraEnabled
    public static String updateCase(Id caseId, Map<String, Object> fieldsToUpdate) {
        try {
            Case caseToUpdate = new Case(Id = caseId);
            
            // Safely update allowed fields
            if (fieldsToUpdate.containsKey('Status')) {
                caseToUpdate.Status = (String) fieldsToUpdate.get('Status');
            }
            if (fieldsToUpdate.containsKey('Priority')) {
                caseToUpdate.Priority = (String) fieldsToUpdate.get('Priority');
            }
            if (fieldsToUpdate.containsKey('Description')) {
                caseToUpdate.Description = (String) fieldsToUpdate.get('Description');
            }
            
            update caseToUpdate;
            return 'Case updated successfully';
        } catch (Exception e) {
            throw new AuraHandledException('Error updating case: ' + e.getMessage());
        }
    }
    
    /**
     * Add a case comment
     * Can be called by Claude via future MCP implementation
     * 
     * @param caseId Case ID
     * @param commentBody Comment text
     * @param isPublished Whether comment is visible to customer
     * @return Comment ID
     */
    @AuraEnabled
    public static String addCaseComment(Id caseId, String commentBody, Boolean isPublished) {
        try {
            CaseComment comment = new CaseComment(
                ParentId = caseId,
                CommentBody = commentBody,
                IsPublished = isPublished
            );
            insert comment;
            return comment.Id;
        } catch (Exception e) {
            throw new AuraHandledException('Error adding comment: ' + e.getMessage());
        }
    }
}