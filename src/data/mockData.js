// ITSM workflow mock data — supports all 14 use cases
// Covers: Incident, Change Request, Service Request, Asset, Problem, Schedule triggers

// ─── Trigger modules ──────────────────────────────────────────────────────────

export const MODULES = [
  'Incident',
  'Service Request',
  'Change Request',
  'Asset',
  'Problem',
  'Schedule',
]

// ─── Events per module ────────────────────────────────────────────────────────
// Special events that need a sub-picker:
//   'field changed'    → show FIELD_CHANGED_FIELDS[module]
//   'status changed to'→ show FIELD_VALUES['Status']

export const EVENTS = {
  Incident: [
    'is created',
    'is updated',
    'status changed to',
    'field changed',
    'is assigned',
    'is resolved',
    'is escalated',
    'breaches SLA',
  ],
  'Service Request': [
    'is created',
    'is updated',
    'status changed to',
    'field changed',
    'is approved',
    'is rejected',
    'is fulfilled',
  ],
  'Change Request': [
    'is created',
    'is updated',
    'status changed to',
    'field changed',
    'is approved',
    'is rejected',
    'is implemented',
  ],
  Asset: [
    'is created',
    'is updated',
    'field changed',
    'goes out of warranty',
  ],
  Problem: [
    'is created',
    'is updated',
    'is linked to incident',
    'is resolved',
  ],
  // Schedule trigger uses SCHEDULE_FREQUENCIES instead of events
  Schedule: [],
}

// Fields shown as a 3rd picker when event = 'field changed'
export const FIELD_CHANGED_FIELDS = {
  Incident:         ['Priority', 'Status', 'Category', 'Assignee', 'Assignment Group', 'Type'],
  'Service Request':['Status', 'Assignee', 'Assignment Group', 'Category'],
  'Change Request': ['Status', 'Risk', 'Change Type', 'Assignee'],
  Asset:            ['Used By', 'Status', 'Department', 'Location'],
  Problem:          ['Status', 'Priority', 'Assignee'],
}

// ─── Schedule trigger ─────────────────────────────────────────────────────────

export const SCHEDULE_FREQUENCIES = [
  'Every 15 minutes',
  'Every 30 minutes',
  'Every hour',
  'Every 4 hours',
  'Every day',
  'Every week',
  'Every month',
  'Custom',
]

// ─── Condition fields per module ──────────────────────────────────────────────

export const FIELDS = {
  Incident: [
    'Priority',
    'Status',
    'Category',
    'Subcategory',
    'Type',
    'Assignee',
    'Assignment Group',
    'Requester',
    'Department',
    'Subject',
    'Description',
    'Source',
    'Escalation Count',
    'Created Time',
  ],
  'Service Request': [
    'Status',
    'Category',
    'Type',
    'Assignee',
    'Assignment Group',
    'Requester',
    'Department',
  ],
  'Change Request': [
    'Risk',
    'Change Type',
    'Status',
    'Assignee',
    'Assignment Group',
    'Requester',
    'Blackout Start',
    'Blackout End',
    'Impact',
    'Urgency',
  ],
  Asset: [
    'Status',
    'Asset Type',
    'Department',
    'Location',
    'Used By',
    'Managed By',
    'Assignment Group',
    'Warranty Expiry',
  ],
  Problem: [
    'Priority',
    'Status',
    'Assignee',
    'Assignment Group',
    'Impact',
  ],
}

// ─── Field values (dropdown options when a field is selected) ─────────────────

export const FIELD_VALUES = {
  Priority:         ['P1 – Critical', 'P2 – High', 'P3 – Medium', 'P4 – Low'],
  Status:           ['New', 'Open', 'In Progress', 'On Hold', 'Pending', 'Resolved', 'Closed'],
  Category: [
    'Network', 'Hardware', 'Software', 'Application',
    'Access Management', 'Security', 'Database', 'Other',
  ],
  Subcategory:      ['Password Reset', 'Account Unlock', 'New Access', 'Remove Access', 'VPN', 'Other'],
  Type:             ['Standard', 'Major Incident'],          // Incident Type
  'Change Type':    ['Standard', 'Small', 'Medium', 'Large', 'Emergency'],
  Risk:             ['High', 'Medium', 'Low'],
  'Asset Type':     ['Laptop', 'Desktop', 'Server', 'Network Device', 'Mobile', 'Printer'],
  'Asset Status':   ['Available', 'In Use', 'In Repair', 'Retired', 'Reserved'],
  Department:       ['Finance', 'HR', 'Operations', 'Sales', 'IT', 'Marketing', 'Legal'],
  Impact:           ['High', 'Medium', 'Low'],
  Urgency:          ['High', 'Medium', 'Low'],
  Source:           ['Email', 'Portal', 'Phone', 'Chat', 'API'],
}

// ─── Operators ────────────────────────────────────────────────────────────────
// Special operators that need extra UI:
//   'contains any of'  → tag/comma input (UC5 — keyword matching)
//   'is within'        → number + unit picker (UC14 — warranty date threshold)
//   'is before' / 'is after' → date picker

export const OPERATORS = [
  'is',
  'is not',
  'contains',
  'does not contain',
  'contains any of',
  'is empty',
  'is not empty',
  'exists',
  'is greater than',
  'is less than',
  'is before',
  'is after',
  'is within',
]

// Operators that do NOT need a value field (self-contained)
export const NO_VALUE_OPERATORS = ['is empty', 'is not empty', 'exists']

// Operators that use a multi-tag input instead of single value
export const MULTI_VALUE_OPERATORS = ['contains any of']

// Operators that use a date-threshold input (number + unit)
export const THRESHOLD_OPERATORS = ['is within', 'is before', 'is after']

export const THRESHOLD_UNITS = ['minutes', 'hours', 'days', 'weeks']

// ─── Action categories ────────────────────────────────────────────────────────
// Verb-based taxonomy (not module-based) — matches how users think about actions

export const ACTION_MODULES = ['Assign', 'Notify', 'Update', 'Create', 'Search', 'System']

export const ACTIONS = {
  Assign: [
    { label: 'Assign to user or group',       fields: ['team_or_user'] },
    { label: 'Assign to online engineer',      fields: [] },
    { label: 'Assign to requester\'s manager', fields: [] },
    { label: 'Run auto assignment',            fields: [] },
    { label: 'Reassign based on category',     fields: [] },
  ],
  Notify: [
    { label: 'Send email to',                  fields: ['recipient', 'message'] },
    { label: 'Send Slack message to',          fields: ['channel', 'message'] },
    { label: 'Notify requester',               fields: ['message'] },
    { label: 'Notify assignee',                fields: ['message'] },
    { label: 'Notify assignee\'s manager',     fields: ['message'] },
    { label: 'Notify group',                   fields: ['team_or_user', 'message'] },
    { label: 'Send push notification to',      fields: ['recipient', 'message'] },
  ],
  Update: [
    { label: 'Set field value',                fields: ['field_name', 'field_value'] },
    { label: 'Update status to',               fields: ['status'] },
    { label: 'Set priority to',                fields: ['priority'] },
    { label: 'Set category to',                fields: ['category'] },
    { label: 'Set date field',                 fields: ['field_name', 'date_expression'] },
    { label: 'Copy field from related record', fields: ['source_field', 'target_field'] },
    { label: 'Increment field by',             fields: ['field_name', 'amount'] },
  ],
  Create: [
    { label: 'Create Problem record',          fields: ['summary'] },
    { label: 'Create Change Request',          fields: ['change_type', 'summary'] },
    { label: 'Create Incident',                fields: ['summary'] },
    { label: 'Create child ticket',            fields: ['summary'] },
    { label: 'Create Service Request',         fields: ['summary'] },
  ],
  Search: [
    { label: 'Find available asset',           fields: ['asset_type', 'department'] },
    { label: 'Look up user by field',          fields: ['field_name', 'field_value'] },
    { label: 'Find records matching',          fields: ['module', 'filter'] },
  ],
  System: [
    { label: 'Put record on hold',             fields: [] },
    { label: 'Route to Change Advisory Board', fields: [] },
    { label: 'Run sub-workflow',               fields: ['workflow'] },
    { label: 'Loop through records',           fields: ['module', 'filter'] },
    { label: 'Wait for',                       fields: ['duration', 'unit'] },
    { label: 'Flag for manual review',         fields: ['message'] },
  ],
}

// ─── Common value lists ───────────────────────────────────────────────────────

export const TEAMS = [
  'Network Support Group',
  'Hardware Support Group',
  'Application Support Group',
  'Finance IT Support Group',
  'HR IT Support Group',
  'Operations IT Support Group',
  'Sales IT Support Group',
  'Internal IT Support Group',
  'General Support Group',
  'Default Support Group',
  'Problem Management Team',
  'IT Change Management',
  'Change Advisory Board',
  'Asset Management Team',
  'On-Call Team',
  'Tier 1 Support',
  'Tier 2 Support',
  'Tier 3 Support',
  'Emergency Response Team',
  'Security Team',
  'Senior Technicians',
]

export const ROLES = [
  'Requester',
  'Assignee',
  "Assignee's Manager",
  "Requester's Manager",
  'Asset Managed By',
  'Change Approver',
  'Problem Owner',
]

export const DURATIONS = ['15 minutes', '30 minutes', '1 hour', '2 hours', '4 hours', '8 hours', '1 day', '2 days', '1 week']

// ─── Sample workflows (one per use case cluster) ──────────────────────────────

// UC1: Auto-Assign and Escalate P1 Incidents
export const SAMPLE_WORKFLOW = {
  id: 'wf-001',
  name: 'Auto-Assign P1 Incidents',
  steps: [
    {
      id: 's1', type: 'trigger',
      module: 'Incident', event: 'is created',
    },
    {
      id: 's2', type: 'filter',
      field: 'Priority', operator: 'is', value: 'P1 – Critical',
    },
    {
      id: 's3', type: 'action',
      module: 'Assign', action: 'Assign to online engineer', params: {},
    },
    {
      id: 's4', type: 'action',
      module: 'Notify', action: 'Send email to',
      params: { recipient: 'Assignee', message: 'P1 Incident assigned: {Subject}' },
    },
  ],
}

// UC2: Route Incidents by Category
export const SAMPLE_WORKFLOW_2 = {
  id: 'wf-002',
  name: 'Route Incidents by Category',
  steps: [
    { id: 's1', type: 'trigger', module: 'Incident', event: 'is created' },
    { id: 's2', type: 'condition', field: 'Category', operator: 'is', value: 'Network' },
    { id: 's3', type: 'action', module: 'Assign', action: 'Assign to user or group', params: { team_or_user: 'Network Support Group' } },
    { id: 's4', type: 'otherwise' },
    { id: 's5', type: 'condition', field: 'Category', operator: 'is', value: 'Hardware' },
    { id: 's6', type: 'action', module: 'Assign', action: 'Assign to user or group', params: { team_or_user: 'Hardware Support Group' } },
    { id: 's7', type: 'otherwise' },
    { id: 's8', type: 'action', module: 'Assign', action: 'Assign to user or group', params: { team_or_user: 'Application Support Group' } },
  ],
}

export const EMPTY_WORKFLOW = {
  id: 'wf-new',
  name: 'Untitled Workflow',
  steps: [],
}
