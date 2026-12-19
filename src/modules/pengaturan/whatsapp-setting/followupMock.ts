// Mock sementara sampai BE F0-B selesai. Aktif hanya jika VITE_MOCK_FOLLOWUP=true.
// Dipakai untuk QA manual UI; jangan diaktifkan di production.
export const useFollowupMock = () =>
  import.meta.env.VITE_MOCK_FOLLOWUP === 'true';

const state = {
  globalDelay: 5,
  workspaceDelay: null as number | null,
  provider: 'EVERPRO',
  followup: {
    status: 'FAILED',
    reason: 'INSUFFICIENT_CREDIT',
    dueAt: new Date(Date.now() - 600000).toISOString(),
    sentAt: null as string | null,
    provider: 'EVERPRO',
    canResend: true,
  } as Record<string, any>,
};

export const mockGlobalDelay = () => ({ delaySeconds: state.globalDelay });
export const mockSetGlobalDelay = (d: number) => {
  state.globalDelay = d;
  return { delaySeconds: d };
};
export const mockSetting = () => ({
  provider: state.provider,
  followup: {
    delaySeconds: state.workspaceDelay,
    effectiveDelaySeconds: state.workspaceDelay ?? state.globalDelay,
    globalDefaultDelaySeconds: state.globalDelay,
  },
});
export const mockSetWorkspaceDelay = (d: number | null) => {
  state.workspaceDelay = d;
  return mockSetting().followup;
};
export const mockFollowup = () => ({ ...state.followup });
export const mockResend = () => {
  state.followup = {
    ...state.followup,
    status: 'SENT_TEMPLATE',
    reason: null,
    sentAt: new Date().toISOString(),
    canResend: false,
  };
  return mockFollowup();
};
