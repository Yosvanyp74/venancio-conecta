import type { MessageType, NotificationType, ReportStatus, ReportType } from './enums';
import type { User, UserSummary } from './users';

export interface Message {
  id: string;
  senderId: string;
  receiverId: string;
  type: MessageType;
  content: string;
  mediaUrl?: string | null;
  metadata?: Record<string, unknown> | null;
  listingId?: string | null;
  isRead: boolean;
  readAt?: string | null;
  isDeleted?: boolean;
  createdAt: string;
  updatedAt?: string;
  sender?: UserSummary;
  receiver?: UserSummary;
}

export interface Conversation {
  id?: string;
  otherUser: UserSummary;
  lastMessage: string;
  lastMessageDate: string;
  unreadCount: number;
}

export interface SendMessageRequest {
  receiverId: string;
  content: string;
  type?: MessageType;
  mediaUrl?: string;
  listingId?: string;
}

export interface Notification {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  data?: Record<string, unknown> | null;
  actionUrl?: string | null;
  isRead: boolean;
  readAt?: string | null;
  createdAt: string;
}

export interface Report {
  id: string;
  type: ReportType;
  listingId?: string | null;
  userId?: string | null;
  businessId?: string | null;
  reviewId?: string | null;
  messageId?: string | null;
  jobId?: string | null;
  job?: { id: string; title: string } | null;
  listing?: { id: string; title: string; deletedAt?: string | null } | null;
  reporterId: string;
  reason: string;
  description?: string | null;
  screenshots?: string[];
  status: ReportStatus;
  resolvedBy?: string | null;
  resolution?: string | null;
  resolvedAt?: string | null;
  createdAt: string;
  updatedAt?: string;
  reporter?: Pick<User, 'id' | 'firstName' | 'lastName' | 'email'>;
}

/** Motivos que se ofrecen al denunciar, en este orden. */
export const REPORT_REASONS = ['SCAM', 'MISLEADING', 'INAPPROPRIATE', 'SPAM', 'OTHER'] as const satisfies readonly ReportType[];

export interface CreateReportRequest {
  type: ReportType;
  listingId?: string;
  userId?: string;
  businessId?: string;
  jobId?: string;
  reviewId?: string;
  messageId?: string;
  reason: string;
  description?: string;
  screenshots?: string[];
}
