import api from "./api";

export const getAllEquipmentsApi = async ({ keyword, status } = {}) => {
  const params = {};
  if (keyword && keyword.trim()) {
    params.keyword = keyword.trim();
  }
  if (status) {
    params.status = status;
  }
  const response = await api.get("/equipments", { params });
  return response.data.result || [];
};

export const getAvailableEquipmentsApi = async () => {
  const response = await api.get("/equipments/available");
  return response.data.result || [];
};

export const getEquipmentByIdApi = async (equipmentId) => {
  const response = await api.get(`/equipments/${equipmentId}`);
  return response.data.result;
};

export const getEquipmentBusySlotsApi = async (
  equipmentId,
  { from, to } = {}
) => {
  const params = {};
  if (from) params.from = from;
  if (to) params.to = to;

  const response = await api.get(`/equipments/${equipmentId}/busy-slots`, {
    params,
  });
  return response.data.result || [];
};

export const createEquipmentApi = async ({
  equipmentCode,
  name,
  location,
  description,
}) => {
  const response = await api.post("/equipments", {
    equipmentCode,
    name,
    location,
    description,
  });
  return response.data.result;
};

export const updateEquipmentApi = async (
  equipmentId,
  { name, location, description }
) => {
  const response = await api.put(`/equipments/${equipmentId}`, {
    name,
    location,
    description,
  });
  return response.data.result;
};

export const updateEquipmentStatusApi = async (equipmentId, { status }) => {
  const response = await api.patch(`/equipments/${equipmentId}/status`, {
    status,
  });
  return response.data;
};

export const deleteEquipmentByIdApi = async (equipmentId) => {
  const response = await api.delete(`/equipments/${equipmentId}`);
  return response.data;
};
