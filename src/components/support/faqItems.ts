/** Static FAQ content for the Support page. Plain data so copy changes don't touch the UI. */
export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

/** Where "Contact us" points. Swap for the real support inbox once it is confirmed. */
export const SUPPORT_EMAIL = "support@campustourslive.ai";

export const FAQ_ITEMS: readonly FaqItem[] = [
  {
    id: "book-tour",
    question: "How do I book a tour?",
    answer:
      "Browse the tours page, open a tour you like, pick an available time slot and follow the booking steps. Your upcoming bookings appear on your dashboard.",
  },
  {
    id: "cancel-booking",
    question: "Can I cancel a booking?",
    answer:
      "You can't cancel a booking from the app yet. If you need to cancel, email us using the address below and include your tour details.",
  },
  {
    id: "no-times",
    question: "Why can't I see any available times for a tour?",
    answer:
      "Guides set their own availability. If a tour has no open slots right now, check back later or explore other tours at the same university.",
  },
  {
    id: "become-guide",
    question: "How do I become a guide?",
    answer:
      "Sign up and choose the guide role, then complete your guide profile. Your application is reviewed before you can publish tours.",
  },
  {
    id: "publish-tour",
    question: "Why can't I publish my tour offering?",
    answer:
      "Tour offerings can only be published once your guide application has been approved. You can keep working on drafts in the meantime.",
  },
  {
    id: "switch-role",
    question: "Can I be both a participant and a guide?",
    answer:
      "Yes. If your account holds both roles you can switch between them from the account menu.",
  },
];
