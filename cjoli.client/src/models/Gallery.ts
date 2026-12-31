import { Message } from "./Message";

export interface Gallery {
  page: number;
  total: number;
  totalWaiting: number;
  // taken out of the gallery by an admin
  totalHidden: number;
  pageSize: number;
  messages: Message[];
}
