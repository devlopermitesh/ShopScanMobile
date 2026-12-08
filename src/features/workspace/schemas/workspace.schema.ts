import { z } from 'zod';

const id = z.string().trim().min(1);
const capabilities = {
  limits: z.object({ stores: z.int().nonnegative() }),
  features: z.object({ customChannels: z.boolean() }),
};

export const workspaceSchema = z.object({
  user: z.object({ id }),
  company: z.object({ id, name: z.string().trim().min(1), timezone: id }),
  permissions: z.array(id),
  entitlements: z.object({
    hasAccess: z.boolean(),
    status: id,
    planId: id.nullable(),
    capabilities: z.object(capabilities),
    ...capabilities,
    trialEndsAt: z.iso.datetime().nullable(),
    currentPeriodEnd: z.iso.datetime().nullable(),
    source: z.enum(['RAZORPAY', 'ACCESS_CODE']).nullable(),
  }),
});

export type Workspace = z.infer<typeof workspaceSchema>;
