import {z} from 'zod';

export const createPostSchema = z.object({
  caption: z.string().trim().min(3).max(1000),
  category: z.string().trim().min(2).max(40),
  location: z.string().trim().max(80).optional(),
  hashtags: z.array(z.string().trim().max(40)).max(20).default([]),
  media: z
    .array(
      z.object({
        type: z.enum(['image', 'video']),
        url: z.url(),
        alt: z.string().trim().max(240),
      })
    )
    .max(10)
    .default([]),
});
