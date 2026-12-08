import { z } from 'zod';

export const channelTokenSchema = z.string().regex(/^[a-z][a-z0-9_]{0,39}$/);
export const channelKeySchema = channelTokenSchema.refine(key => key !== 'all');
export const channelListSchema = z.object({
  items: z
    .array(
      z.object({
        id: z.string().min(1),
        companyId: z.string().min(1),
        key: channelKeySchema,
        name: z.string().min(1),
        icon: z.string(),
        accent: z.string(),
        defaultDestinationUrl: z.string().nullable(),
        archivedAt: z.iso.datetime().nullable(),
      }),
    )
    .refine(
      items => new Set(items.map(item => item.key)).size === items.length,
    ),
});

export type WorkspaceChannel = z.infer<
  typeof channelListSchema
>['items'][number];
