import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import type { RootState } from "../store";

interface PolicyState {
  url: string | null;
  loading: boolean;
  error: string | null;
}

const initialState: PolicyState = {
  url: null,
  loading: false,
  error: null,
};

export const fetchPolicy = createAsyncThunk<string>(
  "policy/fetchPolicy",
  async (_, { rejectWithValue }) => {
    try {
      const res = await fetch("http://127.0.0.1:8000/api/policies/?is_active=true");
      const data = await res.json();
      if (Array.isArray(data) && data.length > 0) {
        return data[0].file;
      }
      return "";
    } catch (err) {
      return rejectWithValue("Ошибка при загрузке политики");
    }
  }
);

const policySlice = createSlice({
  name: "policy",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchPolicy.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchPolicy.fulfilled, (state, action) => {
        state.loading = false;
        state.url = action.payload;
      })
      .addCase(fetchPolicy.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });
  },
});

export const selectPolicyUrl = (state: RootState) => state.policy.url;
export const selectPolicyLoading = (state: RootState) => state.policy.loading;

export default policySlice.reducer;
