import {z} from 'zod';

export const createPostSchema = z.object({
  caption: z
    .string()
    .min(3, 'Caption must be at least 3 characters.')
    .max(500, 'Caption cannot exceed 500 characters.'),
  category: z.enum(['architecture', 'photography', 'design', 'travel']),
  location: z.string().max(80, 'Location must be under 80 characters.').optional(),
  hashtags: z.string().max(120, 'Hashtags string is too long.').optional(),
});

export type CreatePostFormValues = z.infer<typeof createPostSchema>;

export const editProfileSchema = z.object({
  displayName: z.string().min(2, 'Display name is required.').max(60),
  username: z
    .string()
    .min(3, 'Username must be at least 3 characters.')
    .max(30)
    .regex(/^[a-zA-Z0-9._]+$/, 'Use letters, numbers, dots, or underscores only.'),
  bio: z.string().max(300, 'Bio cannot exceed 300 characters.'),
  work: z.string().max(100, 'Work / job title must be under 100 characters.').optional(),
  companyName: z.string().max(100, 'Company name must be under 100 characters.').optional(),
  address: z.string().max(140, 'Address must be under 140 characters.').optional(),
  location: z.string().max(80, 'City / region must be under 80 characters.').optional(),
  school: z.string().max(100, 'School name must be under 100 characters.').optional(),
  college: z.string().max(100, 'College name must be under 100 characters.').optional(),
  university: z.string().max(100, 'University name must be under 100 characters.').optional(),
  gender: z.string().max(40).optional(),
  website: z.string().max(120).optional(),
});

export type EditProfileFormValues = z.infer<typeof editProfileSchema>;

export const createCampaignSchema = z.object({
  name: z.string().min(4, 'Campaign name must be at least 4 characters.').max(80),
  objective: z.enum(['Awareness', 'Traffic', 'Leads', 'Conversions']),
  budget: z.coerce.number().min(250, 'Minimum budget is $250.').max(250000),
  adHeadline: z.string().min(6, 'Headline must be at least 6 characters.').max(90),
  targetAudience: z.string().min(4, 'Specify target audience segment.').max(120),
});

export type CreateCampaignFormValues = z.infer<typeof createCampaignSchema>;

export const loginSchema = z.object({
  email: z.string().email('Enter a valid email address.'),
  password: z.string().min(6, 'Password must be at least 6 characters.'),
});

export type LoginFormValues = z.infer<typeof loginSchema>;

export const schedulePostSchema = z.object({
  caption: z.string().min(5, 'Enter post copy (min 5 characters).').max(400),
  category: z.enum(['architecture', 'photography', 'design', 'travel']),
  scheduledDate: z.string().min(1, 'Select a publish date and time.'),
});

export type SchedulePostFormValues = z.infer<typeof schedulePostSchema>;
