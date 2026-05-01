export interface Message {
  id: string;
  senderId: string;
  senderName: string;
  text: string;
  timestamp: number;
}

export interface Chat {
  id: string;
  name: string;
  lastMessage?: string;
  avatar?: string;
  isOnline?: boolean;
  type?: 'individual' | 'group';
  members?: string[];
  adminId?: string;
}

export interface Story {
  id: string;
  userName: string;
  userAvatar?: string;
  hasUnseen?: boolean;
}

export interface CallLog {
  id: string;
  userName: string;
  type: 'voice' | 'video';
  status: 'incoming' | 'outgoing' | 'missed';
  timestamp: number;
  duration?: number; // in seconds
  participants?: string[];
}

export interface User {
  id: string;
  name: string;
  avatar?: string;
}

export interface ScheduledCall {
  id: string;
  title: string;
  type: 'voice' | 'video';
  scheduledAt: number;
  participants: string[];
}
