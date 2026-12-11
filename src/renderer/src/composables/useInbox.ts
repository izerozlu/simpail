import { computed, ref, shallowRef } from 'vue';
import type { MessagePageView } from '@shared/ipc/mail/types/message-page-view';
import type { IpcResult } from '@shared/ipc/types/ipc-result';

type InboxState = 'checking' | 'disconnected' | 'connecting' | 'ready';

const PAGE_SIZE = 25;

// Inbox state for the renderer. Pages already seen are kept, so "Previous" does
// not call the main process again. Gmail page tokens only go forward.
export const useInbox = () => {
  const state = ref<InboxState>('checking');
  const errorMessage = ref<string | null>(null);
  const isLoading = ref(false);
  const messagePages = shallowRef<ReadonlyArray<MessagePageView>>([]);
  const pageIndex = ref(0);

  const currentPage = computed(() => messagePages.value[pageIndex.value] ?? null);
  const hasPreviousPage = computed(() => pageIndex.value > 0);
  const hasNextPage = computed(
    () => pageIndex.value < messagePages.value.length - 1 || currentPage.value?.nextCursor != null,
  );

  const handleError = <T>(ipcResult: IpcResult<T>): T | null => {
    errorMessage.value = ipcResult.ok ? null : ipcResult.error.message;
    if (!ipcResult.ok && ipcResult.error.code === 'NOT_CONNECTED') {
      state.value = 'disconnected';
    }
    return ipcResult.ok ? ipcResult.value : null;
  };

  const loadPage = async (cursor: string | null): Promise<void> => {
    isLoading.value = true;
    const messagePage = handleError(
      await window.mail.listInboxPage({ cursor, pageSize: PAGE_SIZE }),
    );
    if (messagePage !== null) {
      messagePages.value = [...messagePages.value, messagePage];
      pageIndex.value = messagePages.value.length - 1;
    }
    isLoading.value = false;
  };

  const loadFirstPage = async (): Promise<void> => {
    messagePages.value = [];
    pageIndex.value = 0;
    await loadPage(null);
  };

  const start = async (): Promise<void> => {
    const accountStatus = handleError(await window.mail.getAccountStatus());
    state.value = accountStatus?.connected === true ? 'ready' : 'disconnected';
    if (state.value === 'ready') {
      await loadFirstPage();
    }
  };

  const connect = async (): Promise<void> => {
    state.value = 'connecting';
    const accountStatus = handleError(await window.mail.connectAccount());
    state.value = accountStatus?.connected === true ? 'ready' : 'disconnected';
    if (state.value === 'ready') {
      await loadFirstPage();
    }
  };

  const nextPage = async (): Promise<void> => {
    const isCached = pageIndex.value < messagePages.value.length - 1;
    if (isCached) {
      pageIndex.value += 1;
    } else if (currentPage.value?.nextCursor != null && !isLoading.value) {
      await loadPage(currentPage.value.nextCursor);
    }
  };

  const previousPage = (): void => {
    if (hasPreviousPage.value) {
      pageIndex.value -= 1;
    }
  };

  return {
    state,
    errorMessage,
    isLoading,
    currentPage,
    pageIndex,
    hasPreviousPage,
    hasNextPage,
    start,
    connect,
    refresh: loadFirstPage,
    nextPage,
    previousPage,
  };
};
