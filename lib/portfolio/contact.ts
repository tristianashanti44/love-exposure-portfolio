import emailjs from "@emailjs/browser";
import { z } from "zod";

export const CONTACT_SERVICES = [
  {
    id: "music-video",
    label: "Music Video",
    placeholder: "Track link, role needed, visual refs, release window.",
  },
  {
    id: "film",
    label: "Film",
    placeholder: "Logline or cut stage, role needed, schedule, budget.",
  },
  {
    id: "brand-ad",
    label: "Brand / Ad",
    placeholder: "Brand, deliverables, deadline, rough budget.",
  },
  {
    id: "commission-edit",
    label: "Commission / Edit",
    placeholder: "Footage or style links, runtime, target date.",
  },
  {
    id: "other",
    label: "Other",
    placeholder: "What you're making, timeline, and how I can help.",
  },
] as const;

export type ContactService = (typeof CONTACT_SERVICES)[number];
export type ContactServiceLabel = ContactService["label"];

export const DEFAULT_PROJECT_TYPE = "General inquiry";

export const DEFAULT_MESSAGE_PLACEHOLDER =
  "Project type, timeline, refs, rough budget.";

export const CONTACT_FAQS = [
  {
    question: "What to include",
    answer: "Project type, timeline, references, and rough budget.",
    defaultOpen: true,
  },
  {
    question: "Reply time",
    answer: "1–2 business days. Email directly above for urgent cuts.",
    defaultOpen: false,
  },
  {
    question: "Next steps",
    answer: "I'll check availability and reply with next steps or a quote.",
    defaultOpen: false,
  },
] as const;

export const contactSubmissionSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Please enter your name (at least 2 characters).")
    .max(100, "Name must be 100 characters or fewer."),
  email: z
    .string()
    .trim()
    .max(254, "Email address is too long.")
    .pipe(z.email("Please enter a valid email address.")),
  message: z
    .string()
    .trim()
    .min(10, "Please share a few details (at least 10 characters).")
    .max(3000, "Message must be 3,000 characters or fewer."),
  projectType: z.string().trim().max(60).optional().default(""),
  website: z.string().optional().default(""),
});

export type ContactFormValues = z.input<typeof contactSubmissionSchema>;
export type ContactSubmission = z.output<typeof contactSubmissionSchema>;

export function messagePlaceholderFor(serviceLabel: string | null): string {
  if (!serviceLabel) return DEFAULT_MESSAGE_PLACEHOLDER;
  const match = CONTACT_SERVICES.find((service) => service.label === serviceLabel);
  return match?.placeholder ?? DEFAULT_MESSAGE_PLACEHOLDER;
}

export interface EmailJsConfig {
  serviceId: string;
  templateId: string;
  publicKey: string;
}

export function getEmailJsConfig(): EmailJsConfig | null {
  const serviceId = process.env.NEXT_PUBLIC_EMAILJS_SERVICE_ID?.trim() ?? "";
  const templateId = process.env.NEXT_PUBLIC_EMAILJS_TEMPLATE_ID?.trim() ?? "";
  const publicKey = process.env.NEXT_PUBLIC_EMAILJS_PUBLIC_KEY?.trim() ?? "";
  if (!serviceId || !templateId || !publicKey) return null;
  return { serviceId, templateId, publicKey };
}

export async function sendContactInquiry(
  submission: Pick<ContactSubmission, "name" | "email" | "message" | "projectType">,
  config: EmailJsConfig | null = getEmailJsConfig(),
) {
  if (!config) {
    throw new Error("EMAILJS_NOT_CONFIGURED");
  }

  const projectType = submission.projectType || DEFAULT_PROJECT_TYPE;

  return emailjs.send(
    config.serviceId,
    config.templateId,
    {
      from_name: submission.name,
      from_email: submission.email,
      project_type: projectType,
      message: submission.message,
    },
    { publicKey: config.publicKey },
  );
}
