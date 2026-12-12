import api from "./api";

export const getMyProfileApi = async () => {
  const response = await api.get("/users/my-profile");
  return response.data.result;
};

export const updateMyProfileApi = async ({ fullName }) => {
  const response = await api.put("/users/my-profile", { fullName });
  return response.data.result;
};

export const changeMyPasswordApi = async ({ currentPassword, newPassword }) => {
  const response = await api.put("/users/change-password", {
    currentPassword,
    newPassword,
  });
  return response.data;
};

export const getAllUsersApi = async () => {
  const response = await api.get("/users");
  return response.data.result;
};

export const getUserByIdApi = async (userId) => {
  const response = await api.get(`/users/${userId}`);
  return response.data.result;
};

export const createUserApi = async ({ username, password, fullName, role }) => {
  const response = await api.post("/users", {
    username,
    password,
    fullName,
    role,
  });
  return response.data.result;
};

export const updateUserRoleApi = async (userId, { role }) => {
  const response = await api.patch(`/users/${userId}/role`, { role });
  return response.data.result;
};

export const deleteUserByIdApi = async (userId) => {
  const response = await api.delete(`/users/${userId}`);
  return response.data;
};
