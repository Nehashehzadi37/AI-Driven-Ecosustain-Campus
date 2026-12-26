// Statuses ek hi jagah: server aur browser dono yehi use karte hain
export const REPORT_STATUS = {
  pending: {
    label: 'Pending for admin review',
    message: 'Your report is waiting for admin review.',
    color: '#92400e',
    bg: '#fef3c7',
  },
  accepted: {
    label: 'Accepted',
    message: 'Your report was reviewed and accepted. Thank you for helping keep the campus clean.',
    color: '#0a4228',
    bg: '#dcf2e3',
  },
  rejected: {
    label: 'Rejected',
    message: 'Your report was reviewed and could not be accepted.',
    color: '#991b1b',
    bg: '#fde2e0',
  },
  duplicate: {
    label: 'Duplicate detected',
    message: 'This issue was already reported by someone else, so this report was marked as a duplicate.',
    color: '#1e40af',
    bg: '#dbeafe',
  },
};

export const STATUS_KEYS = Object.keys(REPORT_STATUS);

export const statusLabel = (s) => (REPORT_STATUS[s] || REPORT_STATUS.pending).label;