'use client';

import {useState} from 'react';
import {toast} from 'sonner';
import {Button} from '@/src/components/ui/Button';
import {Modal} from '@/src/components/ui/Modal';
import {useAppDispatch, useAppSelector} from '@/src/hooks/useAppStore';
import {submitUserReport} from '@/src/store/slices/dashboardSlice';
import {openReportModal} from '@/src/store/slices/uiSlice';
import {ModerationReport} from '@/src/types';

export function ReportModal() {
  const target = useAppSelector((s) => s.ui.reportModalTarget);
  const currentUserId = useAppSelector((s) => s.auth.currentUserId);
  const dispatch = useAppDispatch();

  const [reason, setReason] = useState<ModerationReport['reason']>('spam');
  const [details, setDetails] = useState('');

  const handleClose = () => {
    dispatch(openReportModal(null));
    setDetails('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!target) return;

    dispatch(
      submitUserReport({
        id: `rep_${Date.now()}`,
        targetType: target.targetType,
        targetId: target.targetId,
        targetAuthorId: target.targetAuthorId,
        reporterId: currentUserId,
        reason,
        details: details.trim() || 'Submitted via community report menu.',
        contentExcerpt: target.excerpt.slice(0, 140),
        priority: reason === 'harassment' ? 'high' : 'medium',
        status: 'pending',
        createdAt: new Date().toISOString(),
      })
    );

    toast.success('Report submitted to the Moderation Desk');
    handleClose();
  };

  return (
    <Modal
      open={Boolean(target)}
      onClose={handleClose}
      title="Report Content"
      description="Submitted reports enter the Moderator review queue immediately."
      maxWidthClass="max-w-md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
            Reason
          </label>
          <select
            value={reason}
            onChange={(e) => setReason(e.target.value as ModerationReport['reason'])}
            className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-[#060D1B] dark:text-slate-100"
          >
            <option value="spam">Spam or automated promotion</option>
            <option value="harassment">Harassment or abusive behavior</option>
            <option value="misinformation">Misleading or fabricated context</option>
            <option value="copyright">Copyright or unattributed repost</option>
            <option value="policy_violation">Community guideline violation</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
            Additional context
          </label>
          <textarea
            rows={3}
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            placeholder="Share details for the trust & safety reviewer..."
            className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-[#060D1B] dark:text-slate-100"
          />
        </div>

        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={handleClose}>
            Cancel
          </Button>
          <Button type="submit" variant="danger">
            Submit Report
          </Button>
        </div>
      </form>
    </Modal>
  );
}
