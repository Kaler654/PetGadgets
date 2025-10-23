//fixed
import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import type { PayloadAction } from "@reduxjs/toolkit";
import type { RootState } from "../store";
import type { User } from "../types/User";
import { getUserProfile, updateUserProfile, deleteUserProfile } from "../api/userApi";

// Тип состояния
interface UserState {
  user: User | null;
  loading: boolean;
  error: string | null;
}

const initialState: UserState = {
  user: null,
  loading: false,
  error: null,
};

// ===== THUNKS =====
export const fetchUserProfile = createAsyncThunk<User, string>(
  "user/fetchProfile",
  async (token, { rejectWithValue }) => {
    try {
      return await getUserProfile(token);
    } catch (err: any) {
      return rejectWithValue(err.response?.data || "Ошибка при загрузке профиля");
    }
  }
);

export const updateUserProfileThunk = createAsyncThunk<User, { token: string; data: Partial<User> }>(
  "user/updateProfile",
  async ({ token, data }, { rejectWithValue }) => {
    try {
      return await updateUserProfile(token, data);
    } catch (err: any) {
      return rejectWithValue(err.response?.data || "Ошибка при сохранении профиля");
    }
  }
);

export const deleteUserProfileThunk = createAsyncThunk<void, string>(
  "user/deleteProfile",
  async (token, { rejectWithValue }) => {
    try {
      return await deleteUserProfile(token);
    } catch (err: any) {
      return rejectWithValue(err.response?.data || "Ошибка при удалении профиля");
    }
  }
);

// ===== SLICE =====
const userSlice = createSlice({
  name: "user",
  initialState,
  reducers: {
    setUser(state, action: PayloadAction<User>) {
      state.user = action.payload;
      state.error = null;
    },
    setUserLoggedOut(state) {
      state.user = null;
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // fetch profile
      .addCase(fetchUserProfile.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchUserProfile.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload;
      })
      .addCase(fetchUserProfile.rejected, (state, action) => {
        state.loading = false;
        state.user = null;
        state.error = action.payload as string;
      })

      // update profile
      .addCase(updateUserProfileThunk.pending, (state) => {
        state.loading = true;
      })
      .addCase(updateUserProfileThunk.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload;
      })
      .addCase(updateUserProfileThunk.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })

      // delete profile
      .addCase(deleteUserProfileThunk.fulfilled, (state) => {
        state.user = null;
      })
      .addCase(deleteUserProfileThunk.rejected, (state, action) => {
        state.error = action.payload as string;
      });
  },
});

// ===== EXPORTS =====
export const { setUser, setUserLoggedOut } = userSlice.actions;

export const selectUser = (state: RootState) => state.user.user;
export const selectIsAuthenticated = (state: RootState) => !!state.user.user;
export const selectIsAdmin = (state: RootState) => state.user.user?.is_superuser ?? false;
export const selectUserLoading = (state: RootState) => state.user.loading;
export const selectUserError = (state: RootState) => state.user.error;

export default userSlice.reducer;
