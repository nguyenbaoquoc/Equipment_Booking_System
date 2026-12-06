import api from "./api";

export const loginApi = async ({ username, password }) => {
  const response = await api.post("/auth/login", { username, password });
  return response.data.result;
};

export const registerApi = async ({ username, password, fullName }) => {
  const response = await api.post("/auth/register", {
    username,
    password,
    fullName,
  });
  return response.data.result;
};

export const logoutApi = async (token) => {
  await api.post("/auth/logout", { token });
};

export const getMyProfileApi = async () => {
  const response = await api.get("/users/my-profile");
  return response.data.result;
};
