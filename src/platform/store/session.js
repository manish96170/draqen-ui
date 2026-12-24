// Session slice (F26 9.3): who is signed in and which workspace is open. Filled by the auth gate later.
import { createSlice } from '@reduxjs/toolkit';

/** @typedef {'booting' | 'ready' | 'blocked_auth' | 'no_access' | 'signed_out'} SessionStatus */
/** @typedef {{ status: SessionStatus, user: unknown, workspace: unknown, workspaces?: { id: string, name: string }[], settings?: Record<string, unknown>, memberType: string | null,
 *   permissions: string[], entitlements: string[] }} SessionState */

/** @type {SessionState} */
const initialState = {
  status: 'booting',
  user: null,
  workspace: null,
  memberType: null,
  permissions: [],
  entitlements: [],
};

const slice = createSlice({
  name: 'session',
  initialState,
  reducers: {
    sessionReady: (_s, /** @type {{ payload: Partial<SessionState> }} */ { payload }) => ({
      ...initialState,
      ...payload,
      status: 'ready',
    }),
    sessionBlocked: (
      _s,
      /** @type {{ payload: 'blocked_auth' | 'no_access' | 'signed_out' }} */ a,
    ) => ({
      ...initialState,
      status: a.payload,
    }),
  },
});

export const { sessionReady, sessionBlocked } = slice.actions;
export const sessionReducer = slice.reducer;
/** @param {{ session: SessionState } | any} state */
export const selectSession = (state) => state.session;
/** @param {{ session: SessionState } | any} state */
export const selectSessionStatus = (state) => state.session.status;
