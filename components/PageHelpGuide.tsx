import React, { createContext, useContext, useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X, ChevronDown, ChevronRight, CheckCircle2, Info, Search, MousePointerClick, ArrowRight, BookOpen, Compass } from 'lucide-react';

export interface HelpGuideItem {
  name: string;
  badge?: string;
  purpose: string;
  howToUse: string;
}

export interface HelpGuideSection {
  title: string;
  description: string;
  items: HelpGuideItem[];
}

export interface PageGuideDefinition {
  title: string;
  summary: string;
  sections: HelpGuideSection[];
}

interface PageHelpContextValue {
  activePageKey: string;
  activePageTitle: string;
  openPageHelp: (overrideKey?: string) => void;
  closePageHelp: () => void;
  isInteractiveHelpMode: boolean;
  setIsInteractiveHelpMode: (val: boolean | ((prev: boolean) => boolean)) => void;
  mobileHeaderPortalEl: HTMLDivElement | null;
  mobileHeaderLeadingPortalEl: HTMLDivElement | null;
  hasPortaledMobileActions: boolean;
  setHasPortaledMobileActions: (val: boolean) => void;
  hideMobilePageTitle: boolean;
  setHideMobilePageTitle: (val: boolean) => void;
}

export const PageHelpContext = createContext<PageHelpContextValue>({
  activePageKey: 'PEOPLE_DASHBOARD',
  activePageTitle: 'People Dashboard',
  openPageHelp: () => {},
  closePageHelp: () => {},
  isInteractiveHelpMode: false,
  setIsInteractiveHelpMode: () => {},
  mobileHeaderPortalEl: null,
  mobileHeaderLeadingPortalEl: null,
  hasPortaledMobileActions: false,
  setHasPortaledMobileActions: () => {},
  hideMobilePageTitle: false,
  setHideMobilePageTitle: () => {},
});

export const usePageHelp = () => useContext(PageHelpContext);

export const PAGE_HELP_GUIDES: Record<string, PageGuideDefinition> = {
  PEOPLE_DASHBOARD: {
    title: 'People Dashboard',
    summary: 'Your central command center for congregation growth, demographics, attendance trends, and member engagement.',
    sections: [
      {
        title: 'Top Header & Quick Actions',
        description: 'Controls in the top bar for navigating and filtering member insights.',
        items: [
          {
            name: 'Add Member / Quick Actions',
            badge: 'Action Button',
            purpose: 'Lets you quickly add a new church member or jump directly to the directory.',
            howToUse: 'Click the action button in the top-right corner or use the floating + button on mobile.'
          },
          {
            name: 'Three-Dot Menu (⋮) & Help (?)',
            badge: 'Top Right Menu',
            purpose: 'Provides quick access to page tools, exports, and this interactive Page Guide.',
            howToUse: 'Click the ⋮ icon at the top right and tap the ? button anytime to learn what each option does.'
          }
        ]
      },
      {
        title: 'Dashboard Cards & Analytics',
        description: 'Understand what each metric card and chart represents.',
        items: [
          {
            name: 'Total Members & Active Directory',
            badge: 'KPI Card',
            purpose: 'Shows your total congregation count and breaks down Active, Visitor, and Youth members.',
            howToUse: 'Click any metric card to drill down into the filtered Member Directory.'
          },
          {
            name: 'Demographics & Age Groups',
            badge: 'Chart',
            purpose: 'Visualizes gender distribution, marital status, and age brackets across the church.',
            howToUse: 'Hover or tap on segments to see exact counts and percentages for ministry planning.'
          },
          {
            name: 'Upcoming Birthdays & Anniversaries',
            badge: 'Celebrations',
            purpose: 'Highlights members celebrating birthdays or wedding anniversaries this month.',
            howToUse: 'Click a member row to view their profile or send a greeting via the Communication Hub.'
          }
        ]
      }
    ]
  },
  MEMBERS: {
    title: 'Members & Households Directory',
    summary: 'Manage your entire church congregation, family households, attendance, custom fields, and duplicate profiles.',
    sections: [
      {
        title: 'Top Bar Controls & View Modes',
        description: 'Buttons in the top header for searching, filtering, and switching how members are displayed.',
        items: [
          {
            name: 'Search Icon (🔍)',
            badge: 'Top Action',
            purpose: 'Finds members instantly by name, phone number, email address, family name, or member ID.',
            howToUse: 'Tap the magnifying glass icon to open the search bar and type any keyword.'
          },
          {
            name: 'Filter Icon & Saved Views',
            badge: 'Top Action',
            purpose: 'Filters the directory by Member Status (Active, Visitor, Inactive), Gender, Age Group, Baptism Status, or Ministry Group.',
            howToUse: 'Tap the filter funnel icon to toggle filter criteria or save a custom view.'
          },
          {
            name: 'View Switcher (Cards / Table / Compact)',
            badge: 'Layout Toggle',
            purpose: 'Switches between visual photo cards, detailed spreadsheet table rows, or a compact list.',
            howToUse: 'Click the layout icon in the header to pick your preferred view mode.'
          },
          {
            name: 'Plus (+) Button',
            badge: 'Create',
            purpose: 'Opens the Add Member form to register a new individual or family member with international country code support.',
            howToUse: 'Click "Add Member" on desktop or tap the fixed bottom-right + button on mobile.'
          }
        ]
      },
      {
        title: 'Three-Dot Menu (⋮) Tools',
        description: 'Advanced directory maintenance, imports, exports, and duplicate resolution.',
        items: [
          {
            name: 'Find Duplicates',
            badge: 'Data Hygiene',
            purpose: 'Scans the directory for duplicate profiles sharing the same name, phone, or email.',
            howToUse: 'Open the ⋮ menu and select "Duplicates". Choose which profile to keep as Primary and whether to Archive or Delete the duplicate.'
          },
          {
            name: 'Import & Export CSV / PDF',
            badge: 'Bulk Data',
            purpose: 'Imports member lists from spreadsheets or exports your current filtered directory to CSV/PDF.',
            howToUse: 'Open the ⋮ menu and choose Import CSV, Export CSV, or Print Directory.'
          },
          {
            name: 'Bulk Select (Checkboxes)',
            badge: 'Batch Action',
            purpose: 'Allows selecting multiple members at once to assign groups, update status, or send bulk messages.',
            howToUse: 'Check the boxes on member cards/rows or choose Select All from the ⋮ menu.'
          }
        ]
      }
    ]
  },
  HOUSEHOLDS: {
    title: 'Households & Families',
    summary: 'Group individual members into family units for combined giving statements, family check-in, and pastoral care.',
    sections: [
      {
        title: 'Household Management',
        description: 'How to create and organize family units.',
        items: [
          {
            name: 'Create Household (+)',
            badge: 'Primary Action',
            purpose: 'Creates a new family unit with a Head of Household, Spouse, Children, and shared address.',
            howToUse: 'Click New Household or the + button, choose the primary contact, and link family members.'
          },
          {
            name: 'Search & Filter Families',
            badge: 'Top Bar',
            purpose: 'Quickly locate families by surname, address, or family size.',
            howToUse: 'Click the Search or Filter icons in the top bar.'
          },
          {
            name: 'Combined Giving Option',
            badge: 'Setting',
            purpose: 'Links spouse and family donations together so annual tax statements are generated per household.',
            howToUse: 'Open a household card and toggle the Combined Family Statement setting.'
          }
        ]
      }
    ]
  },
  GROUPS: {
    title: 'Groups & Ministries',
    summary: 'Organize small groups, Sunday school classes, youth fellowships, and track meeting attendance.',
    sections: [
      {
        title: 'Header Actions & Group Views',
        description: 'Tools for creating groups, tracking attendance, and viewing rosters.',
        items: [
          {
            name: 'New Group (+)',
            badge: 'Create',
            purpose: 'Sets up a new small group or fellowship with a leader, meeting schedule, location, and capacity.',
            howToUse: 'Click the + button or "New Group" button to configure group details.'
          },
          {
            name: 'Attendance & Roster',
            badge: 'Group Card',
            purpose: 'Records who attended each group session and tracks member engagement over time.',
            howToUse: 'Click on any group card to view members, assign leaders, or log a meeting attendance session.'
          },
          {
            name: 'Search & Category Filter',
            badge: 'Top Bar',
            purpose: 'Filters groups by category (Small Group, Youth, Choir, Bible Study) or meeting day.',
            howToUse: 'Use the Search and Filter icons aligned in the top header.'
          }
        ]
      }
    ]
  },
  TEAMS: {
    title: 'Volunteer Teams & Scheduling',
    summary: 'Manage service teams (Worship, Ushers, Media, Hospitality), role assignments, and volunteer rosters.',
    sections: [
      {
        title: 'Team Controls & Scheduling',
        description: 'Everything you need to organize church volunteers.',
        items: [
          {
            name: 'Create Team (+)',
            badge: 'Primary Action',
            purpose: 'Creates a new serving team with specific positions/roles and team leaders.',
            howToUse: 'Click the + button to name the team, define roles, and add volunteers.'
          },
          {
            name: 'Assign Volunteers & Roles',
            badge: 'Roster',
            purpose: 'Matches church members to specific serving positions and tracks availability.',
            howToUse: 'Open a team card and click "Add Member" to assign their role.'
          }
        ]
      }
    ]
  },
  FOLLOW_UPS: {
    title: 'Follow-Ups & Assimilation',
    summary: 'Track first-time visitors, new believers, and pastoral care outreach so no one falls through the cracks.',
    sections: [
      {
        title: 'Follow-Up Pipeline & Actions',
        description: 'How to assign, track, and complete member follow-ups.',
        items: [
          {
            name: 'New Follow-Up (+)',
            badge: 'Create',
            purpose: 'Schedules a call, visit, or coffee meeting for a visitor or member and assigns a care leader.',
            howToUse: 'Click the + button, choose the person, assign a staff/volunteer worker, and set a due date.'
          },
          {
            name: 'Status Stages (Pending / Contacted / Completed)',
            badge: 'Workflow',
            purpose: 'Shows where each person is in the care pipeline from initial contact to completion.',
            howToUse: 'Click the status button on any card to move the follow-up forward and log call notes.'
          },
          {
            name: 'Filter by Assignee or Priority',
            badge: 'Top Bar',
            purpose: 'Lets pastors and care leaders view only their assigned follow-ups or urgent items.',
            howToUse: 'Tap the Filter icon in the top bar to filter by status, worker, or date.'
          }
        ]
      }
    ]
  },
  PRAYER_REQUESTS: {
    title: 'Prayer Requests & Praise Reports',
    summary: 'Collect, pray over, and track prayer needs and answered prayers across your church community.',
    sections: [
      {
        title: 'Prayer Wall & Confidentiality Controls',
        description: 'Manage prayer needs with appropriate privacy levels.',
        items: [
          {
            name: 'Add Prayer Request (+)',
            badge: 'Create',
            purpose: 'Logs a new prayer request or praise report with privacy settings (Public, Prayer Team Only, or Pastoral Confidential).',
            howToUse: 'Tap the + button, enter the request details, and select the visibility level.'
          },
          {
            name: 'Mark as Answered / Prayed Count',
            badge: 'Card Action',
            purpose: 'Tracks how many times a request has been prayed for and celebrates answered prayers.',
            howToUse: 'Click "Prayed" or "Mark Answered" directly on any prayer card.'
          }
        ]
      }
    ]
  },
  COMMUNICATION: {
    title: 'Communication Hub',
    summary: 'Send announcements, emails, SMS/WhatsApp templates, and targeted broadcasts to groups or the whole church.',
    sections: [
      {
        title: 'Messaging & Templates',
        description: 'Compose and manage church communications.',
        items: [
          {
            name: 'New Broadcast / Message (+)',
            badge: 'Compose',
            purpose: 'Creates a message targeted to All Members, specific Ministries, or custom recipient lists.',
            howToUse: 'Click Compose, select your audience, and use the icon formatting toolbar (Bold, Italic, Lists, Links) to style your message.'
          },
          {
            name: 'Message Templates & History',
            badge: 'Tabs',
            purpose: 'Saves reusable templates for welcome emails, event reminders, and giving thank-yous.',
            howToUse: 'Switch between Compose, Templates, and Sent History using the top tabs.'
          }
        ]
      }
    ]
  },
  CUSTOM_FIELDS: {
    title: 'Custom Profile Fields',
    summary: 'Extend member profiles with church-specific fields such as Spiritual Gifts, T-Shirt Size, Background Check Date, or Cell Group.',
    sections: [
      {
        title: 'Field Builder Controls',
        description: 'Create and organize custom data fields for member profiles.',
        items: [
          {
            name: 'New Custom Field (+)',
            badge: 'Builder',
            purpose: 'Adds a Text, Dropdown, Date, Checkbox, or Number field to every member profile.',
            howToUse: 'Click the + button, choose the data type, and select which profile section it belongs to.'
          },
          {
            name: 'Required & Visibility Toggles',
            badge: 'Settings',
            purpose: 'Controls whether a field is required during member registration or visible in directory filters.',
            howToUse: 'Toggle the switches on any custom field card to adjust its behavior.'
          }
        ]
      }
    ]
  },
  EVENTS: {
    title: 'Events & Registrations',
    summary: 'Plan church services, conferences, retreats, check-ins, and paid event registrations synced with Finance.',
    sections: [
      {
        title: 'Event Management & Check-In',
        description: 'Create events, manage attendees, and sync registration fees.',
        items: [
          {
            name: 'Create Event (+)',
            badge: 'Primary Action',
            purpose: 'Sets up a single or recurring event with location, capacity, registration form, and optional ticket fee.',
            howToUse: 'Click the + button. If the event has a registration fee, select the Finance Income Category so an Event Batch is automatically created.'
          },
          {
            name: 'Attendee Check-In & QR Code',
            badge: 'Event Action',
            purpose: 'Tracks live attendance and generates QR codes for self check-in.',
            howToUse: 'Open any event card and switch to the Registrations & Check-In tab.'
          },
          {
            name: 'Calendar & List Views',
            badge: 'View Switcher',
            purpose: 'Toggles between upcoming event cards, table view, and monthly calendar layout.',
            howToUse: 'Use the view icons in the top-right header.'
          }
        ]
      }
    ]
  },
  CALENDAR: {
    title: 'Church Calendar',
    summary: 'Monthly schedule of Sunday services, special events, prayer meetings, and Sunday School exams.',
    sections: [
      {
        title: 'Calendar Navigation & Quick Jump',
        description: 'Move between months, jump back to Today, or inspect any scheduled day.',
        items: [
          {
            name: 'Today Button',
            badge: 'Quick Jump',
            purpose: 'Instantly jumps the monthly grid back to the current month and highlights today’s date.',
            howToUse: 'Click the Today button in the header or inside Page Options.'
          },
          {
            name: 'Month & Year Picker',
            badge: 'Schedule Jump',
            purpose: 'Expands inline inside Page Options so you can pick any Month and Year without closing the drawer.',
            howToUse: 'Open Page Options (⋮) and expand Month & Year to choose your target month.'
          }
        ]
      }
    ]
  },
  ADD_TRANSACTION: {
    title: 'Add Transaction',
    summary: 'Record tithes, offerings, donations, or church expenses with fund allocation and deductible processing fees.',
    sections: [
      {
        title: 'Income, Expenses & Processing Fees',
        description: 'Switch between Income and Expenses cleanly and track net deposits after gateway fees.',
        items: [
          {
            name: 'Income | Expenses Switcher',
            badge: 'Transaction Type',
            purpose: 'Full-width segmented switcher directly below Add Transaction to toggle Income vs Expense entry.',
            howToUse: 'Click Income or Expenses before filling out category, fund, and amount.'
          },
          {
            name: 'Deductible Processing Fee',
            badge: 'Fee Deduction',
            purpose: 'Automatically deducts card, UPI, or online gateway fees from the gross gift to record the exact net bank deposit.',
            howToUse: 'Enable Deductible Processing Fee, choose Amount or %, and delete or adjust anytime.'
          }
        ]
      }
    ]
  },
  PORTAL_STUDIO: {
    title: 'Portal & App Studio',
    summary: 'Design your church website and mobile member app synced live with Sermons, Google Drive Media, 66-Book Bible, Prayer Wall, Events, and Online Giving.',
    sections: [
      {
        title: 'Website & Member App Simulator',
        description: 'Preview and interact with your live member portal in iPhone, Android, Desktop, or Full-Screen Live mode.',
        items: [
          {
            name: 'Device Preview & Live Launch',
            badge: 'Live Mode',
            purpose: 'Test every member screen interactively in iPhone, Android, Desktop, or Full-Screen Live mode.',
            howToUse: 'Toggle the device buttons above the preview or click Launch Live.'
          },
          {
            name: 'Google Drive & Two-Way Ledger Sync',
            badge: 'Connected',
            purpose: 'Online donations post straight to Finance Transactions, and portal prayers sync directly to Care Prayer Requests.',
            howToUse: 'Switch across the 9 studio tabs to manage Website, App, Sermons, Media, Blogs, Bible, Prayer, Giving, and Domain.'
          }
        ]
      }
    ]
  },
  CERTIFICATES: {
    title: 'Certificate Studio & Editor',
    summary: 'Create printable and digital Baptism, Sunday School, Child Dedication, and Marriage certificates with drag-and-drop typography.',
    sections: [
      {
        title: 'Full-Screen Design Editor',
        description: 'Move, resize, rotate, group, and inline-edit every certificate text and branding block.',
        items: [
          {
            name: '12 Draggable Canvas Blocks',
            badge: 'Interactive Canvas',
            purpose: 'Every heading, recipient name, citation, Scripture quote, date, and signature moves independently with alignment snap guides.',
            howToUse: 'Click Open Editor, tap any element on the certificate, drag corner handles, or double-click text to edit directly.'
          },
          {
            name: '66-Book Bible Picker & Batch Queue',
            badge: 'Productivity',
            purpose: 'Insert Scriptures via the compact chapter/verse number grid and issue certificates to entire Sunday School groups at once.',
            howToUse: 'Select a Sunday School class or multiple members inside Recipient and click Export & Print.'
          }
        ]
      }
    ]
  },
  EMAIL_BUILDER: {
    title: 'Email Designer',
    summary: 'Build visual church newsletters, welcome emails, and announcements with reusable templates.',
    sections: [
      {
        title: 'Designer Top Actions & Preview',
        description: 'Clone, Save Template, Preview, and switch Desktop/Mobile modes right from the top bar or Page Options.',
        items: [
          {
            name: 'Desktop / Mobile Preview & Save Template',
            badge: 'Top Bar',
            purpose: 'Verifies email responsiveness before saving or sending to your congregation.',
            howToUse: 'Use the top-right actions or Page Options (⋮) to toggle Desktop/Mobile preview or save.'
          }
        ]
      }
    ]
  },
  APPOINTMENTS: {
    title: 'Pastoral Care',
    summary: 'Schedule pastoral counseling, home visits, hospital visits, bereavement care, prayer sessions, and manage pastor availability slots.',
    sections: [
      {
        title: 'Pastoral Care & Status Controls',
        description: 'Book pastoral care visits, update colored status pills, and configure availability.',
        items: [
          {
            name: 'Status Buttons (Booked / Completed / Cancelled)',
            badge: 'Color-Coded Status',
            purpose: 'Clearly indicates session status: Booked (Blue), Completed (Green), and Cancelled (Red).',
            howToUse: 'Open any pastoral care card and click Booked, Completed, or Cancelled to update its status immediately.'
          },
          {
            name: 'Tabs: Upcoming, Past & Care Types',
            badge: 'Navigation',
            purpose: 'Separates upcoming scheduled pastoral visits, completed/past history, and Care & Visit Types.',
            howToUse: 'Use the top tabs to switch between scheduled sessions and configuring pastor time slots.'
          },
          {
            name: 'New Pastoral Care (+)',
            badge: 'Booking',
            purpose: 'Books a pastoral care visit or counseling session for a member with a lead pastor, assisting elder/care team member, confidential notes, and follow-up reminders.',
            howToUse: 'Click the + button to book a pastoral care session or define a new care session type.'
          }
        ]
      }
    ]
  },
  SERVICE_PLAN: {
    title: 'Service Plan & Worship Order',
    summary: 'Plan Sunday and midweek service orders, manage the worship song library with keys/BPM/lyrics, schedule band and volunteers, and sync with your external Worship Charts mobile app.',
    sections: [
      {
        title: 'Service Plans & Songs Library',
        description: 'Build ordered service timelines and manage worship songs.',
        items: [
          {
            name: 'Service Order Timeline',
            badge: 'Service Plans Tab',
            purpose: 'Organizes each service into timed slots (Worship, Prayer, Announcements, Sermon, Communion, Altar Call) with assigned leads and song keys.',
            howToUse: 'Select or create a Service Plan and add slots or insert songs directly from the Song Library.'
          },
          {
            name: 'Songs & Lyrics Catalog',
            badge: 'Songs Tab',
            purpose: 'Stores worship songs with original key, key transposer, BPM, time signature, CCLI number, and structured lyrics/chords.',
            howToUse: 'Switch to Songs & Lyrics to add songs, transpose keys, or insert a song into an upcoming service.'
          },
          {
            name: 'Charts App Sync (JSON Bridge)',
            badge: 'Sync Tab',
            purpose: 'Exports and imports standardized JSON bundles so your external mobile Worship Charts app stays in sync with scheduled services and songs.',
            howToUse: 'Open Charts App Sync to copy or download the JSON payload or import an updated bundle.'
          }
        ]
      }
    ]
  },
  TASKS: {
    title: 'Tasks & Ministry Projects',
    summary: 'Coordinate staff and volunteer to-dos, service preparation checklists, and ministry projects.',
    sections: [
      {
        title: 'Task Views, Statuses & Priorities',
        description: 'How to organize, prioritize, and complete church tasks.',
        items: [
          {
            name: 'All Tasks / My Tasks / Projects Tabs',
            badge: 'Top Tabs',
            purpose: 'Filters tasks across the whole team, items assigned specifically to you, or grouped by Ministry Project.',
            howToUse: 'Click the full-width tabs at the top of the workspace to switch views.'
          },
          {
            name: 'Task Status (Open / In Progress / Completed)',
            badge: 'Color-Coded Status',
            purpose: 'Tracks progress with clear colors: Open (Neutral), In Progress (Blue), and Completed (Green).',
            howToUse: 'Open any task detail or click the status badge to transition the task.'
          },
          {
            name: 'Priority Selector (Low / Medium / High / Urgent)',
            badge: 'Interactive Priority',
            purpose: 'Lets you change task urgency at any time so critical Sunday or event items stay on top.',
            howToUse: 'Click the priority button inside any task to switch between Low, Medium, High, and Urgent.'
          }
        ]
      }
    ]
  },
  FORMS: {
    title: 'Forms & Submissions',
    summary: 'Build custom online forms for visitor connection cards, baptism signups, volunteer applications, and prayer requests.',
    sections: [
      {
        title: 'Form Builder & Member Verification',
        description: 'Create forms and verify submissions into the Member Directory.',
        items: [
          {
            name: 'New Form (+)',
            badge: 'Builder',
            purpose: 'Creates a shareable form with custom fields, public link, and QR code.',
            howToUse: 'Click the + button to launch the form builder and add fields.'
          },
          {
            name: 'Verify & Add to Members',
            badge: 'Submissions Tab',
            purpose: 'Reviews incoming form submissions and converts new visitors directly into verified Member profiles without duplicates.',
            howToUse: 'Open a form submission and click "Verify & Add to Members" to create or link their member record.'
          }
        ]
      }
    ]
  },
  FINANCE_DASHBOARD: {
    title: 'Finance Dashboard',
    summary: 'Real-time overview of church income, expenses, net cash flow, fund balances, and monthly giving trends.',
    sections: [
      {
        title: 'Financial Metrics & Quick Actions',
        description: 'Understand your church financial health at a glance.',
        items: [
          {
            name: 'Income, Expenses & Net Balance Cards',
            badge: 'KPI Summary',
            purpose: 'Displays total tithes/offerings, operational expenses, and net surplus/deficit for the selected period.',
            howToUse: 'Use the date range filter in the top bar to compare This Month, Quarter, or Year-to-Date.'
          },
          {
            name: 'Fund & Account Breakdown',
            badge: 'Charts',
            purpose: 'Shows how money is distributed across designated Funds (General, Missions, Building) and Bank Accounts.',
            howToUse: 'Click on a fund or account to drill into its transaction ledger.'
          }
        ]
      }
    ]
  },
  TRANSACTIONS: {
    title: 'Transactions Ledger',
    summary: 'Record and audit all church income (tithes, offerings, event fees) and expenses with receipts, categories, funds, and bank accounts.',
    sections: [
      {
        title: 'Top Bar & Recording Transactions',
        description: 'Search, filter, export, and add income or expense entries.',
        items: [
          {
            name: 'Add Transaction (+)',
            badge: 'Primary Action',
            purpose: 'Records a new Income donation or Expense payment linked to a Category, Fund, Bank Account, Payment Method, and Donor/Payee.',
            howToUse: 'Click "Add Transaction" on desktop or the bottom-right + button on mobile.'
          },
          {
            name: 'Search, Filter & Date Range',
            badge: 'Top Bar',
            purpose: 'Filters transactions by Type (Income/Expense), Category, Fund, Bank Account, Batch, or Date Range.',
            howToUse: 'Click the Search or Filter icon in the top header to narrow down the ledger.'
          },
          {
            name: 'Import CSV & Export Reports (⋮)',
            badge: 'Three-Dot Menu',
            purpose: 'Imports bank/giving CSV files, exports filtered ledgers to Excel/PDF, or manages bulk actions.',
            howToUse: 'Open the ⋮ menu at the top right to access Import, Export, and Page Help.'
          }
        ]
      }
    ]
  },
  BATCHES: {
    title: 'Giving Batches',
    summary: 'Group Sunday offerings, check deposits, and event registrations into countable batches for accurate bank reconciliation.',
    sections: [
      {
        title: 'Batch Lifecycle Controls',
        description: 'Create, count, and close offering batches.',
        items: [
          {
            name: 'New Batch (+)',
            badge: 'Create',
            purpose: 'Opens a new offering batch with an expected total, default fund, and deposit date.',
            howToUse: 'Click the + button to start a Sunday Service or Event offering batch.'
          },
          {
            name: 'Open vs. Closed / Reconciled Status',
            badge: 'Control',
            purpose: 'Open batches allow adding/editing donations; closing a batch locks totals so they match your bank deposit slip.',
            howToUse: 'Click into any batch to add multi-row donor entries and click "Close Batch" when finalized.'
          }
        ]
      }
    ]
  },
  FUNDS: {
    title: 'Designated Funds',
    summary: 'Track restricted and unrestricted church funds (General Fund, Building Fund, Missions, Benevolence) with fund accounting integrity.',
    sections: [
      {
        title: 'Fund Management & Transfers',
        description: 'Monitor fund balances, goals, and inter-fund transfers.',
        items: [
          {
            name: 'Add Fund (+)',
            badge: 'Create',
            purpose: 'Creates a new accounting fund with an opening balance, optional target goal, and tax-deductible setting.',
            howToUse: 'Click the + button to define a new restricted or general fund.'
          },
          {
            name: 'Inter-Fund Transfer',
            badge: 'Action',
            purpose: 'Moves money between funds (e.g., General to Missions) while maintaining a complete audit trail.',
            howToUse: 'Use the Transfer button in the top actions or ⋮ menu.'
          }
        ]
      }
    ]
  },
  BANK_ACCOUNTS: {
    title: 'Bank & Cash Accounts',
    summary: 'Manage checking accounts, savings accounts, petty cash boxes, and payment processor clearing accounts.',
    sections: [
      {
        title: 'Account Controls',
        description: 'Track real-world where your church money is held.',
        items: [
          {
            name: 'Add Account (+)',
            badge: 'Create',
            purpose: 'Adds a bank account or cash ledger with starting balance and account details.',
            howToUse: 'Click the + button to register a new bank or cash account. All balance modifications are tracked in the Audit Log.'
          },
          {
            name: 'Account Transfers & Ledger',
            badge: 'Action',
            purpose: 'Views all deposits and withdrawals for a specific bank account or records a transfer between accounts.',
            howToUse: 'Click any bank account card to inspect its transaction history.'
          }
        ]
      }
    ]
  },
  RECONCILIATION: {
    title: 'Bank Reconciliation',
    summary: 'Match your church ledger transactions against monthly bank statements to verify every penny is accounted for.',
    sections: [
      {
        title: 'Reconciliation Workflow',
        description: 'Step-by-step statement matching.',
        items: [
          {
            name: 'Statement Ending Date & Balance',
            badge: 'Setup',
            purpose: 'Sets the target ending balance from your official bank statement.',
            howToUse: 'Select the Bank Account, enter the statement ending balance, and check off cleared transactions until the Difference reaches $0.00.'
          }
        ]
      }
    ]
  },
  WORKFLOW: {
    title: 'Financial Workflow Map',
    summary: 'Visual accounting map showing how Categories and Payment Methods route into Funds and Bank Accounts.',
    sections: [
      {
        title: 'Mapping Rules & Automation',
        description: 'Understand locked accounting rules vs. customizable default mappings.',
        items: [
          {
            name: 'Category-to-Fund & Method-to-Bank Mapping',
            badge: 'Automation',
            purpose: 'Automatically selects the right Fund and Bank Account when recording a transaction based on the chosen Category or Payment Method.',
            howToUse: 'Click on a Category or Payment Method node to link its default target Fund or Bank Account.'
          }
        ]
      }
    ]
  },
  CATEGORIES: {
    title: 'Income & Expense Categories',
    summary: 'Organize your chart of accounts with Income Categories (Tithes, Offerings, Event Fees) and Expense Categories (Utilities, Salaries, Outreach).',
    sections: [
      {
        title: 'Category Controls',
        description: 'Manage income and expense classifications.',
        items: [
          {
            name: 'Add Category (+)',
            badge: 'Create',
            purpose: 'Creates a new Income or Expense category and optionally links it to a default Fund.',
            howToUse: 'Click the + button, choose Income or Expense, and enter the category name.'
          }
        ]
      }
    ]
  },
  PAYMENT_METHODS: {
    title: 'Payment Methods',
    summary: 'Configure accepted payment channels such as Cash, Check, Bank Transfer, UPI, Card, and Online Giving.',
    sections: [
      {
        title: 'Payment Method Controls',
        description: 'Manage how donations and expenses are paid.',
        items: [
          {
            name: 'Add Payment Method (+)',
            badge: 'Create',
            purpose: 'Adds a payment method so transactions can be filtered and reconciled by channel.',
            howToUse: 'Click the + button to add a new payment method.'
          }
        ]
      }
    ]
  },
  PAYEES: {
    title: 'Donors & Vendors (Payees)',
    summary: 'Manage external vendors, utility companies, contractors, and financial payees/donors linked to transactions.',
    sections: [
      {
        title: 'Payee & Donor Directory',
        description: 'Track who receives expense payments or contributes donations.',
        items: [
          {
            name: 'Add Payee / Vendor (+)',
            badge: 'Create',
            purpose: 'Creates a vendor or payee record with contact phone (including country code), email, and tax/account notes.',
            howToUse: 'Click the + button to register a new vendor or payee.'
          }
        ]
      }
    ]
  },
  BUDGETS: {
    title: 'Church Budgets & Forecasting',
    summary: 'Set annual or monthly budgets per category and track actual spending vs. planned allocations.',
    sections: [
      {
        title: 'Budget Planning Controls',
        description: 'Monitor budget utilization and variance.',
        items: [
          {
            name: 'Set / Edit Budget Allocations',
            badge: 'Planning',
            purpose: 'Defines target amounts for each Income and Expense category to prevent overspending.',
            howToUse: 'Click Edit Budget or the + button to set monthly or annual category targets.'
          }
        ]
      }
    ]
  },
  STATEMENTS: {
    title: 'Donor Giving Statements',
    summary: 'Generate official annual or quarterly tax-deductible contribution statements for individuals and households.',
    sections: [
      {
        title: 'Statement Generator',
        description: 'Create, print, or email donor tax receipts.',
        items: [
          {
            name: 'Filter by Year & Donor / Household',
            badge: 'Generator',
            purpose: 'Compiles all tax-deductible donations for a selected calendar year with church logo and signature.',
            howToUse: 'Select the tax year, choose Individual or Household statements, and click Print or Export PDF.'
          }
        ]
      }
    ]
  },
  REPORTS: {
    title: 'Financial Reports',
    summary: 'Generate Income & Expense statements, Fund Balance reports, and Category breakdowns for board meetings.',
    sections: [
      {
        title: 'Report Controls',
        description: 'Filter and export detailed accounting reports.',
        items: [
          {
            name: 'Date Range & Report Type',
            badge: 'Filter',
            purpose: 'Switches between Income Statement, Fund Summary, and Monthly Comparison views.',
            howToUse: 'Use the top filter controls and export via the ⋮ menu.'
          }
        ]
      }
    ]
  },
  OVERALL_REPORT: {
    title: 'Executive Overall Report',
    summary: 'All-in-one executive summary combining People growth, Attendance, Pastoral Care, Events, and Financial performance.',
    sections: [
      {
        title: 'Executive Filters & Drill-Downs',
        description: 'Navigate cross-ministry analytics.',
        items: [
          {
            name: 'Period Filter Icon & Export (⋮)',
            badge: 'Top Bar',
            purpose: 'Filters the entire church health report by time period and prints/exports board-ready summaries.',
            howToUse: 'Use the Filter icon and ⋮ menu in the single-line top header.'
          }
        ]
      }
    ]
  },
  NOTIFICATIONS: {
    title: 'Notifications & Automated Alerts',
    summary: 'Stay on top of upcoming birthdays, wedding anniversaries, follow-up due dates, task reminders, and custom alerts.',
    sections: [
      {
        title: 'Notification Tabs & Settings',
        description: 'Manage alerts and automated schedules.',
        items: [
          {
            name: 'All / Unread / Birthdays / Reminders Tabs',
            badge: 'Filter Tabs',
            purpose: 'Filters notifications by category so you can focus on urgent tasks or member celebrations.',
            howToUse: 'Tap any tab to filter your feed, or click "Mark All Read" to clear unread badges.'
          },
          {
            name: 'Notification Settings (Gear Icon)',
            badge: 'Configuration',
            purpose: 'Configures which automated alerts are enabled, advance notice days, and custom recurring reminders.',
            howToUse: 'Click the Settings gear icon in the top right to toggle alert rules.'
          }
        ]
      }
    ]
  },
  SETTINGS: {
    title: 'System Settings & Audit Log',
    summary: 'Configure your Church Profile, Instant Join QR Code, Currency, Theme Appearance, Security Audit Log, and Data Backups.',
    sections: [
      {
        title: 'Settings Sections',
        description: 'What each tab in Settings controls and why it is used.',
        items: [
          {
            name: 'Church Profile & Google Maps Location',
            badge: 'Profile Tab',
            purpose: 'Sets your church name, logo, address, pastor details, and Google Maps link used on receipts and the Instant Join page.',
            howToUse: 'Update your church details and click Save Changes.'
          },
          {
            name: 'Church QR Code & Instant Member Join',
            badge: 'QR Portal',
            purpose: 'Opens a full-screen welcome display with your church logo, interactive map, QR code, and instant visitor/member self-registration portal.',
            howToUse: 'Click "Launch Full-Screen QR Welcome Portal" in the Church Profile tab to display on a lobby screen or share with guests.'
          },
          {
            name: 'Audit Log Tab',
            badge: 'Security & Compliance',
            purpose: 'Automatically records sensitive actions including deleting transactions, modifying bank balances, merging/deleting members, and changing settings.',
            howToUse: 'Open the "Audit Log" tab in Settings to filter events by module, search details, or export the security log.'
          },
          {
            name: 'Backup, Restore & Reset',
            badge: 'Data Management',
            purpose: 'Exports a complete JSON backup of your church database or restores from a previous backup file.',
            howToUse: 'Go to the Data & Backup tab to download a full snapshot.'
          }
        ]
      }
    ]
  },
  IMPORT_EXPORT: {
    title: 'Import & Export (ChMeetings Compatible)',
    summary: 'Import or export People, Giving, Teams, Events, and Follow-Ups using ChMeetings, ChurchTrac, Planning Center, Tithe.ly, Breeze, or Standard CSV.',
    sections: [
      {
        title: 'Import & Export Controls',
        description: 'Move church data cleanly in or out of your system.',
        items: [
          {
            name: 'Module Selector (People, Giving, Teams, Events, Follow-Ups)',
            badge: 'Module',
            purpose: 'Switches which church data module you are importing or exporting.',
            howToUse: 'Tap any module card at the top to load its fields and templates.'
          },
          {
            name: 'Platform Preset (ChMeetings, ChurchTrac, etc.)',
            badge: 'Preset',
            purpose: 'Automatically recognizes column headers from ChMeetings and other church platforms.',
            howToUse: 'Select your source platform from the custom dropdown before uploading your CSV file.'
          },
          {
            name: 'Inline + Custom Field on Unmatched Columns',
            badge: 'Smart Match',
            purpose: 'When an uploaded CSV has an external column not yet in our app, an inline + button lets you create and rename a custom field right on that row.',
            howToUse: 'Upload a CSV, locate any Unmatched external column, and click the + Add Custom Field button to create, rename, and connect it immediately.'
          },
          {
            name: 'CSV Template & Export CSV',
            badge: 'Action',
            purpose: 'Downloads a ready-to-fill CSV template or exports all active records.',
            howToUse: 'Click CSV Template in the header or switch to Export mode.'
          }
        ]
      }
    ]
  },

  SUNDAY_SCHOOL: {
    title: 'Sunday School & Kids Ministry Guide',
    summary: 'Manage age-graded classes, teachers & mentors, multi-language Bible memory verses, homework attachments, parent check-in codes, 3-term academic exams, and permanent student awards.',
    sections: [
      {
        title: 'Classes, Roster & Enrollment',
        description: 'Organize Beginner, Primary, Junior, Teen, and Youth classes with teachers and mentors.',
        items: [
          {
            name: 'Enroll Student (Full-Screen Members Picker)',
            badge: 'Roster',
            purpose: 'Enrolls children and teens from Church Members with automatic Under-18 & Age Range filtering and parent contact routing.',
            howToUse: 'Click the Enroll Student icon on desktop or the bottom-right + button on mobile, filter by age, verify phone/parent contact, and enroll.'
          },
          {
            name: 'Class 3-Dot Menu & Student Row 3-Dot Menu',
            badge: 'Actions',
            purpose: 'Keeps class cards and rosters clean by grouping Edit/Delete Class and Student Call/WhatsApp/SMS/Email/Message/Remove inside tidy 3-dot menus.',
            howToUse: 'Click ⋮ on the class header or on any student row to message them in Communication Hub or manage enrollment.'
          }
        ]
      },
      {
        title: 'Homework, Multi-Language Bible Lookup & Academic Terms',
        description: 'Assign weekly lessons with automatic Indian/English Bible verses, file uploads, and 3-term exam sync.',
        items: [
          {
            name: 'Multi-Language Bible Memory Verse Picker',
            badge: 'Bible Lookup',
            purpose: 'Automatically fills the full memory verse in Tamil, Malayalam, Hindi, Telugu, Kannada, Punjabi, Gujarati, Marathi, Bengali, Odia, or English (KJV/NKJV/NIV).',
            howToUse: 'In Add Homework, choose the language, pick Book → Chapter → Verse (or search), and the verse text auto-fills immediately.'
          },
          {
            name: '3-Term Academic Year & Calendar Exam Sync',
            badge: 'Academic Year',
            purpose: 'Structures the year into 3 custom month terms (Mid-Term, Half-Yearly, Final) and syncs scheduled exams directly to the main Church Calendar.',
            howToUse: 'Toggle Academic Year in Homework or Badges, customize the months for each term, and schedule an exam to sync with Calendar.'
          },
          {
            name: 'Permanent Student Awards (1st, 2nd, 3rd Marks) & Birthday Greetings',
            badge: 'Awards & Care',
            purpose: 'Awards 1st, 2nd, or 3rd Marks and custom badges that stay permanently on the student Member profile, plus 1-click Birthday Greetings via Communication Hub.',
            howToUse: 'Open Badges & Birthday to award a permanent badge or click Send Greeting to open Communication Hub with a Back to Sunday School button.'
          }
        ]
      }
    ]
  }
};

const DEFAULT_GUIDE: PageGuideDefinition = {
  title: 'Page Guide & Quick Help',
  summary: 'Learn how to use the tools, filters, and actions on this page.',
  sections: [
    {
      title: 'Top Header Controls',
      description: 'Standard navigation and action controls available in the top bar.',
      items: [
        {
          name: 'Search & Filter Icons',
          badge: 'Top Bar',
          purpose: 'Quickly find records by keyword or narrow down the view using custom criteria.',
          howToUse: 'Tap the Search magnifying glass or Filter funnel icon in the top-right area.'
        },
        {
          name: 'Primary Action (+) Button',
          badge: 'Create',
          purpose: 'Creates a new record in the current module.',
          howToUse: 'Click the primary action button in the top header on desktop or the fixed bottom-right + button on mobile.'
        },
        {
          name: 'Three-Dot Menu (⋮) & Help (?)',
          badge: 'Options & Help',
          purpose: 'Provides quick access to bulk actions, exports, view options, and this contextual help guide.',
          howToUse: 'Click the ⋮ button in the top-right corner of any page.'
        }
      ]
    }
  ]
};

export const PageHelpGuideModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  pageKey: string;
  pageTitle: string;
}> = ({ isOpen, onClose, pageKey, pageTitle }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedSections, setExpandedSections] = useState<Record<number, boolean>>({ 0: true, 1: true, 2: true });

  if (!isOpen || typeof document === 'undefined') return null;

  const guide = PAGE_HELP_GUIDES[pageKey] || {
    ...DEFAULT_GUIDE,
    title: `${pageTitle || 'Page'} Guide & Help`,
  };

  const filteredSections = guide.sections
    .map((sec) => ({
      ...sec,
      items: sec.items.filter(
        (item) =>
          !searchQuery.trim() ||
          item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          item.purpose.toLowerCase().includes(searchQuery.toLowerCase()) ||
          item.howToUse.toLowerCase().includes(searchQuery.toLowerCase())
      ),
    }))
    .filter((sec) => sec.items.length > 0);

  const toggleSection = (idx: number) => {
    setExpandedSections((prev) => ({ ...prev, [idx]: prev[idx] === undefined ? false : !prev[idx] }));
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[10050] flex items-center justify-center p-3 sm:p-5 bg-black/55 backdrop-blur-xs animate-fade-in"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[88vh] rounded-2xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 text-velaza-900 dark:text-white shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-velaza-100 dark:border-neutral-800 flex items-start justify-between gap-3 shrink-0">
          <div className="flex items-start gap-3 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-velaza-100 dark:bg-emerald-950/60 border border-velaza-200 dark:border-emerald-800/50 text-velaza-800 dark:text-emerald-400 flex items-center justify-center shrink-0 mt-0.5">
              <BookOpen className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <h2 className="text-base font-semibold tracking-tight text-velaza-900 dark:text-white truncate">
                {guide.title}
              </h2>
              <p className="text-xs text-velaza-600 dark:text-neutral-300 mt-0.5 leading-relaxed">
                {guide.summary}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-velaza-500 dark:text-neutral-400 hover:text-velaza-900 dark:hover:text-white hover:bg-velaza-50 dark:hover:bg-neutral-800 transition-colors shrink-0 cursor-pointer"
            title="Close guide"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Overview Strip */}
        <div className="px-5 py-3 border-b border-velaza-100 dark:border-neutral-800 bg-velaza-50/70 dark:bg-neutral-800/40 shrink-0">
          <div className="flex items-center justify-between gap-2 mb-2">
            <span className="text-xs font-semibold text-velaza-600 dark:text-neutral-300 flex items-center gap-1.5">
              <Compass className="w-3.5 h-3.5 text-velaza-800 dark:text-emerald-400" />
              <span>How this page works</span>
            </span>
            <span className="text-xs text-velaza-500 dark:text-neutral-400 tabular-nums">
              {guide.sections.length} {guide.sections.length === 1 ? 'area' : 'areas'}
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 items-center">
            {guide.sections.slice(0, 3).map((sec, idx) => (
              <div
                key={sec.title}
                className="relative p-2.5 rounded-xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 flex items-center gap-2"
              >
                <span className="w-6 h-6 rounded-lg bg-velaza-100 dark:bg-emerald-950/60 text-velaza-800 dark:text-emerald-400 text-xs font-semibold flex items-center justify-center shrink-0 tabular-nums">
                  {idx + 1}
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-velaza-900 dark:text-white truncate">
                    {sec.title}
                  </p>
                  <p className="text-xs text-velaza-500 dark:text-neutral-400 truncate">
                    {sec.items.length} {sec.items.length === 1 ? 'control' : 'controls'}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Search Bar */}
        <div className="px-5 py-3 border-b border-velaza-100 dark:border-neutral-800 bg-white dark:bg-neutral-900 shrink-0">
          <div className="relative">
            <Search className="w-4 h-4 text-velaza-400 dark:text-neutral-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search buttons, settings, or features on this page..."
              className="w-full pl-9 pr-4 py-2 text-sm rounded-xl bg-velaza-50/70 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 text-velaza-900 dark:text-white placeholder:text-velaza-400 dark:placeholder:text-neutral-500 focus:outline-none focus:border-velaza-600 dark:focus:border-emerald-500"
            />
          </div>
        </div>

        {/* Content Body */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-3.5 flex-1 custom-scrollbar">
          {filteredSections.length === 0 ? (
            <div className="text-center py-8 text-velaza-500 dark:text-neutral-400 text-sm">
              No guide items match "{searchQuery}".
            </div>
          ) : (
            filteredSections.map((section, sIdx) => {
              const isExpanded = expandedSections[sIdx] !== false;
              return (
                <div
                  key={section.title}
                  className="rounded-xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => toggleSection(sIdx)}
                    className="w-full px-4 py-3 flex items-center justify-between gap-2 text-left bg-velaza-50/70 dark:bg-neutral-800/50 hover:bg-velaza-100/70 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
                  >
                    <div>
                      <h3 className="text-sm font-semibold text-velaza-900 dark:text-white flex items-center gap-2">
                        <Compass className="w-3.5 h-3.5 text-velaza-800 dark:text-emerald-400 shrink-0" />
                        <span>{section.title}</span>
                      </h3>
                      <p className="text-xs text-velaza-600 dark:text-neutral-300 mt-0.5">
                        {section.description}
                      </p>
                    </div>
                    {isExpanded ? (
                      <ChevronDown className="w-4 h-4 text-velaza-500 dark:text-neutral-400 shrink-0" />
                    ) : (
                      <ChevronRight className="w-4 h-4 text-velaza-500 dark:text-neutral-400 shrink-0" />
                    )}
                  </button>

                  {isExpanded && (
                    <div className="divide-y divide-velaza-100 dark:divide-neutral-800">
                      {section.items.map((item) => (
                        <div key={item.name} className="p-3.5 sm:p-4 hover:bg-velaza-50/60 dark:hover:bg-neutral-800/40 transition-colors space-y-2">
                          <div className="flex items-center justify-between gap-2 flex-wrap">
                            <span className="text-sm font-semibold text-velaza-900 dark:text-white flex items-center gap-1.5">
                              <CheckCircle2 className="w-3.5 h-3.5 text-velaza-800 dark:text-emerald-400 shrink-0" />
                              <span>{item.name}</span>
                            </span>
                            {item.badge && (
                              <span className="text-xs font-medium px-2 py-0.5 rounded-md bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 text-velaza-600 dark:text-neutral-300">
                                {item.badge}
                              </span>
                            )}
                          </div>

                          <p className="text-xs text-velaza-600 dark:text-neutral-300 leading-relaxed">
                            <strong className="font-semibold text-velaza-900 dark:text-white">What it does: </strong>
                            {item.purpose}
                          </p>
                          <p className="text-xs text-velaza-500 dark:text-neutral-400 leading-relaxed flex items-start gap-1.5">
                            <Info className="w-3.5 h-3.5 text-velaza-800 dark:text-emerald-400 shrink-0 mt-0.5" />
                            <span>
                              <strong className="font-semibold text-velaza-700 dark:text-neutral-200">How to use: </strong>
                              {item.howToUse}
                            </span>
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-velaza-100 dark:border-neutral-800 bg-velaza-50/70 dark:bg-neutral-800/40 flex items-center justify-between gap-3 shrink-0">
          <span className="text-xs text-velaza-600 dark:text-neutral-300">
            Tip: Open <strong>Interactive guide</strong> in Page options to inspect controls directly.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-semibold transition-colors cursor-pointer"
          >
            Got it
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};

interface InspectedElementInfo {
  label: string;
  what: string;
  how: string;
  why: string;
  step1: string;
  step2: string;
  step3: string;
  x: number;
  y: number;
}

function buildVisualHelpForElement(el: HTMLElement, pageKey: string): Omit<InspectedElementInfo, 'x' | 'y'> {
  const rawLabel =
    el.getAttribute('aria-label') ||
    el.getAttribute('title') ||
    el.innerText?.trim().split('\n')[0] ||
    (el as HTMLInputElement).placeholder ||
    'Control';
  const cleanLabel = rawLabel.replace(/\s+/g, ' ').trim().slice(0, 48) || 'Page Control';
  const lower = cleanLabel.toLowerCase();

  // Check if current page guide has a matching item
  const guide = PAGE_HELP_GUIDES[pageKey];
  if (guide) {
    for (const sec of guide.sections) {
      for (const item of sec.items) {
        const itemLower = item.name.toLowerCase();
        if (
          (lower.length >= 3 && itemLower.includes(lower)) ||
          (lower.includes('search') && itemLower.includes('search')) ||
          (lower.includes('filter') && itemLower.includes('filter')) ||
          (lower.includes('duplicate') && itemLower.includes('duplicate')) ||
          (lower.includes('export') && itemLower.includes('export')) ||
          (lower.includes('import') && itemLower.includes('import')) ||
          ((lower.includes('add') || lower === '+') && (itemLower.includes('plus') || itemLower.includes('add') || itemLower.includes('new') || itemLower.includes('create')))
        ) {
          return {
            label: item.name,
            what: item.purpose,
            how: item.howToUse,
            why: `Speeds up ${guide.title.toLowerCase()} workflows with 1 click.`,
            step1: 'Tap / Click',
            step2: item.badge || 'Configure',
            step3: 'Saved Instantly',
          };
        }
      }
    }
  }

  if (lower.includes('search')) {
    return {
      label: 'Instant Search',
      what: 'Finds matching records by name, phone, email, or keyword.',
      how: 'Type any keyword to filter the list in real time.',
      why: 'Locates any member or record in under a second.',
      step1: 'Tap Search',
      step2: 'Type Keyword',
      step3: 'Instant Match',
    };
  }
  if (lower.includes('filter')) {
    return {
      label: 'Smart Filter',
      what: 'Narrows down records by status, category, date, or group.',
      how: 'Tap to open filter chips and select criteria.',
      why: 'Focuses your view on the exact segment you need.',
      step1: 'Open Filter',
      step2: 'Pick Criteria',
      step3: 'Focused View',
    };
  }
  if (lower.includes('page options') || lower.includes('more') || lower === '⋮') {
    return {
      label: 'Three-Dot Menu (⋮) & Help',
      what: 'Opens page options, column settings, exports, and help tools.',
      how: 'Click ⋮ to access extra tools or toggle Interactive Guide Mode.',
      why: 'Keeps advanced options tidy and accessible.',
      step1: 'Tap ⋮ Menu',
      step2: 'Pick Tool / ?',
      step3: 'Done',
    };
  }
  if (lower.includes('add') || lower.includes('new') || lower.includes('create') || lower === '+') {
    return {
      label: cleanLabel === '+' ? 'Quick Create (+)' : cleanLabel,
      what: 'Opens the creation form to add a new record to this section.',
      how: 'Click or tap to fill in details and save.',
      why: 'Adds new church records without leaving your current view.',
      step1: 'Tap + Button',
      step2: 'Enter Details',
      step3: 'Save Record',
    };
  }
  if (lower.includes('export') || lower.includes('csv') || lower.includes('pdf')) {
    return {
      label: cleanLabel,
      what: 'Downloads or exports records as a clean CSV or PDF file.',
      how: 'Click once to generate and download the file.',
      why: 'Makes reporting, backups, and ChMeetings migration effortless.',
      step1: 'Click Export',
      step2: 'Build File',
      step3: 'Download Ready',
    };
  }
  if (lower.includes('template')) {
    return {
      label: cleanLabel,
      what: 'Loads a pre-built template so you do not have to type from scratch.',
      how: 'Select a template from the dropdown to auto-fill the composer.',
      why: 'Saves time and keeps church communication consistent.',
      step1: 'Open Dropdown',
      step2: 'Pick Template',
      step3: 'Auto-Filled',
    };
  }

  return {
    label: cleanLabel,
    what: `Interactive ${el.tagName === 'INPUT' || el.tagName === 'SELECT' ? 'field' : 'action'} for "${cleanLabel}".`,
    how: el.tagName === 'INPUT' ? 'Tap and type to enter value.' : 'Click or tap to activate this option.',
    why: 'Helps you manage church operations quickly and accurately.',
    step1: 'Select Option',
    step2: 'Apply Action',
    step3: 'Updated View',
  };
}

export const InteractiveHelpOverlay: React.FC = () => {
  const { isInteractiveHelpMode, setIsInteractiveHelpMode, activePageKey } = usePageHelp();
  const [inspected, setInspected] = useState<InspectedElementInfo | null>(null);

  useEffect(() => {
    if (!isInteractiveHelpMode) {
      setInspected(null);
      return;
    }

    const findInteractiveTarget = (target: EventTarget | null): HTMLElement | null => {
      if (!(target instanceof Element)) return null;
      if (target.closest('[data-help-ignore="true"]')) return null;
      const matched = target.closest(
        'button, a, [role="button"], [role="tab"], [role="switch"], select, input'
      );
      return matched instanceof HTMLElement ? matched : null;
    };

    const inspectElement = (el: HTMLElement) => {
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) return;
      const info = buildVisualHelpForElement(el, activePageKey);
      const cardWidth = 304;
      const cardHeight = 215;
      const clampedX = Math.min(
        Math.max(rect.left + rect.width / 2 - cardWidth / 2, 12),
        Math.max(12, window.innerWidth - cardWidth - 12)
      );
      const belowY = rect.bottom + 10;
      const clampedY =
        belowY + cardHeight > window.innerHeight
          ? Math.max(12, rect.top - cardHeight - 10)
          : belowY;
      setInspected({
        ...info,
        x: clampedX,
        y: clampedY,
      });
    };

    const handlePointerOver = (e: PointerEvent) => {
      if (e.pointerType === 'touch' || window.innerWidth < 1024) return;
      const el = findInteractiveTarget(e.target);
      if (!el) return;
      inspectElement(el);
    };

    const handlePointerOut = (e: PointerEvent) => {
      if (e.pointerType === 'touch' || window.innerWidth < 1024) return;
      const next = e.relatedTarget as EventTarget | null;
      if (next instanceof Element && next.closest('[data-help-ignore="true"]')) return;
      if (!findInteractiveTarget(next)) {
        setInspected(null);
      }
    };

    const handleClickCapture = (e: MouseEvent) => {
      const target = e.target;
      if (target instanceof Element && target.closest('[data-help-ignore="true"]')) return;
      const el = findInteractiveTarget(target);
      if (!el) {
        setInspected(null);
        return;
      }

      e.preventDefault();
      e.stopPropagation();
      inspectElement(el);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setInspected(null);
        setIsInteractiveHelpMode(false);
      }
    };

    window.addEventListener('pointerover', handlePointerOver, true);
    window.addEventListener('pointerout', handlePointerOut, true);
    window.addEventListener('click', handleClickCapture, true);
    window.addEventListener('keydown', handleKeyDown, true);
    return () => {
      window.removeEventListener('pointerover', handlePointerOver, true);
      window.removeEventListener('pointerout', handlePointerOut, true);
      window.removeEventListener('click', handleClickCapture, true);
      window.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [isInteractiveHelpMode, activePageKey, setIsInteractiveHelpMode]);

  if (!isInteractiveHelpMode || typeof document === 'undefined') return null;

  return createPortal(
    <>
      {/* Bottom Banner + Exit Button */}
      <div
        data-help-ignore="true"
        className="fixed bottom-24 lg:bottom-6 left-4 z-[10060] flex items-center gap-2.5 px-4 py-2 rounded-2xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 text-velaza-900 dark:text-white shadow-2xl"
      >
        <MousePointerClick className="w-4 h-4 text-velaza-800 dark:text-emerald-400 shrink-0" />
        <span className="text-xs font-semibold whitespace-nowrap">
          Interactive guide: hover or tap any control
        </span>
        <button
          type="button"
          onClick={() => setIsInteractiveHelpMode(false)}
          className="ml-1 px-2.5 py-1 rounded-xl bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 text-velaza-900 dark:text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer hover:bg-velaza-100 dark:hover:bg-neutral-700 transition-colors"
        >
          <X className="w-3 h-3" />
          <span>Exit</span>
        </button>
      </div>

      {/* Inspection Popover */}
      {inspected && (
        <div
          data-help-ignore="true"
          style={{
            left: inspected.x,
            top: inspected.y,
          }}
          className="fixed z-[10065] w-[304px] rounded-2xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 text-velaza-900 dark:text-white shadow-2xl p-4 space-y-3 animate-fade-in"
        >
          <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-velaza-100 dark:border-neutral-800">
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-6 h-6 rounded-lg bg-velaza-100 dark:bg-emerald-950/60 text-velaza-800 dark:text-emerald-400 flex items-center justify-center shrink-0">
                <Compass className="w-3.5 h-3.5" />
              </span>
              <span className="text-sm font-semibold text-velaza-900 dark:text-white truncate">
                {inspected.label}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setInspected(null)}
              className="p-1 rounded-lg text-velaza-500 dark:text-neutral-400 hover:text-velaza-900 dark:hover:text-white hover:bg-velaza-50 dark:hover:bg-neutral-800 shrink-0 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-[1fr_auto_1fr_auto_1fr] items-center gap-1 px-2 py-2 rounded-xl bg-velaza-50/70 dark:bg-neutral-800/50 border border-velaza-200 dark:border-neutral-700 text-xs font-medium text-center">
            <span className="px-1.5 py-1 rounded-lg bg-velaza-100 dark:bg-emerald-950/60 text-velaza-800 dark:text-emerald-400 truncate">
              {inspected.step1}
            </span>
            <ArrowRight className="w-3 h-3 text-velaza-400 dark:text-neutral-500 shrink-0" />
            <span className="px-1.5 py-1 rounded-lg bg-white dark:bg-neutral-900 text-velaza-900 dark:text-white truncate">
              {inspected.step2}
            </span>
            <ArrowRight className="w-3 h-3 text-velaza-400 dark:text-neutral-500 shrink-0" />
            <span className="px-1.5 py-1 rounded-lg bg-white dark:bg-neutral-900 text-velaza-600 dark:text-neutral-300 truncate">
              {inspected.step3}
            </span>
          </div>

          <div className="space-y-1.5 text-xs leading-snug">
            <div className="flex items-start gap-2">
              <span className="px-1.5 py-0.5 rounded-md bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 text-velaza-600 dark:text-neutral-300 text-xs font-semibold shrink-0 mt-0.5">
                What
              </span>
              <p className="text-velaza-900 dark:text-white">
                {inspected.what}
              </p>
            </div>
            <div className="flex items-start gap-2">
              <span className="px-1.5 py-0.5 rounded-md bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 text-velaza-600 dark:text-neutral-300 text-xs font-semibold shrink-0 mt-0.5">
                How
              </span>
              <p className="text-velaza-600 dark:text-neutral-300">
                {inspected.how}
              </p>
            </div>
            <div className="flex items-start gap-2">
              <span className="px-1.5 py-0.5 rounded-md bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 text-velaza-600 dark:text-neutral-300 text-xs font-semibold shrink-0 mt-0.5">
                Why
              </span>
              <p className="text-velaza-500 dark:text-neutral-400">
                {inspected.why}
              </p>
            </div>
          </div>
        </div>
      )}
    </>,
    document.body
  );
};


