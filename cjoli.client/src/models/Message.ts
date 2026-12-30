export interface Message {
  id: number;
  isPublished: boolean;
  mediaContentType: string;
  mediaUrl: string;
  // missing on the old photos
  thumbUrl?: string;
  isReported?: boolean;
  messageId: string;
  time: Date;
}
