// export enum MessageStatus {
//     SENT = 'sent',
//     DELIVERED = 'delivered',
//     READ = 'read'
//   }
  
//   export enum MessageType {
//     TEXT = 'text',
//     IMAGE = 'image',
//     SYSTEM = 'system'
//   }

// Replace the two 'export enum' blocks with this:

export const MessageStatus = {
  SENT: 'sent',
  DELIVERED: 'delivered',
  READ: 'read'
} as const;
export type MessageStatus = typeof MessageStatus[keyof typeof MessageStatus];

export const MessageType = {
  TEXT: 'text',
  IMAGE: 'image',
  SYSTEM: 'system'
} as const;
export type MessageType = typeof MessageType[keyof typeof MessageType];
  
  export interface User {
    id: string;
    username: string;
    displayName: string;
    avatarUrl?: string;
    bio: string;
    privacy: 'public' | 'private';
    preventForwardCopy?: boolean; // New privacy setting
    color?: string; // For UI styling
    avatar?: string; // Initials
    status?: 'online' | 'offline';
  }
  
  export interface BlockEntry {
    blockerId: string;
    blockedId: string;
    showOtherSide: boolean; // true = overt, false = silent
    timestamp: number;
  }
  
 export interface Connection {
    id: string;
    requesterId: string;
    receiverId: string;
    status: 'pending' | 'accepted' | 'rejected';
    createdAt?: string;
}
  
  export interface Message {
    id: string;
    senderId: string;
    receiverId?: string;
    content: string;
    type: MessageType;
    timestamp: number;
    status: MessageStatus;
    replyToId?: string;
    forwarded?: boolean;
    forwardedFromId?: string;
    deletedBy: string[]; // List of users who deleted this message for themselves
    isDeletedForAll?: boolean;
    wasDuringBlock?: boolean;
    isEntertained?: boolean;
  }
  
  export interface Chat {
    id: string;
    participants: string[];
    messages: Message[];
    pinnedBy: string[]; // List of users who pinned this chat
    hiddenBy: string[]; // List of users who hid/archived this chat
  }
  
  export interface AppState {
    currentUser: User | null;
    users: User[];
    chats: Chat[];
    connections: Connection[];
    blocks: BlockEntry[];
    aliases: Record<string, string>; // userId -> alias
  }