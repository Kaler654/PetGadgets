//fixed

import axios from "axios";
import type { User } from "../types/User";

const API_URL = "http://localhost:8000/api/profile/";

export const getUserProfile = async (token: string): Promise<User> => {
  const res = await axios.get<User>(API_URL, {
    headers: { Authorization: `Token ${token}` },
  });
  return res.data;
};

export const updateUserProfile = async (token: string, data: Partial<User>): Promise<User> => {
  const res = await axios.put<User>(API_URL, data, {
    headers: {
      Authorization: `Token ${token}`,
      "Content-Type": "application/json",
    },
  });
  return res.data;
};

export const deleteUserProfile = async (token: string): Promise<void> => {
  await axios.delete(API_URL, {
    headers: { Authorization: `Token ${token}` },
  });
};
