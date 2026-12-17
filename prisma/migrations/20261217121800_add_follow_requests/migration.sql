CREATE TYPE "FollowRequestStatus" AS ENUM ('PENDING', 'ACCEPTED', 'REJECTED', 'CANCELED');

CREATE TABLE "FollowRequest" (
    "id" TEXT NOT NULL,
    "requesterId" TEXT NOT NULL,
    "targetId" TEXT NOT NULL,
    "status" "FollowRequestStatus" NOT NULL DEFAULT 'PENDING',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FollowRequest_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "Notification" ADD COLUMN "followRequestId" TEXT;

CREATE INDEX "FollowRequest_targetId_status_createdAt_idx" ON "FollowRequest"("targetId", "status", "createdAt" DESC);
CREATE INDEX "FollowRequest_requesterId_status_createdAt_idx" ON "FollowRequest"("requesterId", "status", "createdAt" DESC);

ALTER TABLE "FollowRequest" ADD CONSTRAINT "FollowRequest_requesterId_fkey"
FOREIGN KEY ("requesterId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "FollowRequest" ADD CONSTRAINT "FollowRequest_targetId_fkey"
FOREIGN KEY ("targetId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "Notification" ADD CONSTRAINT "Notification_followRequestId_fkey"
FOREIGN KEY ("followRequestId") REFERENCES "FollowRequest"("id") ON DELETE SET NULL ON UPDATE CASCADE;
