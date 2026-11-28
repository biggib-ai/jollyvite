export const DEMO_PARTY_SLUG = "leo-turns-6-demo";
export const DEMO_ADMIN_TOKEN = "demo-host-token-leo-6";
export const DATA_RETENTION_DAYS = 30;

// Update via `.env` (`NEXT_PUBLIC_PRIVACY_EMAIL`) or right here once your domain email forwarding is live
export const PRIVACY_CONTACT_EMAIL =
  process.env.NEXT_PUBLIC_PRIVACY_EMAIL?.trim() || "privacy@jollyvite.co.uk";

// Optional UK GDPR Art. 13 Data Controller details (set before public commercial launch)
export const DATA_CONTROLLER_NAME =
  process.env.NEXT_PUBLIC_CONTROLLER_NAME?.trim() || "Jollyvite UK";
export const DATA_CONTROLLER_ADDRESS =
  process.env.NEXT_PUBLIC_CONTROLLER_ADDRESS?.trim() || "";
