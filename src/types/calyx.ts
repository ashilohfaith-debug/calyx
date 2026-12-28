export type LifecycleStatus =
  | "Interested"
  | "Evaluating"
  | "Applied"
  | "Registered"
  | "In Progress"
  | "Completed"
  | "Withdrawn";

export type ApplicationStatus =
  | "Not Started"
  | "Preparing Application"
  | "Submitted"
  | "Under Review"
  | "Shortlisted"
  | "Rejected"
  | "Accepted";

export type ParticipationMode = "online" | "offline" | "hybrid";

export type MilestoneStatus = "pending" | "completed" | "cancelled";

export type TaskStatus = "To Do" | "In Progress" | "Completed";

export type TaskPriority = "Low" | "Medium" | "High" | "Urgent";

export type NotificationType =
  | "deadline_reminder"
  | "task_assigned"
  | "task_updated"
  | "hackathon_updated"
  | "milestone_changed"
  | "team_activity";

export interface TeamMember {
  id: string;
  displayName: string;
  role: "Lead" | "Builder" | "Designer" | "Researcher";
  avatarInitials: string;
  accentColor: string;
  joinedAt: string;
  isActive: boolean;
  fcmEnabled: boolean;
  isBot?: boolean;
}

export interface Hackathon {
  id: string;
  name: string;
  description: string;
  organizer: string;
  websiteUrl: string;
  mode: ParticipationMode;
  location?: string;
  registrationOpensAt?: string; // YYYY-MM-DD
  registrationDeadline?: string; // YYYY-MM-DD
  pptDeadline?: string; // YYYY-MM-DD
  registrationFee?: string; // e.g. "Free" or "₹500 / team"
  eventStartAt: string; // YYYY-MM-DD
  eventEndAt: string; // YYYY-MM-DD
  eligibility: string;
  teamSize: string;
  prizeInfo: string;
  notes: string;
  lifecycleStatus: LifecycleStatus;
  applicationStatus: ApplicationStatus;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface Milestone {
  id: string;
  hackathonId: string;
  title: string;
  description: string;
  isAllDay: boolean;
  dateOnly?: string; // YYYY-MM-DD (never shifted by timezone)
  dueAt?: string; // ISO UTC string, displayed in Asia/Kolkata
  status: MilestoneStatus;
  assignedMemberId?: string;
  reminderOffsets: number[]; // e.g. [7, 3, 1, 0]
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface Task {
  id: string;
  hackathonId?: string;
  title: string;
  description: string;
  assignedTo?: string;
  dueDateOnly?: string; // YYYY-MM-DD
  status: TaskStatus;
  priority: TaskPriority;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface ActivityItem {
  id: string;
  actorId: string;
  actorName: string;
  actionType:
    | "hackathon_added"
    | "deadline_updated"
    | "milestone_completed"
    | "task_assigned"
    | "task_completed"
    | "member_joined";
  entityType: "hackathon" | "milestone" | "task" | "member";
  entityId: string;
  summary: string;
  createdAt: string;
}

export interface NotificationItem {
  id: string;
  type: NotificationType;
  title: string;
  body: string;
  entityType: "hackathon" | "milestone" | "task";
  entityId: string;
  hackathonId?: string;
  isRead: boolean;
  createdAt: string;
}

export interface Team {
  id: string;
  name: string;
  deadlineTitle: string;
  deadlineDate: string; // YYYY-MM-DD
  description?: string;
  members: string[];
  createdAt: string;
}

export type MeetingStatus = "scheduled" | "completed" | "cancelled";

export interface Meeting {
  id: string;
  title: string;
  dateOnly: string; // YYYY-MM-DD (IST)
  timeIST?: string; // HH:MM (24h, Asia/Kolkata)
  meetLink?: string;
  attendees: string[];
  agenda?: string;
  summary?: string;
  decisions?: string;
  actionItems?: string[];
  status: MeetingStatus;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface ResearchEntry {
  id: string;
  dateOnly: string; // YYYY-MM-DD (IST)
  author: string; // e.g. Kevin, Leela, Shiloh
  title: string;
  summary: string;
  sourceUrl?: string;
  tags: string[];
  pinned: boolean;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}
