import emailjs from "@emailjs/browser";
import { z } from "zod";

export const CONTACT_SERVICES = [
  {
    id: "music-video",
    label: "Music Video",
    placeholder:
      "Share the track link, role needed (editing or production), visual references, and target release window.",
  },
  {
    id: "film",
    label: "Film",
    placeholder:
      "Share the logline or cut stage, role needed, shoot or post schedule, and rough budget.",
  },
  {
    id: "brand-ad",
    label: "Brand / Ad",
    placeholder:
      "Share the brand, deliverables, campaign deadline, and approximate budget range.",
  },
  {
    id: "commission-edit",
    label: "Commission / Edit",
    placeholder:
      "Link footage or style references, expected runtime, and your target delivery date.",
  },
  {
    id: "other",
    label: "Other",
    placeholder:
      "Tell me what you're working on, your timeline, and how I can help.",
  },
] as const;

export type ContactService = (typeof CONTACT_SERVICES)[number];
export type ContactServiceLabel = ContactService["label"];

export const DEFAULT_PROJECT_TYPE = "General inquiry";

export const DEFAULT_MESSAGE_PLACEHOLDER =
  "Tell me about your project — editing or production, timeline, references, and rough budget.";

export const CONTACT_FAQS = [
  {
    question: "What should I include in my message?",
    answer:
      "Project type (editing or production), target timeline, links to footage or references, and rough budget.",
    defaultOpen: true,
  },
  {
    question: "How soon will you reply?",
    answer:
      "Usually within 1–2 business days. For urgent turnarounds, email me directly above.",
    defaultOpen: false,
  },
  {
    question: "What happens after I reach out?",
    answer:
      "I'll review your brief, confirm availability, and reply with next steps or a quote.",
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
