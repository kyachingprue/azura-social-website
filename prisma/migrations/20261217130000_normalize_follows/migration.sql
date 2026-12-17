CREATE TYPE "FollowStatus" AS ENUM ('PENDING', 'ACCEPTED', 'REJECTED');

ALTER TABLE "Follow" DROP CONSTRAINT "Follow_pkey";
ALTER TABLE "Follow" ADD COLUMN "id" TEXT;
ALTER TABLE "Follow" ADD COLUMN "status" "FollowStatus";
ALTER TABLE "Follow" ADD COLUMN "updatedAt" TIMESTAMP(3);

UPDATE "Follow"
SET "id" = md5(random()::text || clock_timestamp()::text),
    "status" = 'ACCEPTED',
    "updatedAt" = "createdAt";

ALTER TABLE "Follow" ALTER COLUMN "id" SET NOT NULL;
ALTER TABLE "Follow" ALTER COLUMN "status" SET NOT NULL;
ALTER TABLE "Follow" ALTER COLUMN "status" SET DEFAULT 'PENDING';
ALTER TABLE "Follow" ALTER COLUMN "updatedAt" SET NOT NULL;
ALTER TABLE "Follow" ADD CONSTRAINT "Follow_pkey" PRIMARY KEY ("id");
CREATE UNIQUE INDEX "Follow_followerId_followingId_key" ON "Follow"("followerId", "followingId");
CREATE INDEX "Follow_followerId_status_idx" ON "Follow"("followerId", "status");
CREATE INDEX "Follow_followingId_status_idx" ON "Follow"("followingId", "status");

ALTER TABLE "Notification" DROP CONSTRAINT IF EXISTS "Notification_followRequestId_fkey";
ALTER TABLE "Notification" DROP COLUMN IF EXISTS "followRequestId";
DROP TABLE IF EXISTS "FollowRequest";
DROP TYPE IF EXISTS "FollowRequestStatus";

ALTER TABLE "Notification" ADD COLUMN IF NOT EXISTS "senderId" TEXT;
ALTER TABLE "Notification" ADD COLUMN IF NOT EXISTS "relatedFollowId" TEXT;
ALTER TABLE "Notification" ADD COLUMN IF NOT EXISTS "message" VARCHAR(500);

ALTER TABLE "Notification" ADD CONSTRAINT "Notification_relatedFollowId_fkey"
FOREIGN KEY ("relatedFollowId") REFERENCES "Follow"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TYPE "NotificationType" ADD VALUE IF NOT EXISTS 'FOLLOW_REQUEST';
ALTER TYPE "NotificationType" ADD VALUE IF NOT EXISTS 'FOLLOW_ACCEPTED';
ALTER TYPE "NotificationType" ADD VALUE IF NOT EXISTS 'FOLLOW_REJECTED';
ALTER TYPE "NotificationType" ADD VALUE IF NOT EXISTS 'NEW_FOLLOWER';
