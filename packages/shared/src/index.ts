export type SupportedLocale = "en" | "fr" | "mg";
export type InvitationTheme = "sweet" | "modern" | "letter";
export type InvitationAnswer = "yes" | "no";

export interface InvitationDraft {
  from: string;
  to: string;
  message: string;
  country: string;
  city: string;
  venue: string;
  date: string;
  time: string;
  theme: InvitationTheme;
  language: SupportedLocale;
}
